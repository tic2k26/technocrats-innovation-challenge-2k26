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
  Switch,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import NotificationBellPopup from '../components/NotificationBellPopup';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import MapView, {PROVIDER_GOOGLE, Marker, Circle} from 'react-native-maps';
import { useSafety } from '../context/SafetyContext';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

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
    isSafetyModeActive,
    voiceKeyword,
    setVoiceKeyword,
    toggleSafetyMode,
  } = useSafety();

  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  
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
  const lastCenteredPos = useRef<{lat: number, lon: number} | null>(null);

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
      const { latitude, longitude } = location;

      // 1. Initial Centering: Only happens once
      if (!locationCentered.current) {
        locationCentered.current = true;
        lastCenteredPos.current = { lat: latitude, lon: longitude };
        mapRef.current?.animateToRegion({
          latitude,
          longitude,
          latitudeDelta: 0.012,
          longitudeDelta: 0.01,
        }, 1000);
      }

      // 2. Responsive Follow Mode: re-center if moved > 5 meters
      const distFromLastCenter = lastCenteredPos.current 
        ? getDistance(latitude, longitude, lastCenteredPos.current.lat, lastCenteredPos.current.lon)
        : Infinity;

      if (distFromLastCenter > 5) {
        lastCenteredPos.current = { lat: latitude, lon: longitude };
        mapRef.current?.animateToRegion({
          latitude,
          longitude,
          latitudeDelta: 0.012,
          longitudeDelta: 0.01,
        }, 800); // Fast, smooth follow
      }

      // 3. Geocoding: Only happens if moved > 50m (performance)
      const distFromLastGeocode = lastGeocodedPos.current
        ? getDistance(latitude, longitude, lastGeocodedPos.current.lat, lastGeocodedPos.current.lon)
        : Infinity;

      if (distFromLastGeocode > 50) {
        lastGeocodedPos.current = { lat: latitude, lon: longitude };
        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`, {
          headers: {
            'User-Agent': 'SHEild AI/1.0',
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
    }
  }, [location.latitude, location.longitude]);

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
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <View style={styles.headerLeft}>
          <Icon name="shield-half-outline" size={24} color={theme.accent} />
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('shield_ai')}</Text>
        </View>
        <NotificationBellPopup iconColor={theme.textPrimary} />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        
        {/* Safety Score Dashboard */}
        <View style={styles.safetyCard}>
          {/* Premium Faux-Neomorphic wrapper simulating light from Top-Left */}
          <LinearGradient 
            colors={isDarkMode ? ['#2D2D2D', '#121212'] : ['#FFFFFF', '#E0E5EC']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={[styles.scoreCircleOuter, { elevation: 10, shadowColor: isDarkMode ? '#000000' : '#8A9DB0' }]}
          >
            {/* The Soft Colored HALO Glow - uses massive shadowColor dispersion on Android */}
            <View style={[styles.scoreCircleMiddle, { 
              backgroundColor: riskBg, 
              elevation: 20, 
              shadowColor: riskColor 
            }]}>
              {/* Inner concave face mimicking shadow depth */}
              <LinearGradient 
                colors={isDarkMode ? ['#050505', '#1F1F1F'] : ['#D0D5DB', '#FAFAFA']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={[styles.scoreCircleInner, { borderColor: riskColor, borderWidth: 1 }]}
              >
                <Text style={[styles.scoreLabel, { color: riskColor }]}>
                  {currentRisk.isDataAvailable ? t('risk_level') : t('data_status')}
                </Text>
                <View style={styles.scoreRow}>
                  <Text style={[styles.scoreNumber, { color: theme.textPrimary }]}>
                    {currentRisk.isDataAvailable ? currentRisk.score : 'N/A'}
                  </Text>
                  {currentRisk.isDataAvailable && <Text style={[styles.scorePercent, { color: theme.textPrimary }]}>%</Text>}
                </View>
              </LinearGradient>
            </View>
          </LinearGradient>

          <View style={[styles.safeZoneBadge, { backgroundColor: riskColor }]}>
            <Icon 
              name={!currentRisk.isDataAvailable ? "help-circle" : currentRisk.label === 'SAFE' ? "shield-checkmark" : "warning"} 
              size={14} 
              color="#fff" 
            />
            <Text style={styles.safeZoneText}>
              {!currentRisk.isDataAvailable 
                ? t('data_unavailable') 
                : currentRisk.label === 'SAFE' 
                  ? `${t('safe_zone_label').split(' (')[0]} (${currentRisk.score}% ${t('risk_label')})` 
                  : `${t('alert_label')}: ${currentRisk.label} ${t('risk_label')}`}
            </Text>
          </View>
          <Text style={[styles.locationText, { color: theme.textSecondary }]}>{locationName}</Text>
          
          {/* Night Multiplier Indicator */}
          {(() => {
            const hour = new Date().getHours();
            const multiplier = riskData.hour_multipliers[hour] || 0;
            if (multiplier > 0) {
              return (
                <View style={styles.nightInfo}>
                  <Icon name="moon" size={12} color="#5C6BC0" style={{ marginRight: 4 }} />
                  <Text style={styles.nightMultiplierText}>
                    {t('night_multiplier_active').replace('{{value}}', Math.round(multiplier).toString())}
                  </Text>
                </View>
              );
            }
            return null;
          })()}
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
            placeholder={t('where_heading')}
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
            <Text style={styles.safeRouteBtnText}>{t('safe_route')}</Text>
          </TouchableOpacity>
        </View>

        {/* Safety Mode Toggle */}
        <View style={[styles.safetyModeCard, { backgroundColor: theme.surface }]}>
          <View style={styles.safetyModeHeader}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
              <Icon name="mic-outline" size={22} color={isSafetyModeActive ? '#43A047' : theme.textSecondary} />
              <Text style={[styles.safetyModeTitle, { color: theme.textPrimary }]}>{t('voice_activation')}</Text>
            </View>
            <Switch 
              value={isSafetyModeActive} 
              onValueChange={toggleSafetyMode}
              trackColor={{false: '#767577', true: '#43A047'}}
            />
          </View>
          {isSafetyModeActive && (
            <View style={styles.keywordContainer}>
              <Text style={[styles.keywordLabel, { color: theme.textSecondary }]}>{t('keyword')}</Text>
              <TextInput
                style={[styles.keywordInput, { color: theme.textPrimary, borderBottomColor: theme.textSecondary }]}
                value={voiceKeyword}
                onChangeText={setVoiceKeyword}
                placeholder={t('keyword_placeholder')}
              />
            </View>
          )}
        </View>

        {/* Map Card */}
        <View style={[styles.mapCard, { height: 280, backgroundColor: theme.surface }]}>
          <MapView
            ref={mapRef}
            provider={PROVIDER_GOOGLE}
            showsUserLocation={false} // Use custom marker for persistence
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
                  radius={1000} 
                  fillColor={`${color}33`} 
                  strokeColor={color}
                  strokeWidth={2}
                />
              );
            })}

            {location.latitude && location.longitude && (
              <Marker
                coordinate={{ latitude: location.latitude, longitude: location.longitude }}
                anchor={{x: 0.5, y: 0.5}}
                flat
              >
                 <View style={styles.userMarker}>
                    <View style={styles.userMarkerInner} />
                  </View>
              </Marker>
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


        <View style={{height: 120}} />
      </ScrollView>


      {/* Safety Check Modal */}
      <Modal
        visible={pendingSafetyCheck}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={styles.modalHeader}>
              <Icon name="warning" size={32} color="#FFD700" />
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>{t('safety_check')}</Text>
            </View>
            <Text style={[styles.modalText, { color: theme.textSecondary }]}>
              {t('safety_check_msg')}
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.safeBtn]}
                onPress={() => {
                  acknowledgeSafetyCheck();
                  if (isSOSActive) confirmSafe();
                }}>
                <Text style={styles.safeBtnText}>{t('i_am_safe')}</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.sosTriggerBtn]}
                onPress={() => {
                  acknowledgeSafetyCheck();
                  triggerSOSFlow();
                }}>
                <Text style={styles.sosTriggerBtnText}>{t('send_sos')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Permission/GPS Blocking Overlay */}
      {(permissionStatus !== 'granted' || gpsStatus !== 'enabled') && (
        <View style={styles.blockingOverlay}>
          <Icon name="warning" size={80} color="#FFD700" />
          <Text style={styles.blockingTitle}>{t('action_required')}</Text>
          <Text style={styles.blockingText}>
            {permissionStatus !== 'granted' 
              ? t('location_perm_msg') 
              : t('gps_disabled_msg')}
          </Text>
          <TouchableOpacity 
            style={styles.blockingBtn}
            onPress={() => requestLocationPermissions()}>
            <Text style={styles.blockingBtnText}>{t('enable_now')}</Text>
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
    width: 154,
    height: 154,
    borderRadius: 77,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreCircleInner: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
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
  locationText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  nightInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  nightMultiplierText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#5C6BC0',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
  safetyModeCard: {
    padding: 16,
    borderRadius: 14,
    marginBottom: 14,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  safetyModeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  safetyModeTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  keywordContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  keywordLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  keywordInput: {
    fontSize: 15,
    paddingVertical: 4,
    borderBottomWidth: 1,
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
