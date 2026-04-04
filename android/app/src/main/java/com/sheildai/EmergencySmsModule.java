package com.sheildai;

import android.telephony.SmsManager;
import android.util.Log;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

import java.util.ArrayList;

public class EmergencySmsModule extends ReactContextBaseJavaModule {

    public EmergencySmsModule(ReactApplicationContext reactContext) {
        super(reactContext);
    }

    @Override
    public String getName() {
        return "EmergencySms";
    }

    @ReactMethod
    public void sendSms(String phoneNumber, String msg, Promise promise) {
        try {
            Log.d("EmergencySms", "Attempting to send SMS to " + phoneNumber);
            SmsManager smsManager = SmsManager.getDefault();
            
            // Because our messages contain emojis (🚨 ✅), they are transmitted in UCS-2 encoding.
            // UCS-2 limits single SMS messages to 70 characters instead of 160.
            // Therefore, we MUST use sendMultipartTextMessage to prevent silent aborts.
            ArrayList<String> parts = smsManager.divideMessage(msg);
            smsManager.sendMultipartTextMessage(phoneNumber, null, parts, null, null);
            
            Log.d("EmergencySms", "SMS dispatched to " + phoneNumber);
            promise.resolve(true);
        } catch (Exception ex) {
            Log.e("EmergencySms", "SMS send failed: " + ex.getMessage());
            ex.printStackTrace();
            promise.reject("SMS_FAILED", ex.getMessage());
        }
    }

    // Required for addListener/removeListeners when using NativeEventEmitter on JS side
    @ReactMethod
    public void addListener(String eventName) {}

    @ReactMethod
    public void removeListeners(Integer count) {}
}
