package com.sheildai;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.location.Location;
import android.location.LocationManager;
import android.os.Build;
import android.telephony.SmsManager;
import android.util.Log;

import org.json.JSONArray;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * NativeSosDispatcher
 *
 * Triggers the full SOS flow using ONLY native Android APIs — no React Native bridge required.
 * Used when the wake word is detected and the app process is dead.
 *
 * Flow:
 *   1. Read trusted contacts from SharedPreferences (saved by the JS layer)
 *   2. Get last-known GPS location from system LocationManager
 *   3. Compose emergency SMS with map link
 *   4. Send SMS to all contacts via SmsManager
 *   5. Optionally start BackgroundVideoService (camera recording)
 *
 * This dispatcher intentionally has ZERO dependency on the React Native runtime.
 */
public class NativeSosDispatcher {

    private static final String TAG = "NativeSosDispatcher";

    /**
     * SharedPreferences key where SafetyContext.tsx saves trusted contacts as a JSON array.
     * Must match the key used in AsyncStorage / the native persistence bridge.
     */
    static final String PREFS_NAME         = "SHEildAIPrefs";
    static final String KEY_CONTACTS       = "trustedContacts";
    static final String KEY_USER_NAME      = "userName";

    /**
     * Dispatch SOS from a native-only context — no UI, no JS bridge needed.
     * Safe to call from BroadcastReceiver.onReceive().
     */
    public static void dispatch(Context context) {
        Log.i(TAG, "🚨 NativeSosDispatcher.dispatch() — sending SOS without UI");

        List<String> contacts = loadContacts(context);
        if (contacts.isEmpty()) {
            Log.w(TAG, "No trusted contacts saved — cannot send SOS SMS");
            // Still start video recording as evidence even without contacts
            startVideoRecording(context);
            return;
        }

        // Get best available location
        String mapsLink = getBestLocationLink(context);
        String timeStr  = new SimpleDateFormat("dd/MM/yyyy HH:mm:ss", Locale.getDefault()).format(new Date());
        String userName = loadUserName(context);

        String message =
            "🚨 EMERGENCY! " + (userName.isEmpty() ? "Someone" : userName) + " needs help!\n" +
            "Location: " + mapsLink + "\n" +
            "Time: " + timeStr + "\n" +
            "(Triggered via voice SOS)";

        // Send SMS to all contacts
        sendSmsToAll(context, contacts, message);

        // Start background video recording as evidence
        startVideoRecording(context);

        Log.i(TAG, "✅ Native SOS dispatched to " + contacts.size() + " contacts");
    }

    // ── Contact loading ───────────────────────────────────────────────────────

    private static List<String> loadContacts(Context context) {
        List<String> result = new ArrayList<>();
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String json = prefs.getString(KEY_CONTACTS, null);
            if (json == null || json.isEmpty()) return result;

            JSONArray arr = new JSONArray(json);
            for (int i = 0; i < arr.length() && i < 5; i++) { // max 5 contacts
                String num = arr.getString(i).trim();
                if (!num.isEmpty()) {
                    result.add(formatPhone(num));
                }
            }
            Log.d(TAG, "Loaded " + result.size() + " contacts from SharedPreferences");
        } catch (Exception e) {
            Log.e(TAG, "Failed to load contacts", e);
        }
        return result;
    }

    private static String loadUserName(Context context) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            return prefs.getString(KEY_USER_NAME, "");
        } catch (Exception e) {
            return "";
        }
    }

    private static String formatPhone(String num) {
        String clean = num.replaceAll("[^0-9+]", "");
        if (clean.length() == 10) return "+91" + clean;
        if (clean.length() == 12 && clean.startsWith("91")) return "+" + clean;
        return clean.startsWith("+") ? clean : "+" + clean;
    }

    // ── Location ──────────────────────────────────────────────────────────────

    private static String getBestLocationLink(Context context) {
        try {
            LocationManager lm = (LocationManager) context.getSystemService(Context.LOCATION_SERVICE);
            if (lm == null) return "Location unavailable";

            Location best = null;

            // Try GPS first, fall back to network
            String[] providers = { LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER };
            for (String provider : providers) {
                try {
                    Location loc = lm.getLastKnownLocation(provider);
                    if (loc != null) {
                        if (best == null || loc.getAccuracy() < best.getAccuracy()) {
                            best = loc;
                        }
                    }
                } catch (SecurityException ignored) {}
            }

            if (best != null) {
                return String.format(Locale.US,
                    "https://maps.google.com/?q=%.6f,%.6f",
                    best.getLatitude(), best.getLongitude());
            }
        } catch (Exception e) {
            Log.e(TAG, "Failed to get location", e);
        }
        return "Location unavailable";
    }

    // ── SMS sending ───────────────────────────────────────────────────────────

    private static void sendSmsToAll(Context context, List<String> contacts, String message) {
        try {
            SmsManager smsManager;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                smsManager = context.getSystemService(SmsManager.class);
            } else {
                smsManager = SmsManager.getDefault();
            }

            if (smsManager == null) {
                Log.e(TAG, "SmsManager unavailable");
                return;
            }

            for (String contact : contacts) {
                try {
                    // Split into parts if message is too long
                    ArrayList<String> parts = smsManager.divideMessage(message);
                    smsManager.sendMultipartTextMessage(contact, null, parts, null, null);
                    Log.i(TAG, "📱 Emergency SMS sent to: " + contact);
                } catch (Exception e) {
                    Log.e(TAG, "Failed to send SMS to " + contact, e);
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "sendSmsToAll error", e);
        }
    }

    // ── Video recording ───────────────────────────────────────────────────────

    private static void startVideoRecording(Context context) {
        try {
            Intent intent = new Intent(context, BackgroundVideoService.class);
            intent.setAction("START");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent);
            } else {
                context.startService(intent);
            }
            Log.i(TAG, "📹 Started BackgroundVideoService for evidence recording");
        } catch (Exception e) {
            Log.e(TAG, "Failed to start video recording", e);
        }
    }
}
