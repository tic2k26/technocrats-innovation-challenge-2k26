import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';
import Geolocation from 'react-native-geolocation-service';

const { BackgroundVideo, EmergencySms } = NativeModules;

module.exports = async (taskData) => {
  console.log('[HEADLESS] 🚨 Voice-Activated SOS Task TRIGGERED');

  try {
    // 1. Immediately start native recording if available
    if (BackgroundVideo) {
      console.log('[HEADLESS] 🎥 Authorising Background Recording...');
      BackgroundVideo.start();
    }

    // 2. Fetch required state from storage (Headless task doesn't have React Context)
    const contactsJson = await AsyncStorage.getItem('trustedContacts');
    const contacts = contactsJson ? JSON.parse(contactsJson).slice(0, 5) : [];

    if (contacts.length === 0) {
      console.warn('[HEADLESS] No contacts found in storage. SOS flow restricted.');
    }

    // 3. Get Current Position for the SMS
    Geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const mapsLink = `https://maps.google.com/?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
        const timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        const message = `🚨 Emergency! I need help.\nMy location: ${mapsLink}\nTime: ${timeStr}`;

        // 4. Send SMS to all contacts via Direct Native Module
        if (EmergencySms && contacts.length > 0) {
          for (const contact of contacts) {
            console.log(`[HEADLESS] 📟 Sending Direct SMS to ${contact}...`);
            // We use the direct native method specifically because it doesn't require UI response
            try {
              await EmergencySms.sendSms(contact, message);
            } catch (smsError) {
              console.error(`[HEADLESS] Failed to send SMS to ${contact}:`, smsError);
            }
          }
        }
      },
      async (error) => {
        console.error('[HEADLESS] Geolocation failed:', error.message);
        // Fallback: Send SMS without location if geoloc fails
        if (EmergencySms && contacts.length > 0) {
            const messageFallback = `🚨 Emergency! I need help. (GPS location unavailable)\nTime: ${new Date().toLocaleTimeString()}`;
            for (const contact of contacts) {
                try {
                    await EmergencySms.sendSms(contact, messageFallback);
                } catch (smsError) {
                    console.error(`[HEADLESS] Failed to send fallback SMS to ${contact}:`, smsError);
                }
            }
        }
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );

    // 5. Cleanup / Finish
    console.log('[HEADLESS] SOS trigger successfully handled in background.');
    
  } catch (err) {
    console.error('[HEADLESS] Fatal error in SOS task:', err);
  }
};
