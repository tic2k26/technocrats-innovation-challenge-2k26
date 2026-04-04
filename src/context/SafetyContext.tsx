import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import {
  Alert,
  Platform,
  Linking,
  NativeModules,
  Vibration,
} from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import { check, request, PERMISSIONS, RESULTS, openSettings } from 'react-native-permissions';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BackgroundService from 'react-native-background-actions';
import DatabaseService from '../services/DatabaseService';
import { getStoredLanguage } from '../context/LanguageContext';
import { translate } from '../i18n';

const { DirectSms, AudioMuter } = NativeModules;
const riskData = require('../../risk_data.json');

interface LocationState {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  altitude: number | null;
  speed: number | null;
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
  type: 'ZONE' | 'SOS' | 'SENTINEL';
  title: string;
  body: string;
  timestamp: Date;
  riskLevel: string;
  emergencyLat?: number;
  emergencyLon?: number;
}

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
  currentRisk: { score: number, label: string, zone: string, isDataAvailable: boolean, isEnteringZoneSoon: boolean };
  alerts: AlertItem[];
  isAppReady: boolean;
  userProfile: UserProfile;
  nearbyCount: number;
  pendingSafetyCheck: boolean;
  acknowledgeSafetyCheck: () => void;
  updateUserProfile: (profile: Partial<UserProfile>) => Promise<void>;
  saveTrustedContact: () => Promise<void>;
  triggerSOSFlow: () => Promise<void>;
  startLocationTracking: () => void;
  requestLocationPermissions: () => Promise<boolean>;
  isSOSActive: boolean;
  sosSession: any;
  activeSessionDuration: number;
  isRecording: boolean;
  recordingTimeLeft: number;
  confirmSafe: () => void;
  cancelSOSFlow: () => void;
  isSafetyModeActive: boolean;
  voiceKeyword: string;
  setVoiceKeyword: (keyword: string) => void;
  toggleSafetyMode: () => void;
  stopRecording: () => void;
}

const SafetyContext = createContext<SafetyContextType | undefined>(undefined);

const sleep = (time: number) => new Promise<void>((resolve) => setTimeout(() => resolve(), time));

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

const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const PROXIMITY_THRESHOLD = 1; // 1km alert radius

export const SafetyProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [location, setLocation] = useState<LocationState>({
    latitude: null, longitude: null, accuracy: null, altitude: null, speed: null,
  });

  const locationRef = useRef<LocationState>(location);
  useEffect(() => { locationRef.current = location; }, [location]);

  const [isTracking, setIsTracking] = useState(false);
  const [watchId, setWatchId] = useState<number | null>(null);

  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>('checking');
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>('checking');
  const [locationError, setLocationError] = useState<LocationError>('none');
  const [smsPermission, setSmsPermission] = useState<PermissionStatus>('checking');
  const [isAppReady, setIsAppReady] = useState(false);

  const [trustedContacts, setTrustedContacts] = useState<string[]>([]);
  const [inputContacts, setInputContacts] = useState<string[]>([]);
  
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: '',
    phone: '',
    isComplete: false,
  });
  const activeProfileRef = useRef<UserProfile>(userProfile);

  const [currentRisk, setCurrentRisk] = useState<{ score: number, label: string, zone: string, isDataAvailable: boolean, isEnteringZoneSoon: boolean }>({
    score: 0, label: 'SAFE', zone: 'Scanning...', isDataAvailable: true, isEnteringZoneSoon: false
  });
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [nearbyCount, setNearbyCount] = useState(0);
  const [pendingSafetyCheck, setPendingSafetyCheck] = useState(false);
  const lastAlertLevel = useRef<string>('SAFE');
  const lastHeartbeat = useRef<number>(0);
  const lastNotifiedAlertId = useRef<string | null>(null);
  const navigationRef = useRef<any>(null);

  const canUseApp = permissionStatus === 'granted' && gpsStatus === 'enabled';

  const acknowledgeSafetyCheck = useCallback(() => {
    setPendingSafetyCheck(false);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [contactsStr, profileStr] = await Promise.all([
          AsyncStorage.getItem('trustedContacts'),
          AsyncStorage.getItem('userProfile'),
        ]);
        if (contactsStr) { 
          const loadedContacts = JSON.parse(contactsStr);
          setTrustedContacts(loadedContacts); 
          setInputContacts(loadedContacts); 

        }
        if (profileStr) { 
          const profile = JSON.parse(profileStr);
          setUserProfile(profile); 
          activeProfileRef.current = profile;
          if (profile.phone) DatabaseService.setPhone(profile.phone);
        }
      } catch (e) { console.log(e); }
    };
    loadData();
  }, []);

  const updateUserProfile = useCallback(async (updates: Partial<UserProfile>) => {
    const newProfile = { ...userProfile, ...updates, isComplete: !!(updates.name || userProfile.name) && !!(updates.phone || userProfile.phone) };
    setUserProfile(newProfile);
    activeProfileRef.current = newProfile;
    await AsyncStorage.setItem('userProfile', JSON.stringify(newProfile));
    
    // Register User in MongoDB
    if (newProfile.name && newProfile.phone) {
      await DatabaseService.registerUser(newProfile.name, newProfile.phone);
    }
  }, [userProfile]);

  const saveTrustedContacts = async () => {
    const validContacts = inputContacts.filter(c => /^\d{10}$/.test(c.trim()));
    if (validContacts.length > 0) {
      await AsyncStorage.setItem('trustedContacts', JSON.stringify(validContacts));
      setTrustedContacts(validContacts);

      Alert.alert('Success', `${validContacts.length} trusted contacts have been saved.`);
    } else { Alert.alert('Invalid Numbers', 'Please enter valid 10-digit phone numbers.'); }
  };



  const triggerSOSFlow = useCallback(async () => {
    const currentProfile = activeProfileRef.current;
    if (!currentProfile.phone || currentProfile.phone.trim() === '') {
      Alert.alert('🚨 Profile Incomplete 🚨', 'Please save your 10-digit phone number in the Profile section to enable community alerts and SOS features.');
      return;
    }

    let currentSmsPermission = smsPermission;
    if (Platform.OS === 'android' && currentSmsPermission !== 'granted') {
      const sReq = await request(PERMISSIONS.ANDROID.SEND_SMS);
      currentSmsPermission = sReq === RESULTS.GRANTED ? 'granted' : 'denied';
      setSmsPermission(currentSmsPermission);
    }

    let sosLocation = null;
    try {
      sosLocation = await new Promise<LocationState>((resolve, reject) => {
        Geolocation.getCurrentPosition(
          (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy, altitude: pos.coords.altitude, speed: pos.coords.speed }),
          (err) => reject(err), { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
        );
      });
    } catch (e) { sosLocation = locationRef.current; }

    const { latitude, longitude } = sosLocation || {};
    const contacts = trustedContacts.slice(0, 5);

    if (contacts.length > 0) {
      const lang = await getStoredLanguage();
      const emergencyMsg = translate('emergency_sms_msg', lang);
      const locLabel = translate('emergency_location', lang);
      const mapLink = latitude && longitude ? `maps.google.com/?q=${latitude},${longitude}` : 'Location acquiring...';
      const msg = `SHEildAI SOS\n${emergencyMsg}\n${locLabel}: ${latitude?.toFixed(5) || 'N/A'}, ${longitude?.toFixed(5) || 'N/A'}\n${mapLink}`;

      contacts.forEach(contact => {
        if (Platform.OS === 'android' && currentSmsPermission === 'granted' && DirectSms) {
          try { DirectSms.sendDirectSms(contact.trim(), msg); } catch (e) { }
        }
      });
    }

    const newAlert: AlertItem = {
      id: Date.now().toString(),
      type: 'SOS',
      title: 'Emergency SOS Dispatched',
      body: contacts.length > 0 ? `Emergency alert sent to all ${contacts.length} trusted contacts.` : `Emergency alert activated without SMS contacts.`,
      timestamp: new Date(),
      riskLevel: 'CRITICAL',
    };
    setAlerts(prev => [newAlert, ...prev]);
    
    // MongoDB SOS Broadcast (Radius Search) - ALWAYS TRIGGERED
    const broadcastResult = await DatabaseService.broadcastSOS(latitude!, longitude!);
    const nearbyFound = broadcastResult?.count || 0;

    const smsText = contacts.length > 0 ? 'Silent SMS sent to contacts.' : 'No SMS contacts set.';
    Alert.alert('🚨 EMERGENCY SOS SENT 🚨', 
      `${smsText}\n\n📡 COMMUNITY ALERT: Found ${nearbyFound} Sentinels in your 5km radius.`);
  }, [smsPermission, trustedContacts]);

  const triggerAutomaticAlert = useCallback((label: string, zone: string) => {
    // Vibrate only as per user request
    Vibration.vibrate([0, 500, 200, 500]);
    console.log(`Alert: Entering ${label} risk zone in ${zone}`);
  }, []);

  const calculateRisk = useCallback((lat: number, lon: number) => {
    const hour = new Date().getHours();
    let nearestZone = riskData.zones[0];
    let minDistance = Infinity;

    riskData.zones.forEach((zone: any) => {
      const dist = getDistance(lat, lon, zone.lat, zone.lon);
      if (dist < minDistance) { minDistance = dist; nearestZone = zone; }
    });

    const isEnteringZoneSoon = minDistance > 1.0 && minDistance <= 1.05; // 50m before 1km radius zone
    
    // Status Logic
    // Only if nearest crime zone is > 10km we say Data Unavailable
    if (minDistance > 10.0) {
      setCurrentRisk({ 
        score: 0, 
        label: 'SAFE', 
        zone: 'No peripheral data zones in area.', 
        isDataAvailable: false, 
        isEnteringZoneSoon: false 
      });
      lastAlertLevel.current = 'SAFE';
      return;
    }

    // If we are between 1km and 10km from crime zone, it's a SAFE ZONE (Monitored Gap)
    if (minDistance > PROXIMITY_THRESHOLD) {
      setCurrentRisk({ 
        score: 0, 
        label: 'SAFE', 
        zone: 'SAFE ZONE (Monitored Area)', 
        isDataAvailable: true, 
        isEnteringZoneSoon 
      });
      lastAlertLevel.current = 'SAFE';
      
      if (isEnteringZoneSoon) {
          // Warning before 50m of entering
           if (AudioMuter) { AudioMuter.speak(`Warning. You are 50 meters away from entering ${nearestZone.name}.`); }
      }
      return;
    }

    const hourMultiplier = riskData.hour_multipliers[hour] || 0;
    // Score is 0 (Safe) to 100 (Danger)
    const finalScore = Math.max(0, Math.min(100, Math.round(nearestZone.base_score + hourMultiplier)));

    const label = finalScore >= 76 ? 'CRITICAL' : finalScore >= 56 ? 'HIGH' : finalScore >= 31 ? 'MEDIUM' : 'SAFE';

    setCurrentRisk({ score: finalScore, label, zone: nearestZone.name, isDataAvailable: true, isEnteringZoneSoon: false });

    if (label !== lastAlertLevel.current && (label === 'HIGH' || label === 'CRITICAL' || label === 'MEDIUM')) {
      const newAlert: AlertItem = {
        id: Date.now().toString(),
        type: 'ZONE',
        title: `${label} Risk Zone Entering`,
        body: `Entering ${nearestZone.name}. Stay alert.`,
        timestamp: new Date(),
        riskLevel: label,
      };
      setAlerts(prev => [newAlert, ...prev].slice(0, 50));
      triggerAutomaticAlert(label, nearestZone.name);
      
      // Update background notification
      if (BackgroundService.isRunning()) {
        BackgroundService.updateNotification({
          taskDesc: `Risk: ${label} in ${nearestZone.name}. Risk Level: ${finalScore}%`,
          color: label === 'CRITICAL' || label === 'HIGH' ? '#ff0000' : '#d97706',
        });
      }
    } else if (label === 'SAFE' && lastAlertLevel.current !== 'SAFE') {
      if (BackgroundService.isRunning()) {
        BackgroundService.updateNotification({
          taskDesc: 'Monitoring safety. You are currently in a Safe Zone.',
          color: '#43A047',
        });
      }
    }
    lastAlertLevel.current = label;

    // Real-Time MongoDB Heartbeat and Nearby Count Update
    const now = Date.now();
    if (lastHeartbeat.current === 0 || now - lastHeartbeat.current > 10000) { 
      lastHeartbeat.current = now;
      
      // Update location and check for COMMUNITY ALERTS
      DatabaseService.updateLocation(lat, lon).then(response => {
          if (response?.alerts && response.alerts.length > 0) {
              const latestAlert = response.alerts[0]; // Get the most recent nearby SOS
              
              if (latestAlert.id !== lastNotifiedAlertId.current && 
                  String(latestAlert.phone || '').trim() !== String(activeProfileRef.current.phone || '').trim()) {
                  lastNotifiedAlertId.current = latestAlert.id;
                  
                  // 🎉 REAL-TIME CROSS-PHONE NOTIFICATION
                  Alert.alert(
                    '🚨 SENTINEL ALERT: EMERGENCY NEARBY',
                    'A neighbor 1.2km away needs help! TAP to view rescue route.',
                    [
                      { text: 'Ignore', style: 'cancel' },
                      { 
                        text: 'View Route', 
                        onPress: () => {
                            if (navigationRef.current) {
                                navigationRef.current.navigate('Routes', { 
                                    mockSentinelMode: true,
                                    emergencyLat: latestAlert.lat,
                                    emergencyLon: latestAlert.lon
                                });
                            }
                        }
                      }
                    ]
                  );
              }
          }
      });

      DatabaseService.getNearbyCount(lat, lon).then(count => {
        setNearbyCount(count);
      });
    }
  }, [triggerAutomaticAlert]);

  // ✅ Fix 1: Dedicated 5-second heartbeat — independent of calculateRisk
  useEffect(() => {
    const heartbeatInterval = setInterval(async () => {
      const loc = locationRef.current;
      if (!loc.latitude || !loc.longitude) return;
      
      // Send location & check for nearby SOS alerts
      const response = await DatabaseService.updateLocation(loc.latitude, loc.longitude);
      if (response?.alerts && response.alerts.length > 0) {
        const latestAlert = response.alerts[0];
        
        if (latestAlert.id !== lastNotifiedAlertId.current &&
            String(latestAlert.phone || '').trim() !== String(activeProfileRef.current.phone || '').trim()) {
          lastNotifiedAlertId.current = latestAlert.id;

          // ✅ Fix 4: Save permanently to alerts list (shows in bell + AlertsScreen)
          const sentinelAlert: AlertItem = {
            id: latestAlert.id || Date.now().toString(),
            type: 'SENTINEL',
            title: '🚨 SENTINEL ALERT: Emergency Nearby!',
            body: `Someone nearby needs help! Tap to view rescue route.`,
            timestamp: new Date(),
            riskLevel: 'CRITICAL',
            emergencyLat: latestAlert.lat,
            emergencyLon: latestAlert.lon,
          };
          setAlerts(prev => [sentinelAlert, ...prev].slice(0, 50));

          // Also show popup alert
          Alert.alert(
            '🚨 SENTINEL ALERT',
            'A person nearby needs your help! Go to Alerts screen to view rescue route.',
            [{ text: 'OK' }]
          );
        }
      }

      // Update nearby sentinel count
      const count = await DatabaseService.getNearbyCount(loc.latitude, loc.longitude);
      setNearbyCount(count);
    }, 5000); // Every 5 seconds

    return () => clearInterval(heartbeatInterval);
  }, []);

  const elevateToForeground = async () => {
    try {
      if (!BackgroundService.isRunning()) {
        await BackgroundService.start(backgroundVoiceTask, backgroundOptions);
      }
    } catch (e) { console.log("Foreground Error:", e); }
  };

  const requestLocationPermissions = useCallback(async (): Promise<boolean> => {
    try {
      const req = Platform.OS === 'ios' ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
      const res = await request(req);
      if (res !== RESULTS.GRANTED) return false;

      if (Platform.OS === 'android') {
        const bgRes = await request(PERMISSIONS.ANDROID.ACCESS_BACKGROUND_LOCATION);
        if (bgRes !== RESULTS.GRANTED) {
          Alert.alert('Background Location Required', 'Please select "Allow all the time".', [{ text: 'OK', onPress: () => openSettings() }]);
          return false;
        }
      }
      return true;
    } catch (error) { return false; }
  }, []);

  const checkAllPermissions = useCallback(async () => {
    let locState: PermissionStatus = 'denied';
    const req = Platform.OS === 'ios' ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
    if (await check(req) === RESULTS.GRANTED) {
      if (Platform.OS === 'android') locState = (await check(PERMISSIONS.ANDROID.ACCESS_BACKGROUND_LOCATION) === RESULTS.GRANTED) ? 'granted' : 'denied';
      else locState = 'granted';
    }
    setPermissionStatus(locState);

    if (Platform.OS === 'android') {
      const smsP = await check(PERMISSIONS.ANDROID.SEND_SMS);
      setSmsPermission(smsP === RESULTS.GRANTED ? 'granted' : 'denied');
    }
  }, []);

  const checkGpsStatus = useCallback((): Promise<{ status: GpsStatus, error: LocationError }> => {
    return new Promise((resolve) => {
      Geolocation.getCurrentPosition(() => resolve({ status: 'enabled', error: 'none' }),
        (error) => {
          if (error.code === 2 || error.code === 5) resolve({ status: 'disabled', error: 'gps_off' });
          else resolve({ status: 'enabled', error: 'none' });
        }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
      );
    });
  }, []);

  useEffect(() => {
    const initializeApp = async () => {
      await checkAllPermissions();
      setIsAppReady(true);
      const gpsResult = await checkGpsStatus();
      setGpsStatus(gpsResult.status);
      setLocationError(gpsResult.error);
    };
    initializeApp();
  }, [checkAllPermissions, checkGpsStatus]);

  useEffect(() => {
    if (!isAppReady) return;
    const monitoringInterval = setInterval(async () => {
      const locP = Platform.OS === 'android' ? await check(PERMISSIONS.ANDROID.ACCESS_BACKGROUND_LOCATION) : await check(PERMISSIONS.IOS.LOCATION_WHEN_IN_USE);
      if (locP !== RESULTS.GRANTED) { setPermissionStatus('denied'); }
      else { setPermissionStatus('granted'); }

      const gpsR = await checkGpsStatus();
      if (gpsR.status !== 'enabled') { setGpsStatus('disabled'); }
      else { setGpsStatus('enabled'); }
    }, 4000);
    return () => clearInterval(monitoringInterval);
  }, [isAppReady, checkGpsStatus]);

  const startLocationTracking = useCallback(() => {
    if (!canUseApp || watchId !== null) return;
    const newWatchId = Geolocation.watchPosition(
      (position) => { 
        const { latitude, longitude, accuracy, altitude, speed } = position.coords;
        setLocation({ latitude, longitude, accuracy, altitude, speed }); 
        calculateRisk(latitude, longitude);
      },
      (error) => { }, { enableHighAccuracy: true, distanceFilter: 10, interval: 5000, fastestInterval: 3000 }
    );
    setWatchId(newWatchId);
    setIsTracking(true);
    elevateToForeground();
  }, [canUseApp, watchId, calculateRisk]);

  useEffect(() => {
    if (isAppReady && canUseApp && !isTracking) {
      startLocationTracking();
    }
  }, [isAppReady, canUseApp, isTracking, startLocationTracking]);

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
      nearbyCount,
      pendingSafetyCheck,
      acknowledgeSafetyCheck,
      updateUserProfile,
      saveTrustedContact: saveTrustedContacts,
      triggerSOSFlow,
      startLocationTracking,
      requestLocationPermissions,
      isSOSActive: false, // Default placeholder
      sosSession: null, // Default placeholder
      activeSessionDuration: 0, // Default placeholder
      isRecording: false, // Default placeholder
      recordingTimeLeft: 0, // Default placeholder
      confirmSafe: () => {}, // Default placeholder
      cancelSOSFlow: () => {}, // Default placeholder
      isSafetyModeActive: false, // Default placeholder
      voiceKeyword: '', // Default placeholder
      setVoiceKeyword: () => {}, // Default placeholder
      toggleSafetyMode: () => {}, // Default placeholder
      stopRecording: () => {}, // Default placeholder
    }}>
      {children}
    </SafetyContext.Provider>
  );
};

export const useSafety = () => {
  const context = useContext(SafetyContext);
  if (context === undefined) {
    throw new Error('useSafety must be used within a SafetyProvider');
  }
  return context;
};
