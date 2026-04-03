package com.sheildai;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.SurfaceTexture;
import android.hardware.camera2.CameraAccessException;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CaptureRequest;
import android.media.MediaRecorder;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.util.Log;
import android.view.Surface;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.localbroadcastmanager.content.LocalBroadcastManager;

import java.io.File;
import java.io.IOException;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

public class BackgroundVideoService extends Service {

    private static final String TAG = "BackgroundVideoService";
    private static final String CHANNEL_ID = "sheildai_video_channel";
    private static final int NOTIF_ID = 1002;

    /** 2-minute recording limit in milliseconds */
    private static final long MAX_RECORDING_DURATION_MS = TimeUnit.MINUTES.toMillis(2); // 120 000 ms
    private static final long MAX_RECORDING_SECONDS = 120;

    /** Broadcast action emitted when recording stops (for JS layer to sync) */
    public static final String ACTION_RECORDING_STOPPED = "com.sheildai.RECORDING_STOPPED";

    private CameraDevice cameraDevice;
    private CameraCaptureSession captureSession;
    private MediaRecorder mediaRecorder;
    private Surface recorderSurface;
    private SurfaceTexture dummySurfaceTexture;
    private Surface dummySurface;

    private HandlerThread backgroundThread;
    private Handler backgroundHandler;

    /** Main-thread handler for timers and notification updates */
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private String currentVideoPath;
    private Uri currentVideoUri;

    private volatile boolean isRecording = false;
    private volatile boolean isStopRequested = false;

    /** Timestamp (ms) when recording actually started — used for countdown */
    private long recordingStartTime = 0;
    private NotificationManager notificationManager;

    // ── Auto-stop timer ───────────────────────────────────────────────────────

    private final Runnable autoStopRunnable = new Runnable() {
        @Override
        public void run() {
            Log.i(TAG, "⏰ 2-minute recording limit reached — auto-stopping.");
            isStopRequested = true;
            stopRecording();
            stopForeground(true);
            stopSelf();
        }
    };

    // ── Per-second notification countdown ─────────────────────────────────────

    private final Runnable countdownTickRunnable = new Runnable() {
        @Override
        public void run() {
            if (!isRecording) return;
            long elapsed = System.currentTimeMillis() - recordingStartTime;
            long remaining = Math.max(0, MAX_RECORDING_SECONDS - TimeUnit.MILLISECONDS.toSeconds(elapsed));
            long mins = remaining / 60;
            long secs = remaining % 60;
            String timeStr = String.format(Locale.US, "%d:%02d", mins, secs);
            updateNotificationCountdown(timeStr);
            if (remaining > 0) {
                mainHandler.postDelayed(this, 1000);
            }
        }
    };

    // ─────────────────────────────────────────────────────────────────────────

    @Override
    public void onCreate() {
        super.onCreate();
        notificationManager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        createNotificationChannel();
        startThread();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && intent.getAction() != null) {
            String action = intent.getAction();
            if ("START".equals(action)) {
                isStopRequested = false;
                startForegroundNotification("Recording — 2:00 remaining");
                if (!isRecording) {
                    // ── Mic handover: pause wake-word listener before opening camera ──
                    sendBroadcast(new Intent(WakeWordForegroundService.ACTION_SOS_RECORDING_START)
                        .setPackage(getPackageName()));
                    Log.d(TAG, "📡 Broadcast SOS_RECORDING_START — pausing wake-word mic");
                    startRecording();
                }
            } else if ("STOP".equals(action)) {
                handleStop();
            }
        }
        return START_NOT_STICKY;
    }

    private void handleStop() {
        isStopRequested = true;
        mainHandler.removeCallbacks(autoStopRunnable);
        mainHandler.removeCallbacks(countdownTickRunnable);
        stopRecording();
        stopForeground(true);
        stopSelf();
    }

    // ── Notification helpers ──────────────────────────────────────────────────

    private void startForegroundNotification(String contentText) {
        Notification notification = buildNotification(contentText);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIF_ID, notification, 
                ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA | ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
        } else {
            startForeground(NOTIF_ID, notification);
        }
    }

    private void updateNotificationCountdown(String timeLeft) {
        if (notificationManager == null) return;
        Notification notification = buildNotification("Recording — " + timeLeft + " remaining");
        notificationManager.notify(NOTIF_ID, notification);
    }

    private Notification buildNotification(String contentText) {
        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("🔴 SHEildAI Emergency Recording")
                .setContentText(contentText)
                .setSmallIcon(android.R.drawable.ic_menu_camera)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(Notification.CATEGORY_SERVICE)
                .setOngoing(true)
                .build();
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Emergency Video System",
                    NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Shows when emergency video recording is active");
            if (notificationManager != null) {
                notificationManager.createNotificationChannel(channel);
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
        mainHandler.removeCallbacks(autoStopRunnable);
        mainHandler.removeCallbacks(countdownTickRunnable);
        stopRecording();
        stopThread();
    }

    // ── Camera thread ─────────────────────────────────────────────────────────

    private void startThread() {
        backgroundThread = new HandlerThread("CameraBackground");
        backgroundThread.start();
        backgroundHandler = new Handler(backgroundThread.getLooper());
    }

    private void stopThread() {
        if (backgroundThread != null) {
            backgroundThread.quitSafely();
            try {
                backgroundThread.join();
                backgroundThread = null;
                backgroundHandler = null;
            } catch (InterruptedException e) {
                Log.e(TAG, "Error stopping camera thread", e);
            }
        }
    }

    // ── Recording lifecycle ───────────────────────────────────────────────────

    private void startRecording() {
        CameraManager manager = (CameraManager) getSystemService(Context.CAMERA_SERVICE);
        try {
            String cameraId = manager.getCameraIdList()[0];
            for (String id : manager.getCameraIdList()) {
                CameraCharacteristics chars = manager.getCameraCharacteristics(id);
                Integer facing = chars.get(CameraCharacteristics.LENS_FACING);
                if (facing != null && facing == CameraCharacteristics.LENS_FACING_BACK) {
                    cameraId = id;
                    break;
                }
            }
            setupMediaRecorder();
            try {
                manager.openCamera(cameraId, stateCallback, backgroundHandler);
            } catch (SecurityException e) {
                Log.e(TAG, "Missing CAMERA permission!", e);
                stopSelf();
            }
        } catch (CameraAccessException | IOException e) {
            Log.e(TAG, "Failed to connect to camera", e);
        }
    }

    private void setupMediaRecorder() throws IOException {
        mediaRecorder = new MediaRecorder();
        mediaRecorder.setAudioSource(MediaRecorder.AudioSource.MIC);
        mediaRecorder.setVideoSource(MediaRecorder.VideoSource.SURFACE);
        mediaRecorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);

        String timestamp = new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(new Date());
        String fileName = "SHEildAI_" + timestamp + ".mp4";

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentValues values = new ContentValues();
            values.put(MediaStore.Video.Media.DISPLAY_NAME, fileName);
            values.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
            values.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/SHEildAI");
            values.put(MediaStore.Video.Media.IS_PENDING, 1);

            currentVideoUri = getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values);
            if (currentVideoUri == null) throw new IOException("Failed to insert MediaStore entry");

            ParcelFileDescriptor pfd = getContentResolver().openFileDescriptor(currentVideoUri, "rw");
            if (pfd == null) throw new IOException("Failed to open MediaStore file descriptor");
            mediaRecorder.setOutputFile(pfd.getFileDescriptor());
            currentVideoPath = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES) + "/SHEildAI/" + fileName;
        } else {
            File moviesDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES);
            File sheildDir = new File(moviesDir, "SHEildAI");
            if (!sheildDir.exists()) sheildDir.mkdirs();
            File videoFile = new File(sheildDir, fileName);
            currentVideoPath = videoFile.getAbsolutePath();
            mediaRecorder.setOutputFile(currentVideoPath);
        }

        mediaRecorder.setVideoEncodingBitRate(2500000);
        mediaRecorder.setVideoFrameRate(30);
        mediaRecorder.setVideoSize(1280, 720);
        mediaRecorder.setVideoEncoder(MediaRecorder.VideoEncoder.H264);
        mediaRecorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
        mediaRecorder.setOrientationHint(90);

        mediaRecorder.setOnErrorListener((mr, what, extra) -> {
            Log.e(TAG, "MediaRecorder error: " + what + ", " + extra);
            stopSelf();
        });

        mediaRecorder.prepare();
        recorderSurface = mediaRecorder.getSurface();
    }

    private final CameraDevice.StateCallback stateCallback = new CameraDevice.StateCallback() {
        @Override
        public void onOpened(@NonNull CameraDevice camera) {
            if (isStopRequested) {
                camera.close();
                cameraDevice = null;
                return;
            }
            cameraDevice = camera;
            startCaptureSession();
        }

        @Override
        public void onDisconnected(@NonNull CameraDevice camera) {
            camera.close();
            cameraDevice = null;
        }

        @Override
        public void onError(@NonNull CameraDevice camera, int error) {
            Log.e(TAG, "Camera error: " + error);
            camera.close();
            cameraDevice = null;
            stopSelf();
        }
    };

    private void startCaptureSession() {
        if (cameraDevice == null || recorderSurface == null) return;
        try {
            CaptureRequest.Builder captureBuilder = cameraDevice.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
            captureBuilder.addTarget(recorderSurface);

            dummySurfaceTexture = new SurfaceTexture(10);
            dummySurfaceTexture.setDefaultBufferSize(1280, 720);
            dummySurface = new Surface(dummySurfaceTexture);
            captureBuilder.addTarget(dummySurface);

            cameraDevice.createCaptureSession(Arrays.asList(recorderSurface, dummySurface),
                    new CameraCaptureSession.StateCallback() {
                        @Override
                        public void onConfigured(@NonNull CameraCaptureSession session) {
                            if (cameraDevice == null || isStopRequested) {
                                session.close();
                                return;
                            }
                            captureSession = session;
                            try {
                                captureBuilder.set(CaptureRequest.CONTROL_MODE, CameraCharacteristics.CONTROL_MODE_AUTO);
                                session.setRepeatingRequest(captureBuilder.build(), null, backgroundHandler);
                                mediaRecorder.start();
                                isRecording = true;
                                recordingStartTime = System.currentTimeMillis();

                                Log.i(TAG, "🎥 Recording started. Auto-stop in 2 minutes. Path: " + currentVideoPath);

                                // ── Start the 2-minute auto-stop timer ───────
                                mainHandler.postDelayed(autoStopRunnable, MAX_RECORDING_DURATION_MS);
                                // ── Start per-second countdown in notification ─
                                mainHandler.postDelayed(countdownTickRunnable, 1000);

                            } catch (CameraAccessException | IllegalStateException e) {
                                Log.e(TAG, "Failed to start camera session/media recorder", e);
                            }
                        }

                        @Override
                        public void onConfigureFailed(@NonNull CameraCaptureSession session) {
                            Log.e(TAG, "Failed to configure camera session");
                        }
                    }, backgroundHandler);
        } catch (CameraAccessException e) {
            Log.e(TAG, "Failed to create capture request", e);
        }
    }

    private void stopRecording() {
        if (!isRecording && mediaRecorder == null) return;
        isRecording = false;

        Log.i(TAG, "⏹️ Stopping background video recording...");
        try {
            if (captureSession != null) {
                captureSession.stopRepeating();
                captureSession.abortCaptures();
                captureSession.close();
                captureSession = null;
            }

            if (mediaRecorder != null) {
                try {
                    mediaRecorder.stop();
                } catch (RuntimeException e) {
                    Log.w(TAG, "MediaRecorder stop() failed (short clip — ignoring): " + e.getMessage());
                }
                mediaRecorder.reset();
                mediaRecorder.release();
                mediaRecorder = null;

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && currentVideoUri != null) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Video.Media.IS_PENDING, 0);
                    getContentResolver().update(currentVideoUri, values, null, null);
                    Log.i(TAG, "✅ Video finalized in Gallery (MediaStore): " + currentVideoUri);
                } else if (currentVideoPath != null) {
                    MediaScannerConnection.scanFile(this, new String[]{currentVideoPath}, new String[]{"video/mp4"}, null);
                    Log.i(TAG, "✅ Video scanned (legacy): " + currentVideoPath);
                }

                currentVideoUri = null;
                currentVideoPath = null;
            }

            if (cameraDevice != null) {
                cameraDevice.close();
                cameraDevice = null;
            }
            if (dummySurface != null) {
                dummySurface.release();
                dummySurface = null;
            }
            if (dummySurfaceTexture != null) {
                dummySurfaceTexture.release();
                dummySurfaceTexture = null;
            }

        } catch (Exception e) {
            Log.e(TAG, "Error during stopRecording()", e);
        }

        // Notify JS layer that recording has ended
        Intent broadcast = new Intent(ACTION_RECORDING_STOPPED);
        LocalBroadcastManager.getInstance(this).sendBroadcast(broadcast);
        Log.i(TAG, "📡 Broadcast sent: " + ACTION_RECORDING_STOPPED);

        // ── Mic handover: resume wake-word listener now that camera mic is released ──
        Intent resumeMic = new Intent(WakeWordForegroundService.ACTION_SOS_RECORDING_STOP)
            .setPackage(getPackageName());
        sendBroadcast(resumeMic);
        Log.i(TAG, "📡 Broadcast SOS_RECORDING_STOP — resuming wake-word mic");
    }
}
