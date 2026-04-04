package com.sheildai;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Log;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;

/**
 * VoiceActivationModule — React Native Bridge for Safety Mode
 *
 * Exposes two methods to JS:
 *   VoiceActivation.startListening(keyword) → starts VoiceActivationService
 *   VoiceActivation.stopListening()         → stops VoiceActivationService
 *
 * Internally:
 *   - Registers a global BroadcastReceiver for com.sheildai.KEYWORD_DETECTED
 *   - Persists Safety Mode state to SharedPreferences (native-readable by BootReceiver)
 *   - Exposes static helpers for UI updates
 *
 * JS event emitted on detection:  "onKeywordDetected"  { success: true }
 * (Same event name as before — SafetyContext.tsx requires zero changes)
 */
public class VoiceActivationModule extends ReactContextBaseJavaModule {

    private static final String TAG = "VoiceActivationModule";

    // ── Static references for bridge communication ──

    /** Non-null while the React instance is alive (set in constructor, cleared on invalidation) */
    private static volatile ReactApplicationContext sReactContext = null;

    /** True when the JS/RN runtime is alive and able to receive events */
    public static boolean isRuntimeAlive() {
        ReactApplicationContext ctx = sReactContext;
        return ctx != null && ctx.hasActiveReactInstance();
    }

    /**
     * Called when the voice engine detects a keyword.
     * Emits "onKeywordDetected" to JS.
     */
    public static void emitWakeWordEvent(Context context) {
        ReactApplicationContext ctx = sReactContext;
        if (ctx == null || !ctx.hasActiveReactInstance()) {
            Log.w(TAG, "emitWakeWordEvent: no active React instance");
            return;
        }
        try {
            WritableMap params = Arguments.createMap();
            params.putBoolean("success", true);
            ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
               .emit("onKeywordDetected", params);
            Log.d(TAG, "✅ Emitted onKeywordDetected to JS");
        } catch (Exception e) {
            Log.e(TAG, "Failed to emit wake word event", e);
        }
    }

    // ── Instance state ────────────────────────────────────────────────────────

    private final ReactApplicationContext reactContext;

    /** Global receiver registered when the module is created */
    private BroadcastReceiver wakeWordReceiver;

    public VoiceActivationModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
        // Publish reference so WakeWordDetectionReceiver can call emitWakeWordEvent()
        sReactContext = reactContext;
        setupGlobalReceiver();
    }

    @NonNull
    @Override
    public String getName() {
        return "VoiceActivation";
    }

    @Override
    public void invalidate() {
        super.invalidate();
        // Clear static reference when React instance is torn down
        sReactContext = null;
        unregisterGlobalReceiver();
    }

    // ── Global broadcast receiver ─────────────────────────────────────────────

    private void setupGlobalReceiver() {
        wakeWordReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null) return;
                if (!VoiceActivationService.ACTION_KEYWORD_DETECTED.equals(intent.getAction())) return;
                Log.d(TAG, "📡 Global wake-word broadcast received in module — forwarding to JS");
                emitWakeWordEvent(context);
            }
        };

        IntentFilter filter = new IntentFilter(VoiceActivationService.ACTION_KEYWORD_DETECTED);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            reactContext.registerReceiver(wakeWordReceiver, filter, Context.RECEIVER_EXPORTED);
        } else {
            reactContext.registerReceiver(wakeWordReceiver, filter);
        }
        Log.d(TAG, "Global keyword-receiver registered (LEGACY PATH)");
    }

    private void unregisterGlobalReceiver() {
        if (wakeWordReceiver != null) {
            try {
                reactContext.unregisterReceiver(wakeWordReceiver);
            } catch (IllegalArgumentException e) {
                // Already unregistered — safe to ignore
            }
            wakeWordReceiver = null;
        }
    }

    // ── React Native methods ──────────────────────────────────────────────────

    @ReactMethod
    public void startListening(String keyword, Promise promise) {
        try {
            // Persist to SharedPreferences so BootReceiver + MainApplication can read it
            persistSafetyMode(true);

            Intent intent = new Intent(reactContext, VoiceActivationService.class);
            intent.setAction("START");
            intent.putExtra(VoiceActivationService.EXTRA_KEYWORD, keyword);
            
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                reactContext.startForegroundService(intent);
            } else {
                reactContext.startService(intent);
            }

            promise.resolve(true);
        } catch (Exception e) {
            Log.e(TAG, "startListening error", e);
            promise.reject("START_VOICE_ERROR", e.getMessage());
        }
    }

    @ReactMethod
    public void stopListening(Promise promise) {
        try {
            persistSafetyMode(false);

            Intent intent = new Intent(reactContext, VoiceActivationService.class);
            intent.setAction("STOP");
            reactContext.startService(intent); // Legacy service expects STOP action in startService
            reactContext.stopService(intent);
            promise.resolve(true);
        } catch (Exception e) {
            Log.e(TAG, "stopListening error", e);
            promise.reject("STOP_VOICE_ERROR", e.getMessage());
        }
    }

    @ReactMethod
    public void updateSOSConfig(String contactsJson, String userName, Promise promise) {
        try {
            SharedPreferences prefs = reactContext.getSharedPreferences(
                    BootReceiver.PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit()
                 .putString(NativeSosDispatcher.KEY_CONTACTS, contactsJson)
                 .putString(NativeSosDispatcher.KEY_USER_NAME, userName)
                 .apply();
            Log.d(TAG, "Saved SOS config for native dispatcher. Contacts=" + contactsJson);
            promise.resolve(true);
        } catch (Exception e) {
            Log.e(TAG, "Error updating native SOS config", e);
            promise.reject("UPDATE_CONFIG_ERROR", e.getMessage());
        }
    }

    @ReactMethod
    public void isBatteryOptimizationIgnored(Promise promise) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) reactContext.getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                promise.resolve(pm.isIgnoringBatteryOptimizations(reactContext.getPackageName()));
                return;
            }
        }
        promise.resolve(true); // Don't block pre-M devices
    }

    @ReactMethod
    public void requestIgnoreBatteryOptimization(Promise promise) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                PowerManager pm = (PowerManager) reactContext.getSystemService(Context.POWER_SERVICE);
                if (pm != null && !pm.isIgnoringBatteryOptimizations(reactContext.getPackageName())) {
                    Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    intent.setData(Uri.parse("package:" + reactContext.getPackageName()));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    reactContext.startActivity(intent);
                }
                promise.resolve(true);
            } catch (Exception e) {
                promise.reject("BATTERY_OPT_ERROR", e.getMessage());
            }
        } else {
            promise.resolve(true);
        }
    }

    // Required for addListener/removeListeners when using NativeEventEmitter on JS side
    @ReactMethod
    public void addListener(String eventName) {}

    @ReactMethod
    public void removeListeners(Integer count) {}

    // ── SharedPreferences persistence ─────────────────────────────────────────

    private void persistSafetyMode(boolean active) {
        SharedPreferences prefs = reactContext.getSharedPreferences(
            BootReceiver.PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean(BootReceiver.KEY_SAFETY_MODE, active).apply();
        Log.d(TAG, "SharedPreferences: isSafetyModeActive = " + active);
    }
}
