import React, {useState, useEffect, useRef, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  Platform,
  Alert,
  StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import NotificationBellPopup from '../components/NotificationBellPopup';
import MapView, {PROVIDER_GOOGLE, Marker, Polyline} from 'react-native-maps';
import {useRoute, useNavigation} from '@react-navigation/native';
import { useSafety } from '../context/SafetyContext';

export default function RoutesScreen() {
  const [selectedRoute, setSelectedRoute] = useState(0);
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { location } = useSafety();
  const riskData = require('../../risk_data.json');

  const [destination, setDestination] = useState('');
  const [currentLoc, setCurrentLoc] = useState('Current Location');
  const [routes, setRoutes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const mapRef = useRef<MapView>(null);
  const lastPosition = useRef<any>(null);
  const [newRoutesFound, setNewRoutesFound] = useState(false);
  const [destCoords, setDestCoords] = useState<{latitude: number, longitude: number} | null>(null);
  const { currentRisk } = useSafety();

  const GOOGLE_MAPS_API_KEY = 'AIzaSyBY0L4wYgMpcOUytmCYXb6ylxpLzIUZlOg';
  const BACKUP_API_KEY = 'AIzaSyCbdZJAVaflkhn612gNQpVKtIN6RvcW5LU';

  const decodePolyline = (t: string) => {
    let points = [];
    for (let step = 0, lat = 0, lng = 0; step < t.length; ) {
      let b, shift = 0, result = 0;
      do { b = t.charCodeAt(step++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      lat += (result & 1 ? ~(result >> 1) : result >> 1);
      shift = 0; result = 0;
      do { b = t.charCodeAt(step++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      lng += (result & 1 ? ~(result >> 1) : result >> 1);
      points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
    }
    return points;
  };

  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const fetchRoutes = async (destText: string, isAutoReroute = false) => {
    if (!destText || !location.latitude) return;
    setLoading(true);
    
    // Attempt OSRM (Free) first as per user request
    const success = await fetchOSRM(destText, isAutoReroute);
    
    if (!success) {
      console.log('OSRM failed or no results, falling back to Google...');
      await fetchGoogle(destText, isAutoReroute);
    }
    
    setLoading(false);
  };

  const fetchOSRM = async (destText: string, isAutoReroute: boolean) => {
    try {
      // 1. Geocode destination text to coordinates using OpenStreetMap Nominatim (Free)
      const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(destText)}&format=json&limit=1`;
      const geoRes = await fetch(geoUrl, { headers: { 'User-Agent': 'SHEildAI/1.0' } });
      const geoData = await geoRes.json();
      
      if (!geoData || geoData.length === 0) return false;
      
      const destLat = parseFloat(geoData[0].lat);
      const destLon = parseFloat(geoData[0].lon);
      setDestCoords({ latitude: destLat, longitude: destLon });

      // 2. Fetch Routes from OSRM
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${location.longitude},${location.latitude};${destLon},${destLat}?overview=full&geometries=polyline&alternatives=true`;
      const osrmRes = await fetch(osrmUrl);
      const osrmData = await osrmRes.json();

      if (osrmData.code !== 'Ok') return false;

      const evaluatedRoutes = osrmData.routes.map((route: any, index: number) => {
        const points = decodePolyline(route.geometry);
        
        let totalRisk = 0;
        let sampleStep = Math.max(1, Math.floor(points.length / 40)); 
        let sampledPoints = points.filter((_: any, i: number) => i % sampleStep === 0);

        sampledPoints.forEach((pt: any) => {
          let pointMaxRisk = 0;
          riskData.zones.forEach((zone: any) => {
            const dist = getDistance(pt.latitude, pt.longitude, zone.lat, zone.lon);
            if (dist < 1.0) { // 1km radius influence
              const riskImpact = zone.base_score * (1 - dist / 1.0);
              if (riskImpact > pointMaxRisk) pointMaxRisk = riskImpact;
            }
          });
          totalRisk += pointMaxRisk;
        });

        const avgPointRisk = sampledPoints.length > 0 ? totalRisk / sampledPoints.length : 0;
        const riskLevel = Math.max(0, Math.min(100, Math.round(avgPointRisk)));
        
        let label = 'SAFE';
        if (riskLevel >= 76) label = 'CRITICAL';
        else if (riskLevel >= 56) label = 'HIGH';
        else if (riskLevel >= 31) label = 'MEDIUM';

        // OSRM provides duration in seconds, distance in meters
        const durationMins = Math.round(route.duration / 60);
        const distanceKm = (route.distance / 1000).toFixed(1);

        return {
          points,
          riskLevel,
          safetyLabel: label,
          duration: `${durationMins} mins`,
          distance: `${distanceKm} km`,
          type: index === 0 ? 'Optimal' : index === 1 ? 'Alternative' : 'Safe Corridor'
        };
      });

      evaluatedRoutes.sort((a: any, b: any) => a.riskLevel - b.riskLevel);
      setRoutes(evaluatedRoutes.slice(0, 5));

      if (isAutoReroute) setNewRoutesFound(true);
      else setSelectedRoute(0);
      
      return true;
    } catch (e) {
      console.log('OSRM Error:', e);
      return false;
    }
  };

  const fetchGoogle = async (destText: string, isAutoReroute: boolean) => {
    try {
      const origin = `${location.latitude},${location.longitude}`;
      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin}&destination=${encodeURIComponent(destText)}&alternatives=true&key=${GOOGLE_MAPS_API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.status === 'OK') {
        const evaluatedRoutes = data.routes.map((route: any, index: number) => {
          const points = decodePolyline(route.overview_polyline.points);
          
          let totalRisk = 0;
          let sampleStep = Math.max(1, Math.floor(points.length / 40)); 
          let sampledPoints = points.filter((_: any, i: number) => i % sampleStep === 0);

          sampledPoints.forEach((pt: any) => {
            let pointMaxRisk = 0;
            riskData.zones.forEach((zone: any) => {
              const dist = getDistance(pt.latitude, pt.longitude, zone.lat, zone.lon);
              if (dist < 1.0) { 
                const riskImpact = zone.base_score * (1 - dist / 1.0);
                if (riskImpact > pointMaxRisk) pointMaxRisk = riskImpact;
              }
            });
            totalRisk += pointMaxRisk;
          });

          const avgPointRisk = sampledPoints.length > 0 ? totalRisk / sampledPoints.length : 0;
          const riskLevel = Math.max(0, Math.min(100, Math.round(avgPointRisk)));
          
          let label = 'SAFE';
          if (riskLevel >= 76) label = 'CRITICAL';
          else if (riskLevel >= 56) label = 'HIGH';
          else if (riskLevel >= 31) label = 'MEDIUM';

          return {
            ...route,
            points,
            riskLevel,
            safetyLabel: label,
            duration: route.legs[0].duration.text,
            distance: route.legs[0].distance.text,
            type: index === 0 ? 'Optimal' : index === 1 ? 'Alternative' : 'Safe Corridor'
          };
        });

        evaluatedRoutes.sort((a: any, b: any) => a.riskLevel - b.riskLevel);
        setRoutes(evaluatedRoutes.slice(0, 5));
        
        if (data.routes[0]?.legs[0]?.end_location) {
          const endLoc = data.routes[0].legs[0].end_location;
          setDestCoords({ latitude: endLoc.lat, longitude: endLoc.lng });
        }

        if (isAutoReroute) setNewRoutesFound(true);
        else setSelectedRoute(0);
      } else {
        const errorMsg = data.error_message || data.status;
        if (!isAutoReroute) Alert.alert('Routing Unavailable', `Google & OSRM failed. Reason: ${errorMsg}`);
      }
    } catch (error) {
      console.log('Google fallback error:', error);
    }
  };
  
  // Navigation Auto-follow logic
  useEffect(() => {
    if (isNavigating && location.latitude && location.longitude && mapRef.current) {
      let heading = 0;
      if (lastPosition.current) {
        // Calculate bearing between last and current pos for camera rotation
        const lat1 = lastPosition.current.latitude * Math.PI / 180;
        const lon1 = lastPosition.current.longitude * Math.PI / 180;
        const lat2 = location.latitude * Math.PI / 180;
        const lon2 = location.longitude * Math.PI / 180;
        
        const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
        const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
        heading = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
      }
      
      mapRef.current.animateCamera({
        center: { latitude: location.latitude, longitude: location.longitude },
        heading: heading,
        pitch: 45,
        zoom: 18,
      }, { duration: 1000 });
      
      lastPosition.current = { latitude: location.latitude, longitude: location.longitude };
    }
  }, [isNavigating, location.latitude, location.longitude]);

  // Proactive Dynamic Re-routing Detection
  useEffect(() => {
    // Trigger re-routing if entering a zone (1km) or if 50m away from entering
    if (isNavigating && (currentRisk.label !== 'SAFE' || currentRisk.isEnteringZoneSoon) && !loading && !newRoutesFound) {
      fetchRoutes(destination, true);
    }
  }, [currentRisk.label, currentRisk.isEnteringZoneSoon, isNavigating, destination, loading, newRoutesFound]);

  // Auto-fit map to show both markers
  useEffect(() => {
    if (mapRef.current && location.latitude && location.longitude && destCoords) {
      mapRef.current.fitToCoordinates([
        { latitude: location.latitude as number, longitude: location.longitude as number },
        destCoords as any
      ], {
        edgePadding: { top: 100, right: 100, bottom: 300, left: 100 },
        animated: true,
      });
    }
  }, [destCoords, location.latitude, location.longitude]);

  useEffect(() => {
    if (route.params?.destination) {
      setDestination(route.params.destination);
      fetchRoutes(route.params.destination);
    }
    if (route.params?.currentLocationName) {
      setCurrentLoc(route.params.currentLocationName);
    }

    // HACKATHON MOCK SENTINEL MODE
    if (route.params?.mockSentinelMode) {
      const eLat = route.params.emergencyLat;
      const eLon = route.params.emergencyLon;

      // ✅ Fix 3: Use current GPS or fallback to emergency location vicinity
      const myLat = (location.latitude != null ? location.latitude : eLat - 0.01);
      const myLon = (location.longitude != null ? location.longitude : eLon - 0.01);

      setDestination('🚨 EMERGENCY: Rescue Location');
      setCurrentLoc('Your Location');
      setDestCoords({ latitude: eLat, longitude: eLon });

      const mockPoints = [
        { latitude: myLat, longitude: myLon },
        { latitude: (myLat + eLat) / 2 + 0.002, longitude: (myLon + eLon) / 2 - 0.002 },
        { latitude: (myLat + eLat) / 2 - 0.001, longitude: (myLon + eLon) / 2 + 0.001 },
        { latitude: eLat, longitude: eLon },
      ];

      setRoutes([{
        points: mockPoints,
        riskLevel: 0,
        safetyLabel: 'RESCUE PATH',
        duration: '4 mins',
        distance: '1.2 km',
        type: 'Fastest Rescue',
      }]);
      setSelectedRoute(0);
      setIsNavigating(true);
    }
  }, [route.params?.destination, route.params?.currentLocationName, route.params?.mockSentinelMode]);


  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F6FA" />
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity 
            style={styles.avatar}
            onPress={() => (navigation as any).navigate('Profile')}>
            <Icon name="person" size={18} color="#0D1B6E" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>SHEild AI</Text>
        </View>
        <NotificationBellPopup iconColor="#0D1B6E" />
      </View>

      <View style={styles.pageTitleBlock}>
        <Text style={styles.pageTitle}>Route Planner</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Route Input Card */}
        <View style={styles.routeInputCard}>
          <View style={styles.routeInputRow}>
            <Icon name="locate" size={18} color="#3949AB" />
            <TextInput 
              style={styles.routeInputText} 
              value={currentLoc} 
              onChangeText={setCurrentLoc} 
              placeholder="Current Location" 
              placeholderTextColor="#9E9E9E" 
              onSubmitEditing={() => fetchRoutes(destination)}
            />
          </View>
          <View style={styles.inputDivider} />
          <View style={styles.routeInputRow}>
            <Icon name="location" size={18} color="#1976D2" />
            <TextInput 
              style={styles.routeInputText} 
              value={destination} 
              onChangeText={setDestination} 
              placeholder="Where to?" 
              placeholderTextColor="#9E9E9E" 
              onSubmitEditing={() => fetchRoutes(destination)}
              returnKeyType="search"
            />
          </View>
          <View style={styles.blueAccent} />
        </View>

        <View style={[styles.mapBg, isNavigating && { height: '100%' }]}>
          <MapView
            ref={mapRef}
            provider={PROVIDER_GOOGLE}
            style={StyleSheet.absoluteFillObject}
            showsUserLocation={false} // Custom marker for better look
            showsMyLocationButton={!isNavigating}
            initialRegion={{
              latitude: location.latitude || 23.25,
              longitude: location.longitude || 77.41,
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            }}
          >
            {location.latitude && location.longitude && (
              <>
                <Marker 
                  coordinate={{ latitude: location.latitude, longitude: location.longitude }} 
                  anchor={{x: 0.5, y: 0.5}}
                  flat
                >
                  <View style={styles.userMarkerContainer}>
                    <View style={styles.userMarkerPulse} />
                    <View style={styles.userMarkerInner}>
                      <Icon name="navigate" size={12} color="#fff" style={{ transform: [{ rotate: '-45deg' }] }} />
                    </View>
                  </View>
                </Marker>

                {destCoords && (
                  <Marker
                    coordinate={destCoords}
                    pinColor="#E91E63" // Standard Red Pin
                    title="Destination"
                  />
                )}
                
                {routes[selectedRoute] && (
                  <Polyline 
                    coordinates={routes[selectedRoute].points} 
                    strokeWidth={6} 
                    strokeColor={
                      routes[selectedRoute].riskLevel <= 30 ? "#43A047" : 
                      routes[selectedRoute].riskLevel <= 55 ? "#FFD700" : 
                      routes[selectedRoute].riskLevel <= 75 ? "#FF4D4D" : "#8B0000"
                    } 
                  />
                )}

                {/* Risk Markers along route */}
                {routes[selectedRoute]?.points.filter((_:any, i:number) => i % 15 === 0).map((pt:any, i:number) => {
                   let pointRisk = 0;
                    riskData.zones.forEach((z:any) => {
                      const d = getDistance(pt.latitude, pt.longitude, z.lat, z.lon);
                      if (d < 1.0) pointRisk = Math.max(pointRisk, z.base_score * (1 - d/1.0));
                    });
                   if (pointRisk > 30) {
                     return (
                       <Marker 
                         key={`risk-pt-${i}`}
                         coordinate={pt}
                         flat
                       >
                         <Icon name="warning" size={16} color={pointRisk > 75 ? "#8B0000" : pointRisk > 55 ? "#FF4D4D" : "#FFD700"} />
                       </Marker>
                     );
                   }
                   return null;
                })}
              </>
            )}
          </MapView>
        </View>

        {/* Recommended Routes */}
        <View style={styles.routesSection}>
          {routes.length === 0 && !loading && (
            <View style={styles.emptyState}>
              <Icon name="search-outline" size={40} color="#ccc" />
              <Text style={styles.emptyStateText}>Enter a destination to find safe routes</Text>
            </View>
          )}

          {loading && (
            <View style={styles.emptyState}>
              <Icon name="sync-outline" size={40} color="#1976D2" />
              <Text style={styles.emptyStateText}>Analyzing safety corridors...</Text>
            </View>
          )}

          {routes.map((r, index) => (
            <TouchableOpacity
              key={`route-${index}`}
              style={[
                styles.routeCard,
                selectedRoute === index && styles.routeCardSelected,
                { borderLeftColor: r.riskLevel <= 30 ? '#43A047' : r.riskLevel <= 55 ? '#FFD700' : '#FF4D4D' }
              ]}
              onPress={() => setSelectedRoute(index)}>
              <View
                style={[styles.routeIconCircle, {backgroundColor: r.riskLevel <= 30 ? '#E8F5E9' : '#FFF3E0'}]}>
                <Icon 
                  name={r.riskLevel <= 30 ? "shield-checkmark" : "warning"} 
                  size={20} 
                  color={r.riskLevel <= 30 ? "#2E7D32" : "#FF9800"} 
                />
              </View>
              <View style={styles.routeScore}>
                <Text style={[styles.routeScoreNum, { 
                  color: r.riskLevel <= 30 ? '#43A047' : r.riskLevel <= 55 ? '#FFD700' : r.riskLevel <= 75 ? '#FF4D4D' : '#8B0000'
                }]}>{r.riskLevel}%</Text>
                <Text style={styles.routeScoreLabel}>{'DANGER\nLEVEL'}</Text>
              </View>
              <View style={styles.routeInfo}>
                <Text style={styles.routeName}>{`Path ${index + 1}`}</Text>
                <Text style={styles.routeMeta}>{r.duration} • {r.distance}</Text>
                <View style={r.riskLevel <= 30 ? styles.tagGreen : styles.tagOrange}>
                  <Text style={r.riskLevel <= 30 ? styles.tagGreenText : styles.tagOrangeText}>
                    {r.riskLevel <= 30 ? 'RECOMMENDED' : r.riskLevel <= 55 ? 'MODERATE RISK' : 'HIGH RISK ZONE'}
                  </Text>
                </View>
              </View>
              {selectedRoute === index && !isNavigating && (
                <TouchableOpacity 
                  style={styles.startNavBtn}
                  onPress={() => setIsNavigating(true)}>
                  <Icon name="play-circle" size={24} color="#fff" />
                  <Text style={styles.startNavText}>NAVIGATE</Text>
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {isNavigating && (
          <View style={styles.navOverlay}>
            <View style={styles.navHeader}>
              <View style={styles.navInfo}>
                <Text style={styles.navDestLabel}>Heading to</Text>
                <Text style={styles.navDestValue} numberOfLines={1}>{destination}</Text>
              </View>
              <TouchableOpacity 
                style={styles.exitNavBtn}
                onPress={() => {
                  setIsNavigating(false);
                  setNewRoutesFound(false);
                }}>
                <Icon name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
            
            {newRoutesFound && (
              <View style={styles.reRouteBanner}>
                <View style={styles.reRouteInfo}>
                  <Icon name="warning" size={20} color="#FFD700" />
                  <Text style={styles.reRouteText}>High Risk Detected! Safer paths available.</Text>
                </View>
                <TouchableOpacity 
                   style={styles.reRouteBtn}
                   onPress={() => {
                     setIsNavigating(false);
                     setNewRoutesFound(false);
                   }}>
                  <Text style={styles.reRouteBtnText}>VIEW PATHS</Text>
                </TouchableOpacity>
              </View>
            )}

            <LinearGradient
              colors={['#fff', '#f9f9f9']}
              style={styles.navStats}>
              <View style={styles.navStatItem}>
                <Text style={styles.navStatLabel}>TIME</Text>
                <Text style={styles.navStatValue}>{routes[selectedRoute]?.duration}</Text>
              </View>
              <View style={styles.navStatDivider} />
              <View style={styles.navStatItem}>
                <Text style={styles.navStatLabel}>DIST</Text>
                <Text style={styles.navStatValue}>{routes[selectedRoute]?.distance}</Text>
              </View>
              <View style={styles.navStatDivider} />
              <View style={styles.navStatItem}>
                <Text style={[styles.navStatLabel, { color: (routes[selectedRoute]?.riskLevel || 0) > 30 ? '#d32f2f' : '#2e7d32'}]}>RISK</Text>
                <Text style={[styles.navStatValue, { color: (routes[selectedRoute]?.riskLevel || 0) > 30 ? '#d32f2f' : '#2e7d32'}]}>{routes[selectedRoute]?.riskLevel}%</Text>
              </View>
            </LinearGradient>
          </View>
        )}

        <View style={{height: 20}} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, 
    backgroundColor: '#F5F6FA',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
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
  pageTitleBlock: {paddingHorizontal: 20, paddingBottom: 12},
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0D1B6E',
    marginTop: 2,
  },
  scrollContent: {paddingBottom: 20},
  mapBg: {height: 450, position: 'relative', overflow: 'hidden'},
  routeInputCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    marginTop: 0,
    marginBottom: 20,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    elevation: 8,
    overflow: 'hidden',
  },
  routeInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  routeInputText: {
    flex: 1, 
    fontSize: 14, 
    color: '#1A1A2E', 
    fontWeight: '500',
    padding: 8,
  },
  inputDivider: {height: 1, backgroundColor: '#F0F0F0', marginLeft: 30},
  blueAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: '#1976D2',
  },
  routesSection: {padding: 16},
  routesSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  routesSectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9E9E9E',
    letterSpacing: 1,
  },
  viewFiltersText: {fontSize: 12, fontWeight: '600', color: '#1976D2'},
  routeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    elevation: 4,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  routeCardSelected: {borderColor: '#43A047'},
  routeIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  routeInfo: {flex: 1},
  routeName: {fontSize: 16, fontWeight: '800', color: '#0D1B6E'},
  routeMeta: {fontSize: 12, color: '#9E9E9E', marginTop: 3},
  tagGreen: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  tagGreenText: {color: '#2E7D32', fontSize: 10, fontWeight: '700'},
  tagOrange: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  tagOrangeText: {color: '#FF9800', fontSize: 10, fontWeight: '700'},
  routeScore: {alignItems: 'center', justifyContent: 'center', marginLeft: 10},
  routeScoreNum: {fontSize: 22, fontWeight: '800'},
  routeScoreLabel: {
    fontSize: 9,
    color: '#9E9E9E',
    textAlign: 'center',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    backgroundColor: '#fff',
    borderRadius: 14,
  },
  emptyStateText: {
    marginTop: 12,
    color: '#9E9E9E',
    fontSize: 14,
    fontWeight: '500',
  },
  startNavBtn: {
    backgroundColor: '#0D1B6E',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 10,
  },
  startNavText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  navOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    pointerEvents: 'box-none',
  },
  navHeader: {
    backgroundColor: '#0D1B6E',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 10,
  },
  navInfo: { flex: 1 },
  navDestLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 10, fontWeight: '600', textTransform: 'uppercase' },
  navDestValue: { color: '#fff', fontSize: 18, fontWeight: '800' },
  exitNavBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navStats: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    flexDirection: 'row',
    borderRadius: 20,
    padding: 20,
    elevation: 12,
    alignItems: 'center',
  },
  navStatItem: { flex: 1, alignItems: 'center' },
  navStatLabel: { fontSize: 10, fontWeight: '700', color: '#9E9E9E', marginBottom: 4 },
  navStatValue: { fontSize: 18, fontWeight: '800', color: '#0D1B6E' },
  navStatDivider: { width: 1, height: 30, backgroundColor: '#f0f0f0' },
  userMarkerContainer: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userMarkerPulse: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(25, 118, 210, 0.3)',
    transform: [{scale: 1.2}],
  },
  userMarkerInner: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#1E88E5',
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  reRouteBanner: {
    backgroundColor: 'rgba(13, 27, 110, 0.95)',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 5,
  },
  reRouteInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  reRouteText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  reRouteBtn: {
    backgroundColor: '#FFD700',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  reRouteBtnText: {
    color: '#0D1B6E',
    fontSize: 10,
    fontWeight: '800',
  },
});
