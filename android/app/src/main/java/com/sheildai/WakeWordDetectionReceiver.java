package com.sheildai;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.util.Log;

/**
 * WakeWordDetectionReceiver — Global broadcast receiver registered in AndroidManifest.
 *
 * This is the bridge that works in ALL app states:
 *   ✅  App open          → delegate to VoiceActivationModule (JS event)
 *   ✅  App minimised      → delegate to VoiceActivationModule (JS event)
 *   ✅  App killed/dead    → launch MainActivity with TRIGGER_SOS extra
 *
 * Receives:  com.sheildai.WAKE_WORD_DETECTED
 * Exported:  true  (must be globally reachable even when process is dead)
 */
public class WakeWordDetectionReceiver extends BroadcastReceiver {

    private static final String TAG = "WakeWordReceiver";

    public static final String EXTRA_TRIGGER_SOS = "TRIGGER_SOS";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        if (!WakeWordForegroundService.ACTION_WAKE_WORD_DETECTED.equals(intent.getAction())) return;

        Log.i(TAG, "🔥 WakeWordDetectionReceiver: wake word broadcast received!");

        // Check if the React Native bridge / JS runtime is currently alive.
        // SharedPreferences-based flag set by VoiceActivationModule.
        boolean runtimeAlive = VoiceActivationModule.isRuntimeAlive();

        if (runtimeAlive) {
            // Forward to JS layer directly via the module's static emitter reference.
            // This path is used when app is open or minimised.
            Log.i(TAG, "→ RN runtime alive — emitting event to JS");
            VoiceActivationModule.emitWakeWordEvent(context);
        } else {
            // App is dead — launch MainActivity, which will read the Intent extra
            // and call triggerSOSFlow() once the SafetyContext is initialised.
            Log.i(TAG, "→ RN runtime dead — launching MainActivity with TRIGGER_SOS");
            Intent launch = new Intent(context, MainActivity.class);
            launch.setAction(Intent.ACTION_MAIN);
            launch.addCategory(Intent.CATEGORY_LAUNCHER);
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                | Intent.FLAG_ACTIVITY_CLEAR_TOP
                | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            launch.putExtra(EXTRA_TRIGGER_SOS, true);
            context.startActivity(launch);
        }
    }
}
