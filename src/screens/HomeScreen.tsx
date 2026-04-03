import React, {useEffect, useRef, useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Pressable,
  SafeAreaView,
  Platform,
  Alert,
  StatusBar,
  Modal,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import NotificationBellPopup from '../components/NotificationBellPopup';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import MapView, {PROVIDER_GOOGLE, Marker, Circle} from 'react-native-maps';
import { useSafety } from '../context/SafetyContext';
import { useTheme } from '../theme/ThemeContext';

export default function HomeScreen() {
  const navigation = useNavigation();
  const { 
    location, 
    currentRisk, 
    triggerSOSFlow, 
    isAppReady,
    permissionStatus,
    gpsStatus,
    requestLocationPermissions,
    pendingSafetyCheck,
    acknowledgeSafetyCheck,
    isSOSActive,
    sosSession,
    isRecording,
    recordingTimeLeft,
    confirmSafe,
    cancelSOSFlow,
  } = useSafety();

  const { theme, isDarkMode } = useTheme();
  
  const riskData = require('../../risk_data.json');

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const mapRef = useRef<MapView>(null);
  const locationCentered = useRef(false);
  const [destination, setDestination] = useState('');
  const [locationName, setLocationName] = useState('Scanning safe corridors...');
  const lastGeocodedPos = useRef<{lat: number, lon: number} | null>(null);

  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3; // meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  useFocusEffect(
    useCallback(() => {
      setDestination('');
    }, [])
  );

  useEffect(() => {
    if (location.latitude && location.longitude) {
      // Performance Optimization: Only geocode if moved > 50m
      const shouldGeocode = !lastGeocodedPos.current || 
        getDistance(location.latitude, location.longitude, lastGeocodedPos.current.lat, lastGeocodedPos.current.lon) > 50;

      if (shouldGeocode) {
        lastGeocodedPos.current = { lat: location.latitude, lon: location.longitude };
        // Reverse Geocoding
        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.latitude}&lon=${location.longitude}`, {
          headers: {
            'User-Agent': 'ShieldAI/1.0',
            'Accept-Language': 'en'
          }
        })
          .then(res => res.json())
          .then(data => {
            if (data && data.display_name) {
              const parts = data.display_name.split(',').map((p: string) => p.trim());
              const name = parts.length > 0 ? parts.slice(0, 3).join(', ') : 'Current Location';
              setLocationName(name);
            }
          })
          .catch(() => setLocationName(currentRisk.zone || 'Current Location'));
      }

      if (!locationCentered.current) {
        locationCentered.current = true;
        mapRef.current?.animateToRegion({
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.015,
          longitudeDelta: 0.0121,
        }, 1000);
      }
    }
  }, [location, currentRisk.zone]);

  const getRiskColor = (label: string = currentRisk.label) => {
    if (!currentRisk.isDataAvailable) return '#9E9E9E'; // Gray for NA
    switch (label) {
      case 'CRITICAL': return '#8B0000'; // Dark Red
      case 'HIGH': return '#FF4D4D'; // Light Red
      case 'MEDIUM': return '#FFD700'; // Yellow
      case 'SAFE': return '#43A047'; // Green
      default: return '#43A047';
    }
  };

  const getRiskBg = () => {
    if (!currentRisk.isDataAvailable) return 'rgba(158, 158, 158, 0.1)';
    switch (currentRisk.label) {
      case 'CRITICAL': return 'rgba(139, 0, 0, 0.1)';
      case 'HIGH': return 'rgba(255, 77, 77, 0.1)';
      case 'MEDIUM': return 'rgba(255, 215, 0, 0.1)';
      default: return 'rgba(76, 175, 80, 0.1)';
    }
  };

  const riskColor = getRiskColor();
  const riskBg = getRiskBg();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity 
            style={[styles.avatar, { backgroundColor: theme.surface }]}
            onPress={() => navigation.navigate('Profile' as never)}>
            <Icon name="person" size={18} color={theme.textPrimary} />
          </TouchableOpacity>
          <Icon name="shield-half-outline" size={24} color={theme.accent} />
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>SHIELD AI</Text>
        </View>
        <NotificationBellPopup iconColor={theme.textPrimary} />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        
        {/* Safety Score Dashboard */}
        <View style={styles.safetyCard}>
          <View style={[styles.scoreCircleOuter, { backgroundColor: riskBg }]}>
            <View style={[styles.scoreCircleMiddle, { backgroundColor: isDarkMode ? 'rgba(0,0,0,0.3)' : 'rgba(255, 255, 255, 0.4)' }]}>
              <View style={[styles.scoreCircleInner, { backgroundColor: theme.surface }]}>
                <Text style={[styles.scoreLabel, { color: riskColor }]}>
                  {currentRisk.isDataAvailable ? 'RISK LEVEL' : 'DATA STATUS'}
                </Text>
                <View style={styles.scoreRow}>
                  <Text style={[styles.scoreNumber, { color: theme.textPrimary }]}>
                    {currentRisk.isDataAvailable ? currentRisk.score : 'N/A'}
                  </Text>
                  {currentRisk.isDataAvailable && <Text style={[styles.scorePercent, { color: theme.textPrimary }]}>%</Text>}
                </View>
              </View>
            </View>
          </View>

          <View style={[styles.safeZoneBadge, { backgroundColor: riskColor }]}>
            <Icon 
              name={!currentRisk.isDataAvailable ? "help-circle" : currentRisk.label === 'SAFE' ? "shield-checkmark" : "warning"} 
              size={14} 
              color="#fff" 
            />
            <Text style={styles.safeZoneText}>
              {!currentRisk.isDataAvailable 
                ? 'DATA UNAVAILABLE - COMING SOON' 
                : currentRisk.label === 'SAFE' 
                  ? 'YOU ARE IN A SAFE ZONE (0% RISK)' 
                  : `ALERT: ${currentRisk.label} RISK`}
            </Text>
          </View>
          <Text style={styles.locationText}>{locationName}</Text>
        </View>

        {/* Search Bar */}
        <View style={[styles.searchCard, { backgroundColor: theme.surface }]}>
          <Icon
            name="navigate-outline"
            size={18}
            color={theme.textSecondary}
            style={{marginRight: 8}}
          />
          <TextInput
            placeholder="Where are you heading?"
            placeholderTextColor={theme.textSecondary}
            style={[styles.searchInput, { color: theme.textPrimary }]}
            value={destination}
            onChangeText={setDestination}
          />
          <TouchableOpacity 
            style={[styles.safeRouteBtn, { backgroundColor: theme.accent }]}
            onPress={() => {
              (navigation as any).navigate('Routes', { destination, currentLocationName: locationName });
            }}
          >
            <Text style={styles.safeRouteBtnText}>Safe Route</Text>
          </TouchableOpacity>
        </View>

        {/* Map Card */}
        <View style={[styles.mapCard, { height: 280, backgroundColor: theme.surface }]}>
          <MapView
            ref={mapRef}
            provider={PROVIDER_GOOGLE}
            showsUserLocation={true}
            showsMyLocationButton={false}
            style={StyleSheet.absoluteFillObject}
            userInterfaceStyle={isDarkMode ? 'dark' : 'light'}
            initialRegion={{
              latitude: location.latitude || 40.7829,
              longitude: location.longitude || -73.9654,
              latitudeDelta: 0.015,
              longitudeDelta: 0.0121,
            }}
          >
            {riskData.zones.map((zone: any, index: number) => {
              let color = '#43A047';
              if (zone.base_score >= 76) color = '#8B0000';
              else if (zone.base_score >= 56) color = '#FF4D4D';
              else if (zone.base_score >= 31) color = '#FFD700';
              
              return (
                <Circle
                  key={`zone-${index}`}
                  center={{ latitude: zone.lat, longitude: zone.lon }}
                  radius={1000} // Reduced to 1km
                  fillColor={`${color}33`} // 20% opacity
                  strokeColor={color}
                  strokeWidth={2}
                />
              );
            })}

            {location.latitude && location.longitude && (
              <>
                <Marker
                  coordinate={{ latitude: location.latitude, longitude: location.longitude }}
                  title="Your Location"
                >
                  <View style={styles.userMarker}>
                    <View style={styles.userMarkerInner} />
                  </View>
                </Marker>
              </>
            )}
          </MapView>

          {/* Current Location Button Overlay */}
          <TouchableOpacity
            onPress={() => {
               if (location.latitude && location.longitude) {
                 mapRef.current?.animateToRegion({
                   latitude: location.latitude,
                   longitude: location.longitude,
                   latitudeDelta: 0.015,
                   longitudeDelta: 0.0121,
                 }, 1000);
               }
            }}
            style={[styles.locateBtn, { backgroundColor: theme.surface }]}
          >
            <Icon name="locate" size={24} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>


        <View style={{height: 100}} />
      </ScrollView>

      {/* Floating SOS / I'm Safe Button — fixed to bottom of screen */}
      <View style={styles.floatingSosContainer}>
        <Pressable
          style={({ pressed }) => [
            styles.sosBtn,
            pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }
          ]}
          onPress={isSOSActive ? confirmSafe : triggerSOSFlow}
        >
          <LinearGradient
            colors={isSOSActive ? ['#1B5E20', '#2E7D32', '#43A047'] : ['#CC0000', '#FF0000', '#FF4D4D']}
            style={styles.sosGradient}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}>
            <Icon
              name={isSOSActive ? 'checkmark-circle' : 'navigate'}
              size={22}
              color="#fff"
              style={{marginRight: 10}}
            />
            <Text style={styles.sosBtnText}>
              {isSOSActive ? 'I AM SAFE' : 'TRIGGER SOS'}
            </Text>
          </LinearGradient>
        </Pressable>
        <Text style={styles.sosHint}>
          {isRecording
            ? `🔴 RECORDING — AUTO-STOP IN ${formatTime(recordingTimeLeft)}`
            : isSOSActive
              ? `🔴 SESSION ACTIVE${sosSession ? ' · ' + sosSession.sessionId.slice(-8).toUpperCase() : ''} — Tap I AM SAFE to close`
              : 'TAP TO SEND EMERGENCY ALERTS'}
        </Text>
      </View>


      {/* Safety Check Modal */}
      <Modal
        visible={pendingSafetyCheck}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Icon name="warning" size={32} color="#FFD700" />
              <Text style={styles.modalTitle}>Safety Check</Text>
            </View>
            <Text style={styles.modalText}>
              You have entered a risk zone. Are you facing any kind of incident or accident?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.safeBtn]}
                onPress={() => {
                  acknowledgeSafetyCheck();
                  if (isSOSActive) confirmSafe();
                }}>
                <Text style={styles.safeBtnText}>I AM SAFE</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.sosTriggerBtn]}
                onPress={() => {
                  acknowledgeSafetyCheck();
                  triggerSOSFlow();
                }}>
                <Text style={styles.sosTriggerBtnText}>SEND SOS</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Permission/GPS Blocking Overlay */}
      {(permissionStatus !== 'granted' || gpsStatus !== 'enabled') && (
        <View style={styles.blockingOverlay}>
          <Icon name="warning" size={80} color="#FFD700" />
          <Text style={styles.blockingTitle}>Action Required</Text>
          <Text style={styles.blockingText}>
            {permissionStatus !== 'granted' 
              ? 'SHEildAI requires "Always On" location permission to protect you.' 
              : 'GPS is disabled. Please turn on location services to continue.'}
          </Text>
          <TouchableOpacity 
            style={styles.blockingBtn}
            onPress={() => requestLocationPermissions()}>
            <Text style={styles.blockingBtnText}>Enable Now</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, 
    backgroundColor: '#F5F6FA', 
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#F5F6FA',
  },
  headerLeft: {flexDirection: 'row', alignItems: 'center', gap: 10},
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E3E6F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0D1B6E',
    letterSpacing: 1,
  },
  scrollContent: {paddingHorizontal: 16, paddingTop: 8},
  safetyCard: {alignItems: 'center', paddingVertical: 24},
  scoreCircleOuter: {
    width: 170,
    height: 170,
    borderRadius: 85,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreCircleMiddle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreCircleInner: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  scoreLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  scoreRow: {flexDirection: 'row', alignItems: 'flex-end'},
  scoreNumber: {
    fontSize: 40,
    fontWeight: '800',
    color: '#0D1B6E',
    lineHeight: 45,
  },
  scorePercent: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D1B6E',
    marginBottom: 6,
  },
  safeZoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 25,
    marginTop: 16,
    gap: 6,
  },
  safeZoneText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  locationText: {marginTop: 8, color: '#757575', fontSize: 13, fontWeight: '500'},
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
  },
  searchInput: {flex: 1, fontSize: 14, color: '#333', paddingVertical: 8},
  safeRouteBtn: {
    backgroundColor: '#0D1B6E',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  safeRouteBtnText: {color: '#fff', fontWeight: '700', fontSize: 13},
  mapCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 14,
    elevation: 6,
    backgroundColor: '#fff',
  },
  voiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  voiceCardActive: {
    backgroundColor: '#0D1B6E',
  },
  voiceIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F5F6FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  voiceTextContainer: {
    flex: 1,
  },
  voiceTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },
  voiceSub: {
    fontSize: 12,
    color: '#888',
  },
  voiceStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  locateBtn: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  sosBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#FF0000',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  sosGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
  },
  sosBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
  },
  sosHint: {
    textAlign: 'center',
    color: '#9E9E9E',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginTop: 8,
  },
  floatingSosContainer: {
    position: 'absolute',
    bottom: 25,
    left: 20,
    right: 20,
    zIndex: 100,
  },
  userMarker: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(25, 118, 210, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#fff',
  },
  userMarkerInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#1976D2',
  },
  blockingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13, 27, 110, 0.95)',
    zIndex: 1000,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  blockingTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 20,
    marginBottom: 10,
  },
  blockingText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30,
  },
  blockingBtn: {
    backgroundColor: '#fff',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 30,
  },
  blockingBtnText: {
    color: '#0D1B6E',
    fontSize: 16,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0D1B6E',
  },
  modalText: {
    fontSize: 16,
    color: '#444',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeBtn: {
    backgroundColor: '#E8F5E9',
    borderWidth: 1.5,
    borderColor: '#43A047',
  },
  safeBtnText: {
    color: '#43A047',
    fontWeight: '800',
    fontSize: 14,
  },
  sosTriggerBtn: {
    backgroundColor: '#D32F2F',
  },
  sosTriggerBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 14,
  },
});
