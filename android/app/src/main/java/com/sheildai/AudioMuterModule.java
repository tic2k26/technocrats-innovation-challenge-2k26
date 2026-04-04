package com.sheildai;

import android.content.Context;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import java.util.Locale;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import android.os.Vibrator;
import android.os.VibrationEffect;
import android.util.Log;

public class AudioMuterModule extends ReactContextBaseJavaModule implements TextToSpeech.OnInitListener {
    private Vibrator vibrator;
    private ToneGenerator currentToneGen;
    private Handler alertHandler = new Handler(Looper.getMainLooper());
    private Runnable stopAlertRunnable;
    private AudioManager audioManager;
    private TextToSpeech tts;

    AudioMuterModule(ReactApplicationContext context) {
        super(context);
        audioManager = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
        tts = new TextToSpeech(context, this);
    }

    @Override
    public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS) {
            if (tts != null) {
                tts.setLanguage(Locale.US);
            }
        }
    }

    @ReactMethod
    public void speak(String text) {
        if (tts != null) {
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, null);
        }
    }

    @Override
    public void onCatalystInstanceDestroy() {
        stopActiveAlert();
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        super.onCatalystInstanceDestroy();
    }

    @Override
    public String getName() {
        return "AudioMuter";
    }

    @ReactMethod
    public void muteBeep() {
        // Mute logic if needed...
    }

    @ReactMethod
    public void unmuteBeep() {
        // Unmute logic if needed...
    }

    @ReactMethod
    public void playTieredAlert(int level, int durationMs) {
        stopActiveAlert(); // Stop any previous alert

        try {
            int maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
            int targetVol;
            int toneType;
            long[] vibPattern;

            if (level == 1) { // MEDIUM
                targetVol = (int) (maxVol * 0.7);
                toneType = ToneGenerator.TONE_CDMA_ABBR_ALERT;
                vibPattern = new long[]{0, 500, 500}; // 0.5s on, 0.5s off
            } else if (level == 2) { // HIGH
                targetVol = (int) (maxVol * 0.9);
                toneType = ToneGenerator.TONE_CDMA_EMERGENCY_RINGBACK;
                vibPattern = new long[]{0, 800, 400}; // 0.8s on, 0.4s off
            } else { // CRITICAL
                targetVol = maxVol;
                toneType = ToneGenerator.TONE_SUP_ERROR;
                vibPattern = new long[]{0, 1000, 200}; // 1s on, 0.2s off
            }

            audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, targetVol, 0);
            
            currentToneGen = new ToneGenerator(AudioManager.STREAM_MUSIC, 100);
            currentToneGen.startTone(toneType);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createWaveform(vibPattern, 0)); // 0 means repeat
            } else {
                vibrator.vibrate(vibPattern, 0);
            }

            stopAlertRunnable = () -> stopActiveAlert();
            alertHandler.postDelayed(stopAlertRunnable, durationMs);

        } catch (Exception e) {
            Log.e("AudioMuter", "Failed to play tiered alert", e);
        }
    }

    @ReactMethod
    public void stopActiveAlert() {
        if (alertHandler != null && stopAlertRunnable != null) {
            alertHandler.removeCallbacks(stopAlertRunnable);
        }
        if (currentToneGen != null) {
            try {
                currentToneGen.stopTone();
                currentToneGen.release();
            } catch (Exception ignored) {}
            currentToneGen = null;
        }
        if (vibrator != null) {
            vibrator.cancel();
        }
    }

    @ReactMethod
    public void playModerateBeep() {
        playTieredAlert(1, 10000); // Backwards compatibility
    }

    @ReactMethod
    public void playDangerBeep() {
        playTieredAlert(2, 15000); // Backwards compatibility
    }

    // Required for addListener/removeListeners when using NativeEventEmitter on JS side
    @ReactMethod
    public void addListener(String eventName) {}

    @ReactMethod
    public void removeListeners(Integer count) {}
}
