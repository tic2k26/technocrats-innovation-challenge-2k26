import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import {
  Alert,
  Platform,
  NativeModules,
  NativeEventEmitter,
  PermissionsAndroid,
  AppState,
  AppStateStatus,
} from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import { check, request, PERMISSIONS, RESULTS, openSettings } from 'react-native-permissions';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BackgroundService from 'react-native-background-actions';

const { EmergencySms, BackgroundVideo, AudioMuter } = NativeModules;
// const { WakeWord } = NativeModules; // Disabled for now
const riskData = require('../../risk_data.json');

/** Recording duration: 2 minutes */
const MAX_RECORDING_SECONDS = 120;

// ─── Data Models ──────────────────────────────────────────────────────────────

interface LocationState {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  altitude: number | null;
  speed: number | null;
}

/**
 * SOSSession — the authoritative record of a single emergency event.
 * Created when SOS is triggered, closed only when "I'm Safe" is confirmed.
 * Recording lifecycle is independent of the session lifecycle.
 */
interface SOSSession {
  sessionId: string;       // e.g. "sos-1712001234567"
  startTime: string;       // ISO 8601
  endTime?: string;        // ISO 8601, present only when COMPLETED
  status: 'ACTIVE' | 'COMPLETED';
  triggerLocation: {
    latitude: number | null;
    longitude: number | null;
  };
}

type PermissionStatus = 'checking' | 'granted' | 'denied' | 'blocked' | 'unavailable';
type GpsStatus = 'checking' | 'enabled' | 'disabled';
type LocationError = 'none' | 'gps_off' | 'flight_mode' | 'no_signal' | 'timeout';

interface UserProfile {
  name: string;
  phone: string;
  isComplete: boolean;
}

interface AlertItem {
  id: string;
  type: 'ZONE' | 'SOS' | 'SAFE';
  title: string;
  body: string;
  timestamp: Date;
  riskLevel: string;
}

// ─── Context Interface ─────────────────────────────────────────────────────────

interface SafetyContextType {
  location: LocationState;
  isTracking: boolean;
  permissionStatus: PermissionStatus;
  gpsStatus: GpsStatus;
  locationError: LocationError;
  smsPermission: PermissionStatus;
  trustedContacts: string[];
  inputContacts: string[];
  setInputContacts: (contacts: string[]) => void;
  currentRisk: { score: number; label: string; zone: string; isDataAvailable: boolean; isEnteringZoneSoon: boolean };
  alerts: AlertItem[];
  isAppReady: boolean;
  userProfile: UserProfile;
  pendingSafetyCheck: boolean;
  /** Zone-suppression only — does NOT end session */
  acknowledgeSafetyCheck: () => void;
  updateUserProfile: (profile: Partial<UserProfile>) => Promise<void>;
  saveTrustedContact: () => Promise<void>;
  /** Whether an SOS session is currently ACTIVE */
  isSOSActive: boolean;
  /** The full session object (null when no active session) */
  sosSession: SOSSession | null;
  /** Seconds the current session has been running (counts up) */
  activeSessionDuration: number;
  /** True only while camera+mic are actively capturing */
  isRecording: boolean;
  /** Seconds remaining until recording auto-stops (counts down from 120) */
  recordingTimeLeft: number;
  /** Start a new SOS session (ignored if one is already ACTIVE) */
  triggerSOSFlow: () => Promise<void>;
  /**
   * Properly end the session: sends SAFE SMS, marks COMPLETED.
   * If recording is still active, shows a confirmation dialog first.
   * This is the ONLY way to end a session (the "I'm Safe" action).
   */
  confirmSafe: () => void;
  /** Hard-cancel: force-stops SOS + recording without sending SAFE SMS (for accidental triggers) */
  cancelSOSFlow: () => void;
  /** Stop recording immediately — saves file, does NOT end the session */
  stopRecording: () => void;
  startLocationTracking: () => void;
  requestLocationPermissions: () => Promise<boolean>;
}

// ─── Context & Helpers ────────────────────────────────────────────────────────

const SafetyContext = createContext<SafetyContextType | undefined>(undefined);

const sleep = (time: number) => new Promise<void>((resolve) => setTimeout(() => resolve(), time));

/**
 * Helper: send an SMS with automatic retry.
 * Attempts up to `maxAttempts` times with a 2-second delay between retries.
 */
const sendSmsWithRetry = async (
  emergencySmsNative: any,
  contact: string,
  message: string,
  maxAttempts = 3
): Promise<boolean> => {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`[SOS] Sending SMS to ${contact} (attempt ${attempt})`);
      await emergencySmsNative.sendSms(contact.trim(), message);
      console.log(`[SOS] SMS sent to ${contact}`);
      return true;
    } catch (e) {
      console.warn(`[SOS] SMS attempt ${attempt} failed for ${contact}:`, e);
      if (attempt < maxAttempts) await sleep(2000);
    }
  }
  console.error(`[SOS] All ${maxAttempts} SMS attempts failed for ${contact}`);
  return false;
};

/** Build a Google Maps link from coordinates */
const buildMapsLink = (lat: number | null, lon: number | null): string => {
  if (lat !== null && lon !== null) {
    return `https://maps.google.com/?q=${lat.toFixed(6)},${lon.toFixed(6)}`;
  }
  return 'Location unavailable';
};

/** Build a one-shot current timestamp string */
const buildTimestamp = (): string =>
  new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'medium' });

const backgroundVoiceTask = async (taskDataArguments: any) => {
  const { delay } = taskDataArguments;
  while (BackgroundService.isRunning()) {
    await sleep(delay);
  }
};

const backgroundOptions = {
  taskName: 'SafetyMonitor',
  taskTitle: 'SHEildAI is guarding you',
  taskDesc: 'Autonomous background safety monitoring active.',
  taskIcon: { name: 'ic_launcher', type: 'mipmap' },
  color: '#dc2626',
  parameters: { delay: 2000 },
};

const calcDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const PROXIMITY_THRESHOLD = 1; // km

// ─── Provider ─────────────────────────────────────────────────────────────────

export const SafetyProvider: React.FC<{ children: ReactNode }> = ({ children }) => {

  // Location
  const [location, setLocation] = useState<LocationState>({
    latitude: null, longitude: null, accuracy: null, altitude: null, speed: null,
  });
  const locationRef = useRef<LocationState>(location);
  useEffect(() => { locationRef.current = location; }, [location]);

  // Voice monitoring (Optional/Disabled)
  const [isVoiceMonitoring, setIsVoiceMonitoring] = useState(false);

  // SOS session
  const [isSOSActive, setIsSOSActive] = useState(false);
  const [sosSession, setSosSession] = useState<SOSSession | null>(null);
  const [activeSessionDuration, setActiveSessionDuration] = useState(0);
  const sosActiveRef = useRef(false);
  const sessionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Recording
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTimeLeft, setRecordingTimeLeft] = useState(MAX_RECORDING_SECONDS);
  const autoStopTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // App state
  const [isTracking, setIsTracking] = useState(false);
  const [watchId, setWatchId] = useState<number | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>('checking');
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>('checking');
  const [locationError, setLocationError] = useState<LocationError>('none');
  const [smsPermission, setSmsPermission] = useState<PermissionStatus>('checking');
  const [isAppReady, setIsAppReady] = useState(false);
  const [trustedContacts, setTrustedContacts] = useState<string[]>([]);
  const [inputContacts, setInputContacts] = useState<string[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile>({ name: '', phone: '', isComplete: false });
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);

  // Use refs for values needed in background-sensitive callbacks
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const [currentRisk, setCurrentRisk] = useState<{ score: number; label: string; zone: string; isDataAvailable: boolean; isEnteringZoneSoon: boolean }>({
    score: 0, label: 'SAFE', zone: 'Scanning...', isDataAvailable: true, isEnteringZoneSoon: false,
  });
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [pendingSafetyCheck, setPendingSafetyCheck] = useState(false);
  const lastAlertLevel = useRef<string>('SAFE');
  const acknowledgedZoneRef = useRef<string | null>(null);
  const canUseApp = permissionStatus === 'granted' && gpsStatus === 'enabled';

  // ── Session elapsed timer ────────────────────────────────────────────────────

  useEffect(() => {
    if (isSOSActive) {
      setActiveSessionDuration(0);
      sessionTimerRef.current = setInterval(() => {
        setActiveSessionDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (sessionTimerRef.current) {
        clearInterval(sessionTimerRef.current);
        sessionTimerRef.current = null;
      }
      setActiveSessionDuration(0);
    }
    return () => {
      if (sessionTimerRef.current) {
        clearInterval(sessionTimerRef.current);
        sessionTimerRef.current = null;
      }
    };
  }, [isSOSActive]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      appStateRef.current = nextAppState;
      setAppState(nextAppState);
    });
    return () => subscription.remove();
  }, []);

  // ── Recording helpers ────────────────────────────────────────────────────────

  const clearRecordingTimers = useCallback(() => {
    if (autoStopTimeoutRef.current) { clearTimeout(autoStopTimeoutRef.current); autoStopTimeoutRef.current = null; }
    if (countdownIntervalRef.current) { clearInterval(countdownIntervalRef.current); countdownIntervalRef.current = null; }
  }, []);

  const stopRecording = useCallback(() => {
    clearRecordingTimers();
    if (BackgroundVideo) BackgroundVideo.stop();
    setIsRecording(false);
    setRecordingTimeLeft(MAX_RECORDING_SECONDS);
    console.log('⏹ Recording stopped (manual or auto)');
  }, [clearRecordingTimers]);

  // Listen for native auto-stop event
  useEffect(() => {
    if (!BackgroundVideo) return;
    const emitter = new NativeEventEmitter(BackgroundVideo);
    const sub = emitter.addListener('onRecordingStopped', () => {
      console.log('📡 onRecordingStopped from native — syncing JS state');
      clearRecordingTimers();
      setIsRecording(false);
      setRecordingTimeLeft(MAX_RECORDING_SECONDS);
    });
    return () => sub.remove();
  }, [clearRecordingTimers]);

  // ── _endSession ──────────────────────────────────────────────────────────────
  // Private helper — marks session COMPLETED and dispatches the SAFE SMS.
  // Called by confirmSafe() after any optional recording prompt is resolved.

  const _endSession = useCallback(async (
    session: SOSSession,
    currentSmsPermission: PermissionStatus,
    contacts: string[]
  ) => {
    const endTime = new Date().toISOString();
    const completedSession: SOSSession = { ...session, status: 'COMPLETED', endTime };

    // Persist completed session (kept for audit/history)
    AsyncStorage.setItem('sosSession', JSON.stringify(completedSession));
    AsyncStorage.setItem('isSOSActive', 'false');

    // ── Fetch FRESH location for the Safe SMS ──────────────────────────────────
    let safeLocation = locationRef.current;
    try {
      safeLocation = await new Promise<LocationState>((resolve, reject) => {
        Geolocation.getCurrentPosition(
          pos => resolve({
            latitude: pos.coords.latitude, longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy, altitude: pos.coords.altitude, speed: pos.coords.speed,
          }),
          err => reject(err),
          { enableHighAccuracy: true, timeout: 2000, maximumAge: 0 }
        );
      });
      console.log('[SOS] Fresh location for Safe SMS:', safeLocation.latitude, safeLocation.longitude);
    } catch (e) {
      console.warn('[SOS] Could not get fresh location for Safe SMS within 2s — using last known:', e);
    }

    // ── Compose and send Safe SMS ──────────────────────────────────────────────
    const { latitude, longitude } = safeLocation;
    const mapsLink = buildMapsLink(latitude, longitude);
    const timeStr = buildTimestamp();
    const safeMsg =
      `✅ I'm safe now.\n` +
      `My current location: ${mapsLink}\n` +
      `Time: ${timeStr}`;

    if (contacts.length > 0 && Platform.OS === 'android' && currentSmsPermission === 'granted' && EmergencySms) {
      const results = await Promise.all(
        contacts.map(contact => sendSmsWithRetry(EmergencySms, contact, safeMsg))
      );
      const sent = results.filter(Boolean).length;
      console.log(`📨 Safe SMS sent to ${sent}/${contacts.length} contacts`);
    }

    // Add to alert history
    const safeAlert: AlertItem = {
      id: Date.now().toString(),
      type: 'SAFE',
      title: '✅ Safety Confirmed',
      body: `Safe confirmation sent to ${contacts.length} contact${contacts.length !== 1 ? 's' : ''}. Location shared.`,
      timestamp: new Date(),
      riskLevel: 'SAFE',
    };
    setAlerts(prev => [safeAlert, ...prev]);

    // Reset all SOS state
    sosActiveRef.current = false;
    setIsSOSActive(false);
    setSosSession(null);

    console.log('✅ SOS session ended:', completedSession.sessionId);
  }, []);

  // ── confirmSafe ──────────────────────────────────────────────────────────────
  // The ONLY proper way to end an SOS session — called by the "I'm Safe" button.

  const confirmSafe = useCallback(() => {
    if (!sosActiveRef.current || !sosSession || sosSession.status !== 'ACTIVE') {
      console.log('confirmSafe: no active session — ignoring');
      return;
    }

    const session = sosSession;
    const contacts = trustedContacts.slice(0, 5);

    const doEnd = () => _endSession(session, smsPermission, contacts);

    if (isRecording) {
      // Ask whether to stop recording too
      Alert.alert(
        '✅ Confirm You Are Safe',
        'You have an active recording. What would you like to do?',
        [
          {
            text: 'Stop Recording & End Session',
            style: 'destructive',
            onPress: () => {
              stopRecording();
              doEnd();
            },
          },
          {
            text: 'Keep Recording, End Session',
            onPress: () => doEnd(),
          },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    } else {
      // No recording active — end session immediately
      Alert.alert(
        '✅ Stay Safe!',
        `Safe confirmation will be sent to ${contacts.length} contact${contacts.length !== 1 ? 's' : ''}. Location shared.`,
        [{ text: 'OK' }]
      );
      doEnd();
    }
  }, [sosSession, isRecording, trustedContacts, smsPermission, stopRecording, _endSession]);

  // ── acknowledgeSafetyCheck ──────────────────────────────────────────────────
  // Zone suppression only — does NOT touch the SOS session lifecycle.

  const acknowledgeSafetyCheck = useCallback(() => {
    setPendingSafetyCheck(false);
    setCurrentRisk(prev => {
      acknowledgedZoneRef.current = prev.zone;
      return { ...prev, label: 'SAFE', score: 0, zone: 'SAFE ZONE (Acknowledged)' };
    });
  }, []);

  // ── Startup data load ────────────────────────────────────────────────────────

  useEffect(() => {
    const loadData = async () => {
      try {
        const [contactsStr, profileStr, sosStateStr, sessionStr] = await Promise.all([
          AsyncStorage.getItem('trustedContacts'),
          AsyncStorage.getItem('userProfile'),
          AsyncStorage.getItem('isSOSActive'),
          AsyncStorage.getItem('sosSession'),
        ]);

        if (contactsStr) {
          const loaded = JSON.parse(contactsStr);
          setTrustedContacts(loaded);
          setInputContacts(loaded);
        }
        if (profileStr) setUserProfile(JSON.parse(profileStr));

        // Restore active session if app was restarted during an emergency
        if (sessionStr) {
          const restoredSession: SOSSession = JSON.parse(sessionStr);
          if (restoredSession.status === 'ACTIVE') {
            console.log('🔄 Restoring active SOS session:', restoredSession.sessionId);
            setSosSession(restoredSession);
            sosActiveRef.current = true;
            setIsSOSActive(true);
            // Note: recording cannot be restored — native service was killed
            // isRecording stays false; user must press I'm Safe to close session
          }
        } else if (sosStateStr === 'true') {
          // Legacy fallback for devices that only have the old boolean flag
          sosActiveRef.current = true;
          setIsSOSActive(true);
        }
      } catch (e) {
        console.log('loadData error:', e);
      }
    };
    loadData();
  }, []);

  // ── Profile & contacts ───────────────────────────────────────────────────────

  const updateUserProfile = async (updates: Partial<UserProfile>) => {
    const newProfile = {
      ...userProfile, ...updates,
      isComplete: !!(updates.name || userProfile.name) && !!(updates.phone || userProfile.phone),
    };
    setUserProfile(newProfile);
    await AsyncStorage.setItem('userProfile', JSON.stringify(newProfile));
  };

  const saveTrustedContacts = async () => {
    const valid = inputContacts.filter(c => /^\d{10}$/.test(c.trim()));
    if (valid.length > 0) {
      await AsyncStorage.setItem('trustedContacts', JSON.stringify(valid));
      setTrustedContacts(valid);
      Alert.alert('Success', `${valid.length} trusted contacts saved.`);
    } else {
      Alert.alert('Invalid Numbers', 'Please enter valid 10-digit phone numbers.');
    }
  };

  const formatPhoneNumber = (num: string) => {
    const clean = num.replace(/\D/g, '');
    if (clean.length === 10) return `+91${clean}`;
    if (clean.length === 12 && clean.startsWith('91')) return `+${clean}`;
    return clean.startsWith('+') ? clean : `+${clean}`;
  };

  // ── _doTrigger ───────────────────────────────────────────────────────────────
  // Core SOS engine: creates session, starts recording, fetches live GPS,
  // composes & sends emergency SMS with retry. Called from triggerSOSFlow.

  const _doTrigger = useCallback(async (contacts: string[]) => {
    // Build session object
    const newSession: SOSSession = {
      sessionId: `sos-${Date.now()}`,
      startTime: new Date().toISOString(),
      status: 'ACTIVE',
      triggerLocation: {
        latitude: locationRef.current.latitude,
        longitude: locationRef.current.longitude,
      },
    };

    sosActiveRef.current = true;
    setIsSOSActive(true);
    setSosSession(newSession);
    AsyncStorage.setItem('isSOSActive', 'true');
    AsyncStorage.setItem('sosSession', JSON.stringify(newSession));

    // Request Camera & Microphone permissions (required for Android 14 foreground services)
    if (Platform.OS === 'android') {
      const camStatus = await check(PERMISSIONS.ANDROID.CAMERA);
      if (camStatus !== RESULTS.GRANTED) await request(PERMISSIONS.ANDROID.CAMERA);
      
      const micStatus = await check(PERMISSIONS.ANDROID.RECORD_AUDIO);
      if (micStatus !== RESULTS.GRANTED) await request(PERMISSIONS.ANDROID.RECORD_AUDIO);

      if (Number(Platform.Version) >= 33) {
        const notifStatus = await check(PERMISSIONS.ANDROID.POST_NOTIFICATIONS);
        if (notifStatus !== RESULTS.GRANTED) await request(PERMISSIONS.ANDROID.POST_NOTIFICATIONS);
      }
    }

    // ── Start native recording service + JS countdown ──────────────────────────
    // This is the ONLY authorised place to start a recording. It is called
    // exclusively from _doTrigger() which is reachable only via triggerSOSFlow().
    console.log('[SOS] Recording started — authorised by active SOS session');
    if (BackgroundVideo) BackgroundVideo.start();
    setIsRecording(true);
    setRecordingTimeLeft(MAX_RECORDING_SECONDS);

    countdownIntervalRef.current = setInterval(() => {
      setRecordingTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(countdownIntervalRef.current!);
          countdownIntervalRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    autoStopTimeoutRef.current = setTimeout(() => {
      console.log('⏰ JS auto-stop after 2 minutes');
      stopRecording();
    }, MAX_RECORDING_SECONDS * 1000);

    // ── Request SMS permission ─────────────────────────────────────────────────
    let currentSmsPermission = smsPermission;
    if (Platform.OS === 'android' && currentSmsPermission !== 'granted') {
      const sReq = await request(PERMISSIONS.ANDROID.SEND_SMS);
      currentSmsPermission = sReq === RESULTS.GRANTED ? 'granted' : 'denied';
      setSmsPermission(currentSmsPermission);
    }

    // ── Fetch live GPS for emergency SMS ──────────────────────────────────────
    let sosLocation = locationRef.current;
    try {
      sosLocation = await new Promise<LocationState>((resolve, reject) => {
        Geolocation.getCurrentPosition(
          pos => resolve({
            latitude: pos.coords.latitude, longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy, altitude: pos.coords.altitude, speed: pos.coords.speed,
          }),
          err => reject(err),
          { enableHighAccuracy: true, timeout: 2000, maximumAge: 0 }
        );
      });
      console.log('[SOS] Live GPS for SOS SMS:', sosLocation.latitude, sosLocation.longitude);
    } catch (e) {
      console.warn('[SOS] Could not get precise location for SOS SMS within 2s — using last known/unavailable');
    }

    // Update session with refined location
    const sessionWithLocation: SOSSession = {
      ...newSession,
      triggerLocation: { latitude: sosLocation.latitude, longitude: sosLocation.longitude },
    };
    setSosSession(sessionWithLocation);
    AsyncStorage.setItem('sosSession', JSON.stringify(sessionWithLocation));

    // ── Compose and send Emergency SMS with retry ─────────────────────────────
    if (contacts.length > 0) {
      const mapsLink = buildMapsLink(sosLocation.latitude, sosLocation.longitude);
      const timeStr = buildTimestamp();
      const emergencyMsg =
        `🚨 Emergency! I need help.\n` +
        `My location: ${mapsLink}\n` +
        `Time: ${timeStr}`;

      if (Platform.OS === 'android' && currentSmsPermission === 'granted' && EmergencySms) {
        const results = await Promise.all(
          contacts.map(contact => sendSmsWithRetry(EmergencySms, contact, emergencyMsg))
        );
        const sent = results.filter(Boolean).length;
        console.log(`🚨 Emergency SMS sent to ${sent}/${contacts.length} contacts`);

        setAlerts(prev => [{
          id: Date.now().toString(),
          type: 'SOS' as const,
          title: '🚨 Emergency SOS Dispatched',
          body: `Emergency alert with location sent to ${sent}/${contacts.length} contact${sent !== 1 ? 's' : ''}.`,
          timestamp: new Date(),
          riskLevel: 'CRITICAL',
        }, ...prev]);

        Alert.alert(
          '🚨 SOS ACTIVATED',
          `Emergency SMS dispatched to ${sent}/${contacts.length} contacts.\n\nLocation shared via Google Maps.`
        );
      } else if (currentSmsPermission !== 'granted') {
        Alert.alert(
          '⚠️ SMS Permission Denied',
          'SOS session started but SMS alerts could not be sent. Please grant SMS permission in settings.'
        );
      }
    }
  }, [smsPermission, stopRecording]);

  // ── triggerSOSFlow ───────────────────────────────────────────────────────────
  // Thin public entry point: guards duplicate sessions + no-contacts warning,
  // then delegates all heavy lifting to _doTrigger.

  const triggerSOSFlow = useCallback(async () => {
    if (sosActiveRef.current) {
      console.log('triggerSOSFlow: session already ACTIVE — ignoring duplicate trigger');
      return;
    }

    const contacts = trustedContacts.slice(0, 5);

    if (contacts.length === 0) {
      Alert.alert(
        '⚠️ No Emergency Contacts',
        'SOS will be triggered but no SMS alerts can be sent. Please add emergency contacts in Profile.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Trigger Anyway',
            style: 'destructive',
            onPress: () => _doTrigger([]),
          },
        ]
      );
      return;
    }

    await _doTrigger(contacts);
  }, [trustedContacts, _doTrigger]);


  // ── cancelSOSFlow ────────────────────────────────────────────────────────────
  // Hard-cancel: used for accidental triggers from HomeScreen. No SAFE SMS sent.

  const cancelSOSFlow = useCallback((silent = false) => {
    if (!sosActiveRef.current && silent) return;
    sosActiveRef.current = false;
    setIsSOSActive(false);
    setSosSession(null);
    AsyncStorage.setItem('isSOSActive', 'false');
    stopRecording();
    if (!silent) {
      Alert.alert('SOS Cancelled', 'Emergency alerting stopped. Background video saved to gallery.');
    }
  }, [stopRecording]);


  const startVoiceMonitoring = useCallback(async () => {
    // Disabled for now
    console.log('Voice monitoring is currently disabled.');
  }, []);

  const stopVoiceMonitoring = useCallback(async () => {
    setIsVoiceMonitoring(false);
  }, []);

  const toggleVoiceMonitoring = useCallback(async () => {
    if (isVoiceMonitoring) {
      Alert.alert(
        '⚠️ Disable Voice Monitoring?',
        'You are about to disable the voice SOS trigger. This may compromise your safety.',
        [
          { text: 'Keep Active', style: 'cancel' },
          { text: 'Disable', style: 'destructive', onPress: stopVoiceMonitoring },
        ]
      );
    } else {
      await startVoiceMonitoring();
    }
  }, [isVoiceMonitoring, startVoiceMonitoring, stopVoiceMonitoring]);

  // ── Risk & alerts ────────────────────────────────────────────────────────────

  const triggerAutomaticAlert = useCallback((label: string, zone: string) => {
    let tier = 1;
    let duration = 10000;

    if (label === 'HIGH') {
      tier = 2; duration = 15000;
      setPendingSafetyCheck(true);
    } else if (label === 'CRITICAL') {
      tier = 3; duration = 20000;
      setPendingSafetyCheck(true);
    } else if (label === 'MEDIUM') {
      setPendingSafetyCheck(true);
    }

    // ── Audio warning only — no recording, no camera access ──────────────────
    // Recording is STRICTLY controlled by the SOS flow (_doTrigger).
    // Risk zone alerts must NEVER touch the camera or microphone.
    if (AudioMuter) {
      AudioMuter.playTieredAlert(tier, duration);
      const msg = `Entering ${label} risk zone: ${zone}. Please stay vigilant.`;
      setTimeout(() => AudioMuter.speak(msg), label === 'CRITICAL' || label === 'HIGH' ? 500 : 1000);
    }

    // ── Guard: Recording is SOS-only ─────────────────────────────────────────
    // If a recording were to be started here it would be a bug.
    // Do NOT call BackgroundVideo.start() from this path.
    console.log(`[ALERT] Risk zone detected (${label} — ${zone}) → NO recording triggered`);
  }, []);

  const calculateRisk = useCallback((lat: number, lon: number) => {
    const hour = new Date().getHours();
    let nearestZone = riskData.zones[0];
    let minDistance = Infinity;

    riskData.zones.forEach((zone: any) => {
      const dist = calcDistance(lat, lon, zone.lat, zone.lon);
      if (dist < minDistance) { minDistance = dist; nearestZone = zone; }
    });

    const isEnteringZoneSoon = minDistance > 1.0 && minDistance <= 1.05;

    if (minDistance > 10.0) {
      acknowledgedZoneRef.current = null;
      setCurrentRisk({ score: 0, label: 'SAFE', zone: 'No peripheral data zones in area.', isDataAvailable: false, isEnteringZoneSoon: false });
      lastAlertLevel.current = 'SAFE';
      return;
    }

    if (minDistance > PROXIMITY_THRESHOLD) {
      acknowledgedZoneRef.current = null;
      setCurrentRisk({ score: 0, label: 'SAFE', zone: 'SAFE ZONE (Monitored Area)', isDataAvailable: true, isEnteringZoneSoon });
      lastAlertLevel.current = 'SAFE';
      if (isEnteringZoneSoon) {
        // Warning zone notification omitted (voice trigger removed)
      }
      return;
    }

    const hourMultiplier = riskData.hour_multipliers[hour] || 0;
    const finalScore = Math.max(0, Math.min(100, Math.round(nearestZone.base_score + hourMultiplier)));
    const label = finalScore >= 76 ? 'CRITICAL' : finalScore >= 56 ? 'HIGH' : finalScore >= 31 ? 'MEDIUM' : 'SAFE';

    if (nearestZone.name === acknowledgedZoneRef.current) {
      setCurrentRisk(prev =>
        prev.label !== 'SAFE'
          ? { score: 0, label: 'SAFE', zone: 'SAFE ZONE (Acknowledged)', isDataAvailable: true, isEnteringZoneSoon: false }
          : prev
      );
      return;
    }

    setCurrentRisk({ score: finalScore, label, zone: nearestZone.name, isDataAvailable: true, isEnteringZoneSoon: false });

    if (label !== lastAlertLevel.current && (label === 'HIGH' || label === 'CRITICAL' || label === 'MEDIUM')) {
      setAlerts(prev => [{
        id: Date.now().toString(),
        type: 'ZONE' as const,
        title: `${label} Risk Zone Entering`,
        body: `Entering ${nearestZone.name}. Stay alert.`,
        timestamp: new Date(),
        riskLevel: label,
      }, ...prev].slice(0, 50));
      triggerAutomaticAlert(label, nearestZone.name);
      if (BackgroundService.isRunning()) {
        BackgroundService.updateNotification({
          taskDesc: `Risk: ${label} in ${nearestZone.name}. Level: ${finalScore}%`,
          color: label === 'CRITICAL' || label === 'HIGH' ? '#ff0000' : '#d97706',
        });
      }
    } else if (label === 'SAFE' && lastAlertLevel.current !== 'SAFE') {
      if (BackgroundService.isRunning()) {
        BackgroundService.updateNotification({ taskDesc: 'Monitoring safety. Safe Zone.', color: '#43A047' });
      }
    }
    lastAlertLevel.current = label;
  }, [triggerAutomaticAlert]);

  // ── Permissions & GPS ────────────────────────────────────────────────────────

  const requestLocationPermissions = useCallback(async (): Promise<boolean> => {
    try {
      const req = Platform.OS === 'ios' ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
      if (await request(req) !== RESULTS.GRANTED) return false;
      if (Platform.OS === 'android') {
        const bgRes = await request(PERMISSIONS.ANDROID.ACCESS_BACKGROUND_LOCATION);
        if (bgRes !== RESULTS.GRANTED) {
          Alert.alert('Background Location Required', 'Please select "Allow all the time".', [{ text: 'OK', onPress: () => openSettings() }]);
          return false;
        }
      }
      return true;
    } catch { return false; }
  }, []);

  const checkAllPermissions = useCallback(async () => {
    const req = Platform.OS === 'ios' ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
    let locState: PermissionStatus = 'denied';
    if (await check(req) === RESULTS.GRANTED) {
      locState = Platform.OS === 'android'
        ? (await check(PERMISSIONS.ANDROID.ACCESS_BACKGROUND_LOCATION) === RESULTS.GRANTED ? 'granted' : 'denied')
        : 'granted';
    }
    setPermissionStatus(locState);
    if (Platform.OS === 'android') {
      const smsP = await check(PERMISSIONS.ANDROID.SEND_SMS);
      setSmsPermission(smsP === RESULTS.GRANTED ? 'granted' : 'denied');
      
      if (Number(Platform.Version) >= 33) {
        await check(PERMISSIONS.ANDROID.POST_NOTIFICATIONS);
      }
    }
  }, []);

  const checkGpsStatus = useCallback((): Promise<{ status: GpsStatus; error: LocationError }> =>
    new Promise(resolve => {
      Geolocation.getCurrentPosition(
        () => resolve({ status: 'enabled', error: 'none' }),
        err => resolve(err.code === 2 || err.code === 5 ? { status: 'disabled', error: 'gps_off' } : { status: 'enabled', error: 'none' }),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
      );
    }),
  []);

  // ── App init ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    const init = async () => {
      await checkAllPermissions();
      setIsAppReady(true);
      const gps = await checkGpsStatus();
      setGpsStatus(gps.status);
      setLocationError(gps.error);
    };
    init();
  }, [checkAllPermissions, checkGpsStatus]);


  useEffect(() => {
    if (!isAppReady) return;
    const interval = setInterval(async () => {
      const locP = Platform.OS === 'android'
        ? await check(PERMISSIONS.ANDROID.ACCESS_BACKGROUND_LOCATION)
        : await check(PERMISSIONS.IOS.LOCATION_WHEN_IN_USE);
      setPermissionStatus(locP === RESULTS.GRANTED ? 'granted' : 'denied');
      const gps = await checkGpsStatus();
      setGpsStatus(gps.status !== 'enabled' ? 'disabled' : 'enabled');
    }, 4000);
    return () => clearInterval(interval);
  }, [isAppReady, checkGpsStatus]);

  // ── Location tracking ─────────────────────────────────────────────────────────

  const elevateToForeground = async () => {
    try {
      if (!BackgroundService.isRunning()) await BackgroundService.start(backgroundVoiceTask, backgroundOptions);
    } catch (e) { console.log('Foreground error:', e); }
  };

  const startLocationTracking = useCallback(() => {
    if (!canUseApp || watchId !== null) return;
    const id = Geolocation.watchPosition(
      pos => {
        const { latitude, longitude, accuracy, altitude, speed } = pos.coords;
        setLocation({ latitude, longitude, accuracy, altitude, speed });
        calculateRisk(latitude, longitude);
      },
      () => {},
      { enableHighAccuracy: true, distanceFilter: 10, interval: 5000, fastestInterval: 3000 }
    );
    setWatchId(id);
    setIsTracking(true);
    elevateToForeground();
  }, [canUseApp, watchId, calculateRisk]);

  useEffect(() => {
    if (isAppReady && canUseApp && !isTracking) startLocationTracking();
  }, [isAppReady, canUseApp, isTracking, startLocationTracking]);

  // ─── Provider value ────────────────────────────────────────────────────────────

  return (
    <SafetyContext.Provider value={{
      location,
      isTracking,
      permissionStatus,
      gpsStatus,
      locationError,
      smsPermission,
      trustedContacts,
      inputContacts,
      setInputContacts,
      currentRisk,
      alerts,
      isAppReady,
      userProfile,
      pendingSafetyCheck,
      acknowledgeSafetyCheck,
      updateUserProfile,
      saveTrustedContact: saveTrustedContacts,
      isSOSActive,
      sosSession,
      activeSessionDuration,
      isRecording,
      recordingTimeLeft,
      triggerSOSFlow,
      confirmSafe,
      cancelSOSFlow,
      stopRecording,
      startLocationTracking,
      requestLocationPermissions,
    }}>
      {children}
    </SafetyContext.Provider>
  );
};

export const useSafety = () => {
  const ctx = useContext(SafetyContext);
  if (!ctx) throw new Error('useSafety must be used within a SafetyProvider');
  return ctx;
};
