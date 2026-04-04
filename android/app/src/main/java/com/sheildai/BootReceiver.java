package com.sheildai;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;

/**
 * BootReceiver — Auto-starts the wake-word service after device reboot.
 *
 * Receives: android.intent.action.BOOT_COMPLETED
 *
 * Reads the native SharedPreferences key "isSafetyModeActive" (written by
 * VoiceActivationModule whenever the user toggles Safety Mode). This key survives
 * app death and device reboots, unlike AsyncStorage which requires JS runtime.
 *
 * If Safety Mode was active before the reboot, immediately start
 * WakeWordForegroundService so the user is protected without needing to reopen the app.
 */
public class BootReceiver extends BroadcastReceiver {

    private static final String TAG = "BootReceiver";

    /** SharedPreferences file name — matches what VoiceActivationModule writes */
    static final String PREFS_NAME = "SHEildAIPrefs";
    /** Key: boolean — true if Safety Mode (voice listening) was active */
    static final String KEY_SAFETY_MODE = "isSafetyModeActive";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action)
            && !"android.intent.action.QUICKBOOT_POWERON".equals(action)) {
            return;
        }

        Log.i(TAG, "📱 Device booted — checking Safety Mode preference...");

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean safetyModeActive = prefs.getBoolean(KEY_SAFETY_MODE, false);

        if (safetyModeActive) {
            Log.i(TAG, "✅ Safety Mode was ON — auto-starting legacy VoiceActivationService");
            Intent serviceIntent = new Intent(context, VoiceActivationService.class);
            serviceIntent.setAction("START");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(serviceIntent);
            } else {
                context.startService(serviceIntent);
            }
        } else {
            Log.i(TAG, "Safety Mode was OFF — not starting wake-word service");
        }
    }
}
