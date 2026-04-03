package com.sheildai;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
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

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        initSpeechRecognizer();
    }

    private void initSpeechRecognizer() {
        if (speechRecognizer != null) {
            speechRecognizer.destroy();
        }
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this);
        speechRecognizer.setRecognitionListener(new VoiceRecognitionListener());

        recognizerIntent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        recognizerIntent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        recognizerIntent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault());
        // Attempt to get partial results for faster detection
        recognizerIntent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String action = intent.getAction();
            if ("START".equals(action)) {
                targetKeyword = intent.getStringExtra(EXTRA_KEYWORD);
                if (targetKeyword == null) targetKeyword = "help";
                targetKeyword = targetKeyword.toLowerCase().trim();
                
                startForegroundNotification();
                startListening();
            } else if ("STOP".equals(action)) {
                stopListening();
                stopForeground(true);
                stopSelf();
            }
        }
        return START_STICKY;
    }

    private void startListening() {
        if (speechRecognizer != null && !isListening) {
            try {
                speechRecognizer.startListening(recognizerIntent);
                isListening = true;
                Log.d(TAG, "Started listening for keyword: " + targetKeyword);
            } catch (Exception e) {
                Log.e(TAG, "Error starting voice recognition: " + e.getMessage());
            }
        }
    }

    private void stopListening() {
        if (speechRecognizer != null) {
            speechRecognizer.stopListening();
            speechRecognizer.cancel();
            isListening = false;
        }
    }

    private void startForegroundNotification() {
        Notification notification = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("SHEildAI Safety Mode")
                .setContentText("Listening for keyword: \"" + targetKeyword + "\"")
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
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        if (speechRecognizer != null) {
            speechRecognizer.destroy();
        }
    }

    class VoiceRecognitionListener implements RecognitionListener {
        @Override
        public void onReadyForSpeech(Bundle params) { Log.d(TAG, "onReadyForSpeech"); }

        @Override
        public void onBeginningOfSpeech() { Log.d(TAG, "onBeginningOfSpeech"); }

        @Override
        public void onRmsChanged(float rmsdB) {}

        @Override
        public void onBufferReceived(byte[] buffer) {}

        @Override
        public void onEndOfSpeech() {
            Log.d(TAG, "onEndOfSpeech");
            isListening = false;
            // Immediate restart for continuous listening
            startListening();
        }

        @Override
        public void onError(int error) {
            Log.e(TAG, "SpeechRecognizer Error: " + error);
            isListening = false;
            // Restart after error (common for NO_MATCH or SPEECH_TIMEOUT)
            startListening();
        }

        @Override
        public void onResults(Bundle results) {
            processResults(results);
        }

        @Override
        public void onPartialResults(Bundle partialResults) {
            processResults(partialResults);
        }

        private void processResults(Bundle bundle) {
            ArrayList<String> matches = bundle.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (matches != null) {
                for (String text : matches) {
                    Log.d(TAG, "Heard: " + text);
                    if (text.toLowerCase().contains(targetKeyword)) {
                        Log.i(TAG, "🔥 KEYWORD DETECTED: " + targetKeyword);
                        notifyJs();
                        break;
                    }
                }
            }
        }

        private void notifyJs() {
            Intent broadcast = new Intent(ACTION_KEYWORD_DETECTED);
            LocalBroadcastManager.getInstance(VoiceActivationService.this).sendBroadcast(broadcast);
        }

        @Override
        public void onEvent(int eventType, Bundle params) {}
    }
}
