package com.sheildai;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.localbroadcastmanager.content.LocalBroadcastManager;

import java.util.ArrayList;
import java.util.Locale;

public class VoiceActivationService extends Service {

    private static final String TAG = "VoiceActivationService";
    private static final String CHANNEL_ID = "sheildai_voice_channel";
    private static final int NOTIF_ID = 1003;

    public static final String ACTION_KEYWORD_DETECTED = "com.sheildai.KEYWORD_DETECTED";
    public static final String EXTRA_KEYWORD = "keyword";

    private SpeechRecognizer speechRecognizer;
    private Intent recognizerIntent;
    private String targetKeyword = "help";
    private boolean isListening = false;
    
    // Self-healing: Proactively restart periodically to prevent engine hangs
    private final Handler watchdogHandler = new Handler(Looper.getMainLooper());
    private final Runnable watchdogTask = new Runnable() {
        @Override
        public void run() {
            Log.d(TAG, "[WATCHDOG] Forced restart cycle to ensure continuous vigilance...");
            restartListening();
            watchdogHandler.postDelayed(this, 120000); // 2 minutes
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        initSpeechRecognizer();
        watchdogHandler.postDelayed(watchdogTask, 120000);
    }

    private void initSpeechRecognizer() {
        if (speechRecognizer != null) {
            speechRecognizer.destroy();
        }
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this);
        speechRecognizer.setRecognitionListener(new VoiceRecognitionListener());

        recognizerIntent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        recognizerIntent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        recognizerIntent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault().toString());
        recognizerIntent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        
        // Robustness: Add thresholds for silence and input length
        recognizerIntent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 1000);
        recognizerIntent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1500);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String action = intent.getAction();
            if ("START".equals(action)) {
                String kw = intent.getStringExtra(EXTRA_KEYWORD);
                if (kw != null) targetKeyword = kw.toLowerCase().trim();
                
                startForegroundNotification();
                startListening();
            } else if ("STOP".equals(action)) {
                watchdogHandler.removeCallbacks(watchdogTask);
                stopListening();
                stopForeground(true);
                stopSelf();
            }
        }
        return START_STICKY;
    }

    private synchronized void startListening() {
        if (speechRecognizer != null && !isListening) {
            try {
                speechRecognizer.startListening(recognizerIntent);
                isListening = true;
                Log.d(TAG, "Vigilance Mode: Active (Keyword: " + targetKeyword + ")");
            } catch (Exception e) {
                Log.e(TAG, "Start Error (Retrying in 500ms): " + e.getMessage());
                new Handler(Looper.getMainLooper()).postDelayed(this::startListening, 500);
            }
        }
    }

    private synchronized void stopListening() {
        if (speechRecognizer != null) {
            speechRecognizer.stopListening();
            speechRecognizer.cancel();
            isListening = false;
        }
    }

    private synchronized void restartListening() {
        stopListening();
        new Handler(Looper.getMainLooper()).postDelayed(this::startListening, 300);
    }

    private void startForegroundNotification() {
        Notification notification = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("SHEild AI Safety Mode")
                .setContentText("Continuous voice vigilance active.")
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setOngoing(true)
                .build();
        startForeground(NOTIF_ID, notification);
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Voice Safety System",
                    NotificationManager.IMPORTANCE_LOW
            );
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) manager.createNotificationChannel(channel);
        }
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) { return null; }

    @Override
    public void onDestroy() {
        super.onDestroy();
        watchdogHandler.removeCallbacks(watchdogTask);
        if (speechRecognizer != null) speechRecognizer.destroy();
    }

    class VoiceRecognitionListener implements RecognitionListener {
        @Override public void onReadyForSpeech(Bundle params) {}
        @Override public void onBeginningOfSpeech() {}
        @Override public void onRmsChanged(float rmsdB) {}
        @Override public void onBufferReceived(byte[] buffer) {}

        @Override
        public void onEndOfSpeech() {
            isListening = false;
            startListening();
        }

        @Override
        public void onError(int error) {
            Log.d(TAG, "Recognition Wait/Error code: " + error);
            isListening = false;
            new Handler(Looper.getMainLooper()).postDelayed(VoiceActivationService.this::startListening, 500);
        }

        @Override
        public void onResults(Bundle results) { processResults(results); }

        @Override
        public void onPartialResults(Bundle partialResults) { processResults(partialResults); }

        private void processResults(Bundle bundle) {
            ArrayList<String> matches = bundle.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (matches != null) {
                for (String text : matches) {
                    if (text.toLowerCase().contains(targetKeyword)) {
                        Log.i(TAG, "🚨 ROBUST KEYWORD DETECTED. TRIGGERING MULTI-CHANNEL SOS.");
                        triggerSosActions();
                        break;
                    }
                }
            }
        }

        private void triggerSosActions() {
            // 1. Trigger Headless JS Task (For background/killed states)
            Intent headlessIntent = new Intent(VoiceActivationService.this.getApplicationContext(), VoiceActivationHeadlessService.class);
            Bundle bundle = new Bundle();
            bundle.putString("trigger", "voice");
            headlessIntent.putExtras(bundle);
            VoiceActivationService.this.getApplicationContext().startService(headlessIntent);

            // 2. Trigger LocalBroadcast (For real-time UI updates if app is open)
            Intent broadcast = new Intent(ACTION_KEYWORD_DETECTED);
            LocalBroadcastManager.getInstance(VoiceActivationService.this).sendBroadcast(broadcast);
        }

        @Override public void onEvent(int eventType, Bundle params) {}
    }
}
