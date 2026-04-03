package com.sheildai;

import android.content.Intent;
import android.os.Bundle;
import android.util.Log;

import com.facebook.react.ReactActivity;
import com.facebook.react.ReactActivityDelegate;
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint;
import com.facebook.react.defaults.DefaultReactActivityDelegate;

public class MainActivity extends ReactActivity {

  private static final String TAG = "MainActivity";

  /**
   * Required fix for react-native-screens: prevents Android from trying to restore
   * dead ScreenFragment instances after the app is killed in the background.
   * See: https://github.com/software-mansion/react-native-screens/issues/17
   */
  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(null);
    // Check if launched via WakeWordDetectionReceiver (killed-app SOS trigger path)
    handleSosTriggerIntent(getIntent());
  }

  /**
   * Called if the activity is already running (singleTask) when the intent arrives.
   * This handles the case where the app is backgrounded but not killed.
   */
  @Override
  protected void onNewIntent(Intent intent) {
    super.onNewIntent(intent);
    handleSosTriggerIntent(intent);
  }

  /**
   * If the launching intent carries TRIGGER_SOS=true (set by WakeWordDetectionReceiver
   * when the app was dead), emit the wake-word event to JS as soon as the React runtime
   * is ready. We post with a small delay to give the SafetyContext time to initialise.
   */
  private void handleSosTriggerIntent(Intent intent) {
    if (intent == null) return;
    boolean triggerSos = intent.getBooleanExtra(
        WakeWordDetectionReceiver.EXTRA_TRIGGER_SOS, false);
    if (triggerSos) {
      Log.i(TAG, "🚨 TRIGGER_SOS extra detected — scheduling wake-word emission after JS init");
      // Clear the flag so it doesn't re-trigger on activity recreation
      intent.removeExtra(WakeWordDetectionReceiver.EXTRA_TRIGGER_SOS);

      // Post delayed so SafetyContext listener has time to register
      new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> {
        Log.i(TAG, "Emitting wake-word event to JS (killed-app SOS path)");
        VoiceActivationModule.emitWakeWordEvent(getApplicationContext());
      }, 2500); // 2.5 seconds — enough for React bridge and SafetyContext to initialise
    }
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  @Override
  protected String getMainComponentName() {
    return "SHEildAI";
  }

  /**
   * Returns the instance of the {@link ReactActivityDelegate}. Here we use a util class {@link
   * DefaultReactActivityDelegate} which allows you to easily enable Fabric and Concurrent React
   * (aka React 18) with two boolean flags.
   */
  @Override
  protected ReactActivityDelegate createReactActivityDelegate() {
    return new DefaultReactActivityDelegate(
        this,
        getMainComponentName(),
        // If you opted-in for the New Architecture, we enable the Fabric Renderer.
        DefaultNewArchitectureEntryPoint.getFabricEnabled());
  }
}
