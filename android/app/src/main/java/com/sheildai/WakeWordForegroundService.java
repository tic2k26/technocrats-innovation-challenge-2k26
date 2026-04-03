package com.sheildai;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.IBinder;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import ai.onnxruntime.OnnxTensor;
import ai.onnxruntime.OrtEnvironment;
import ai.onnxruntime.OrtSession;

import java.nio.FloatBuffer;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

/**
 * WakeWordForegroundService
 *
 * Always-on, fully offline wake-word detection engine.
 *
 * Pipeline (openWakeWord 3-stage):
 *   AudioRecord (16 kHz, 16-bit mono)
 *     → melspectrogram.onnx   (audio frame → mel spectrogram)
 *     → embedding_model.onnx  (spectrogram → audio embedding)
 *     → wakeword_model.onnx   (embedding → detection score 0..1)
 *
 * On score ≥ DETECTION_THRESHOLD:
 *   Sends global broadcast: com.sheildai.WAKE_WORD_DETECTED
 *
 * Mic handover:
 *   Pauses AudioRecord when SOS video recording starts (com.sheildai.SOS_RECORDING_START)
 *   Resumes AudioRecord when SOS video recording stops  (com.sheildai.SOS_RECORDING_STOP)
 *
 * Lifecycle:
 *   START_STICKY → Android restarts this service after process kill
 *   stopWithTask="false" in manifest → survives task swipe
 */
public class WakeWordForegroundService extends Service {

    private static final String TAG = "WakeWordService";
    private static final String CHANNEL_ID = "sheildai_wakeword_channel";
    private static final int NOTIF_ID = 1005;

    // ── Broadcast actions ─────────────────────────────────────────────────────
    /** Sent by this service when the wake word is detected */
    public static final String ACTION_WAKE_WORD_DETECTED = "com.sheildai.WAKE_WORD_DETECTED";
    /** Sent by BackgroundVideoService when SOS recording starts (mic claimed) */
    public static final String ACTION_SOS_RECORDING_START = "com.sheildai.SOS_RECORDING_START";
    /** Sent by BackgroundVideoService when SOS recording stops (mic released) */
    public static final String ACTION_SOS_RECORDING_STOP = "com.sheildai.SOS_RECORDING_STOP";

    // ── Audio config ──────────────────────────────────────────────────────────
    private static final int SAMPLE_RATE        = 16000; // Hz
    private static final int CHANNEL_CONFIG     = AudioFormat.CHANNEL_IN_MONO;
    private static final int AUDIO_FORMAT       = AudioFormat.ENCODING_PCM_16BIT;

    /**
     * Each inference frame is 1280 samples (80 ms at 16 kHz).
     * The spectrogram model expects this window size.
     */
    private static final int FRAME_SIZE_SAMPLES = 1280;

    /**
     * Hop between successive frames (50% overlap = 640 samples).
     * This gives ~12.5 Hz effective frame rate for smooth detection.
     */
    private static final int HOP_SIZE_SAMPLES   = 640;

    /**
     * Ring buffer holds last 3 seconds of audio (48 000 samples).
     * This matches the embedding model's expected receptive field.
     */
    private static final int RING_BUFFER_SAMPLES = SAMPLE_RATE * 3; // 48 000

    /**
     * Detection confidence threshold (0.0 – 1.0).
     * Score >= this value triggers SOS. Tune up to reduce false positives.
     */
    private static final float DETECTION_THRESHOLD = 0.85f;

    /**
     * Minimum gap between two consecutive detections (ms).
     * Prevents rapid-fire duplicate SOS triggers on a single utterance.
     */
    private static final long DEBOUNCE_MS = 3000;

    // ── ONNX model filenames (from assets/) ───────────────────────────────────
    private static final String MODEL_MEL   = "melspectrogram.onnx";
    private static final String MODEL_EMBED = "embedding_model.onnx";
    private static final String MODEL_WAKE  = "wakeword_model.onnx";

    // ── Runtime state ─────────────────────────────────────────────────────────
    private OrtEnvironment ortEnv;
    private OrtSession    melSession;
    private OrtSession    embedSession;
    private OrtSession    wakeSession;

    private AudioRecord   audioRecord;
    private Thread        captureThread;
    private volatile boolean running       = false;
    private volatile boolean micPaused     = false;  // true while SOS video is recording

    private long lastDetectionTime = 0L;

    // Ring buffer for sliding-window audio accumulation
    private final float[] ringBuffer = new float[RING_BUFFER_SAMPLES];
    private int ringWritePos = 0;
    private int ringSamplesWritten = 0;

    // ── Mic handover broadcast receiver ──────────────────────────────────────
    private final BroadcastReceiver micHandoverReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent == null) return;
            String action = intent.getAction();
            if (ACTION_SOS_RECORDING_START.equals(action)) {
                Log.i(TAG, "📵 SOS video started — pausing mic (handover to camera service)");
                micPaused = true;
                if (audioRecord != null && audioRecord.getRecordingState() == AudioRecord.RECORDSTATE_RECORDING) {
                    audioRecord.stop();
                }
            } else if (ACTION_SOS_RECORDING_STOP.equals(action)) {
                Log.i(TAG, "🎙️ SOS video stopped — resuming wake-word mic");
                micPaused = false;
                if (audioRecord != null && running) {
                    try {
                        audioRecord.startRecording();
                    } catch (IllegalStateException e) {
                        Log.e(TAG, "Failed to resume AudioRecord", e);
                    }
                }
            }
        }
    };

    // ─────────────────────────────────────────────────────────────────────────

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        registerMicHandoverReceiver();
        loadOnnxModels();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Log.i(TAG, "onStartCommand → starting foreground wake-word listener");
        startForeground(NOTIF_ID, buildNotification("🎙️ Listening for wake word…"));
        startAudioCapture();
        // START_STICKY: if killed, Android will recreate with null intent → we restart capture
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        Log.i(TAG, "onDestroy — cleaning up");
        running = false;
        unregisterMicHandoverReceiver();
        stopAudioCapture();
        releaseOnnxModels();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    // ── Mic handover receiver ─────────────────────────────────────────────────

    private void registerMicHandoverReceiver() {
        IntentFilter filter = new IntentFilter();
        filter.addAction(ACTION_SOS_RECORDING_START);
        filter.addAction(ACTION_SOS_RECORDING_STOP);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(micHandoverReceiver, filter, Context.RECEIVER_EXPORTED);
        } else {
            registerReceiver(micHandoverReceiver, filter);
        }
    }

    private void unregisterMicHandoverReceiver() {
        try {
            unregisterReceiver(micHandoverReceiver);
        } catch (IllegalArgumentException e) {
            // Not registered — safe to ignore
        }
    }

    // ── ONNX model loading ────────────────────────────────────────────────────

    private void loadOnnxModels() {
        try {
            ortEnv = OrtEnvironment.getEnvironment();

            OrtSession.SessionOptions opts = new OrtSession.SessionOptions();
            opts.setIntraOpNumThreads(1);   // keep CPU usage low
            opts.setInterOpNumThreads(1);

            melSession   = ortEnv.createSession(loadAsset(MODEL_MEL),   opts);
            embedSession = ortEnv.createSession(loadAsset(MODEL_EMBED), opts);
            wakeSession  = ortEnv.createSession(loadAsset(MODEL_WAKE),  opts);

            Log.i(TAG, "✅ ONNX models loaded: mel + embed + wakeword");
        } catch (Exception e) {
            Log.e(TAG, "❌ Failed to load ONNX models — stopping service", e);
            stopSelf();
        }
    }

    private byte[] loadAsset(String filename) throws Exception {
        try (java.io.InputStream is = getAssets().open(filename)) {
            byte[] buffer = new byte[is.available()];
            int read = is.read(buffer);
            Log.d(TAG, "Loaded asset: " + filename + " (" + read + " bytes)");
            return buffer;
        }
    }

    private void releaseOnnxModels() {
        try {
            if (melSession   != null) melSession.close();
            if (embedSession != null) embedSession.close();
            if (wakeSession  != null) wakeSession.close();
            if (ortEnv       != null) ortEnv.close();
        } catch (Exception e) {
            Log.w(TAG, "Error releasing ONNX sessions", e);
        }
    }

    // ── Audio capture ─────────────────────────────────────────────────────────

    private void startAudioCapture() {
        if (running) return;

        int bufferSize = Math.max(
            AudioRecord.getMinBufferSize(SAMPLE_RATE, CHANNEL_CONFIG, AUDIO_FORMAT),
            FRAME_SIZE_SAMPLES * 2   // at least one frame worth of bytes
        );

        try {
            audioRecord = new AudioRecord(
                MediaRecorder.AudioSource.MIC,
                SAMPLE_RATE,
                CHANNEL_CONFIG,
                AUDIO_FORMAT,
                bufferSize
            );
        } catch (SecurityException e) {
            Log.e(TAG, "RECORD_AUDIO permission not granted", e);
            stopSelf();
            return;
        }

        if (audioRecord.getState() != AudioRecord.STATE_INITIALIZED) {
            Log.e(TAG, "AudioRecord failed to initialize");
            stopSelf();
            return;
        }

        running = true;
        audioRecord.startRecording();
        Log.i(TAG, "🎙️ AudioRecord started at 16 kHz");

        captureThread = new Thread(this::captureLoop, "WakeWordCapture");
        captureThread.setDaemon(true);
        captureThread.start();
    }

    private void stopAudioCapture() {
        running = false;
        if (captureThread != null) {
            captureThread.interrupt();
            captureThread = null;
        }
        if (audioRecord != null) {
            try {
                audioRecord.stop();
                audioRecord.release();
            } catch (Exception e) {
                Log.w(TAG, "AudioRecord release error", e);
            }
            audioRecord = null;
        }
    }

    /**
     * Main capture loop — runs on dedicated thread.
     * Reads PCM frames from AudioRecord, feeds ring buffer,
     * then runs ONNX inference every HOP_SIZE_SAMPLES new samples.
     */
    private void captureLoop() {
        short[] pcmBuffer = new short[HOP_SIZE_SAMPLES];
        int samplesSinceLastInference = 0;

        while (running && !Thread.currentThread().isInterrupted()) {
            // If mic is handed over to SOS video, idle-spin until released
            if (micPaused) {
                safeSleep(200);
                continue;
            }

            if (audioRecord == null) break;

            int samplesRead = audioRecord.read(pcmBuffer, 0, pcmBuffer.length);
            if (samplesRead <= 0) {
                if (samplesRead == AudioRecord.ERROR_INVALID_OPERATION ||
                    samplesRead == AudioRecord.ERROR_BAD_VALUE) {
                    Log.e(TAG, "AudioRecord.read() error: " + samplesRead);
                    break;
                }
                safeSleep(10);
                continue;
            }

            // Convert PCM int16 → float32 (normalise to [-1, 1])
            for (int i = 0; i < samplesRead; i++) {
                ringBuffer[ringWritePos] = pcmBuffer[i] / 32768.0f;
                ringWritePos = (ringWritePos + 1) % RING_BUFFER_SAMPLES;
            }
            ringSamplesWritten += samplesRead;
            samplesSinceLastInference += samplesRead;

            // Run inference every HOP_SIZE_SAMPLES once we have a full FRAME_SIZE window
            if (ringSamplesWritten >= FRAME_SIZE_SAMPLES &&
                samplesSinceLastInference >= HOP_SIZE_SAMPLES) {
                samplesSinceLastInference = 0;
                runInference();
            }
        }
        Log.i(TAG, "Capture thread exiting");
    }

    // ── ONNX inference pipeline ───────────────────────────────────────────────

    private void runInference() {
        if (melSession == null || embedSession == null || wakeSession == null) return;

        try {
            // 1. Extract the most recent FRAME_SIZE_SAMPLES from ring buffer
            float[] frame = extractFrame(FRAME_SIZE_SAMPLES);

            // 2. Stage 1: audio frame → mel spectrogram
            float[] melFeatures = runMelSpectrogram(frame);
            if (melFeatures == null) return;

            // 3. Stage 2: mel spectrogram → audio embedding
            float[] embedding = runEmbedding(melFeatures);
            if (embedding == null) return;

            // 4. Stage 3: embedding → wake-word score
            float score = runWakeWordScore(embedding);

            Log.v(TAG, "Wake-word score: " + score);

            // 5. Threshold check + debounce
            if (score >= DETECTION_THRESHOLD) {
                long now = System.currentTimeMillis();
                if (now - lastDetectionTime > DEBOUNCE_MS) {
                    lastDetectionTime = now;
                    Log.i(TAG, "🔥 WAKE WORD DETECTED! score=" + score);
                    broadcastDetection();
                } else {
                    Log.d(TAG, "Detection debounced (too soon after last event)");
                }
            }

        } catch (Exception e) {
            Log.e(TAG, "ONNX inference error", e);
        }
    }

    /**
     * Copy the latest `numSamples` from the ring buffer into a linear float array.
     */
    private float[] extractFrame(int numSamples) {
        float[] frame = new float[numSamples];
        int startPos = (ringWritePos - numSamples + RING_BUFFER_SAMPLES) % RING_BUFFER_SAMPLES;
        for (int i = 0; i < numSamples; i++) {
            frame[i] = ringBuffer[(startPos + i) % RING_BUFFER_SAMPLES];
        }
        return frame;
    }

    private float[] runMelSpectrogram(float[] audioFrame) throws Exception {
        // Input: [1, FRAME_SIZE_SAMPLES]
        long[] shape = {1, audioFrame.length};
        OnnxTensor input = OnnxTensor.createTensor(ortEnv, FloatBuffer.wrap(audioFrame), shape);
        try (OrtSession.Result result = melSession.run(Collections.singletonMap(
                melSession.getInputNames().iterator().next(), input))) {
            float[][] output = (float[][]) result.get(0).getValue();
            // Flatten to 1D
            float[] flat = new float[output[0].length];
            System.arraycopy(output[0], 0, flat, 0, flat.length);
            return flat;
        } finally {
            input.close();
        }
    }

    private float[] runEmbedding(float[] melFeatures) throws Exception {
        // Input shape depends on embedding model — wrap as [1, features]
        long[] shape = {1, melFeatures.length};
        OnnxTensor input = OnnxTensor.createTensor(ortEnv, FloatBuffer.wrap(melFeatures), shape);
        try (OrtSession.Result result = embedSession.run(Collections.singletonMap(
                embedSession.getInputNames().iterator().next(), input))) {
            float[][] output = (float[][]) result.get(0).getValue();
            float[] flat = new float[output[0].length];
            System.arraycopy(output[0], 0, flat, 0, flat.length);
            return flat;
        } finally {
            input.close();
        }
    }

    private float runWakeWordScore(float[] embedding) throws Exception {
        long[] shape = {1, embedding.length};
        OnnxTensor input = OnnxTensor.createTensor(ortEnv, FloatBuffer.wrap(embedding), shape);
        try (OrtSession.Result result = wakeSession.run(Collections.singletonMap(
                wakeSession.getInputNames().iterator().next(), input))) {
            float[][] output = (float[][]) result.get(0).getValue();
            // Score is first output element (sigmoid probability)
            return output[0][0];
        } finally {
            input.close();
        }
    }

    // ── Detection broadcast ───────────────────────────────────────────────────

    private void broadcastDetection() {
        Intent intent = new Intent(ACTION_WAKE_WORD_DETECTED);
        intent.setPackage(getPackageName());   // explicit package for security
        sendBroadcast(intent);
        Log.i(TAG, "📡 Broadcast sent: " + ACTION_WAKE_WORD_DETECTED);
    }

    // ── Notification helpers ──────────────────────────────────────────────────

    private Notification buildNotification(String contentText) {
        // Tap notification → open app
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT
            : PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent pendingIntent = PendingIntent.getActivity(this, 0, openIntent, piFlags);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("SHEildAI Safety Mode Active")
            .setContentText(contentText)
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setOngoing(true)
            .setSilent(true)
            .setContentIntent(pendingIntent)
            .build();
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Wake Word Detection",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Keeps SHEildAI ready to detect your voice SOS command");
            channel.setShowBadge(false);
            channel.setSound(null, null);   // silent channel — no sound/vibration
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(channel);
        }
    }

    // ── Utility ───────────────────────────────────────────────────────────────

    private void safeSleep(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
