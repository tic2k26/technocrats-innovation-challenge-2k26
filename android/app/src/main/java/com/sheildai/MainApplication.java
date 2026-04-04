package com.sheildai;

import android.app.Application;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import com.facebook.react.PackageList;
import com.facebook.react.ReactApplication;
import com.facebook.react.ReactNativeHost;
import com.facebook.react.ReactPackage;
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint;
import com.facebook.react.defaults.DefaultReactNativeHost;
import com.facebook.soloader.SoLoader;
import java.util.List;

public class MainApplication extends Application implements ReactApplication {

  private final ReactNativeHost mReactNativeHost =
      new DefaultReactNativeHost(this) {
        @Override
        public boolean getUseDeveloperSupport() {
          return BuildConfig.DEBUG;
        }

        @Override
        protected List<ReactPackage> getPackages() {
          @SuppressWarnings("UnnecessaryLocalVariable")
          List<ReactPackage> packages = new PackageList(this).getPackages();
          // packages.add(new MyReactNativePackage());
          packages.add(new AudioMuterPackage());
          packages.add(new BackgroundVideoPackage());
          packages.add(new EmergencySmsPackage());
          packages.add(new VoiceActivationPackage());
          return packages;
        }

        @Override
        protected String getJSMainModuleName() {
          return "index";
        }

        @Override
        protected boolean isNewArchEnabled() {
          return BuildConfig.IS_NEW_ARCHITECTURE_ENABLED;
        }

        @Override
        protected Boolean isHermesEnabled() {
          return BuildConfig.IS_HERMES_ENABLED;
        }
      };

  @Override
  public ReactNativeHost getReactNativeHost() {
    return mReactNativeHost;
  }

  @Override
  public void onCreate() {
    super.onCreate();
    SoLoader.init(this, /* native exopackage */ false);
    if (BuildConfig.IS_NEW_ARCHITECTURE_ENABLED) {
      DefaultNewArchitectureEntryPoint.load();
    }
    ReactNativeFlipper.initializeFlipper(this, getReactNativeHost().getReactInstanceManager());

    // Auto-resume wake-word service if Safety Mode was active before app was killed / restarted
    autoStartWakeWordService();
  }

  /**
   * Reads native SharedPreferences (written by VoiceActivationModule) to decide
   * whether to restart the wake-word foreground service when the app process starts.
   * This bridges the gap between service kill (by OS) and the JS layer restarting.
   */
  private void autoStartWakeWordService() {
    try {
      SharedPreferences prefs = getSharedPreferences(
          BootReceiver.PREFS_NAME, MODE_PRIVATE);
      boolean safetyModeActive = prefs.getBoolean(BootReceiver.KEY_SAFETY_MODE, false);
      if (safetyModeActive) {
        android.util.Log.i("MainApplication",
            "Safety Mode was ON — auto-starting legacy VoiceActivationService");
        Intent svcIntent = new Intent(this, VoiceActivationService.class);
        svcIntent.setAction("START");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          startForegroundService(svcIntent);
        } else {
          startService(svcIntent);
        }
      }
    } catch (Exception e) {
      android.util.Log.e("MainApplication", "autoStartWakeWordService error", e);
    }
  }
}
