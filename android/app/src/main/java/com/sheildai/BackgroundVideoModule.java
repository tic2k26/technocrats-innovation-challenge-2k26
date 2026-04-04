package com.sheildai;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.localbroadcastmanager.content.LocalBroadcastManager;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.modules.core.DeviceEventManagerModule;

public class BackgroundVideoModule extends ReactContextBaseJavaModule {
    private static final String TAG = "BackgroundVideoModule";
    private final ReactApplicationContext reactContext;

    /** Receives the local broadcast from BackgroundVideoService when recording stops */
    private final BroadcastReceiver recordingStoppedReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            Log.i(TAG, "Received RECORDING_STOPPED broadcast — notifying JS");
            emitRecordingStopped();
        }
    };

    public BackgroundVideoModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
        // Register receiver as soon as the module is created
        LocalBroadcastManager.getInstance(reactContext).registerReceiver(
                recordingStoppedReceiver,
                new IntentFilter(BackgroundVideoService.ACTION_RECORDING_STOPPED)
        );
    }

    @NonNull
    @Override
    public String getName() {
        return "BackgroundVideo";
    }

    @Override
    public void invalidate() {
        super.invalidate();
        LocalBroadcastManager.getInstance(reactContext).unregisterReceiver(recordingStoppedReceiver);
    }

    @ReactMethod
    public void start() {
        Log.i(TAG, "JS requested START — launching BackgroundVideoService");
        Intent intent = new Intent(reactContext, BackgroundVideoService.class);
        intent.setAction("START");
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            try {
                reactContext.startForegroundService(intent);
            } catch (Exception e) {
                // Handle ForegroundServiceStartNotAllowedException on Android 12+
                Log.e(TAG, "Failed to start foreground service: " + e.getMessage());
            }
        } else {
            reactContext.startService(intent);
        }
    }

    @ReactMethod
    public void stop() {
        Log.i(TAG, "JS requested STOP — sending STOP action to BackgroundVideoService");
        // Send the STOP action so onStartCommand() handles it gracefully
        Intent stopIntent = new Intent(reactContext, BackgroundVideoService.class);
        stopIntent.setAction("STOP");
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            reactContext.startForegroundService(stopIntent);
        } else {
            reactContext.startService(stopIntent);
        }
    }

    /** Emits a JS event so SafetyContext can react when auto-stop fires */
    private void emitRecordingStopped() {
        if (reactContext.hasActiveCatalystInstance()) {
            reactContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                    .emit("onRecordingStopped", null);
        }
    }

    // Required for addListener/removeListeners when using NativeEventEmitter on JS side
    @ReactMethod
    public void addListener(String eventName) {}

    @ReactMethod
    public void removeListeners(Integer count) {}
}
