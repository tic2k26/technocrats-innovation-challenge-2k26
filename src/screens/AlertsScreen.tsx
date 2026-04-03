import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  StatusBar,
  Alert,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import NotificationBellPopup from '../components/NotificationBellPopup';
import MapView, {Marker, PROVIDER_GOOGLE, Circle} from 'react-native-maps';
import {useNavigation} from '@react-navigation/native';
import { useSafety } from '../context/SafetyContext';
import { useTheme } from '../theme/ThemeContext';

export default function AlertsScreen() {
  const navigation = useNavigation();
  const { location, currentRisk, triggerSOSFlow, alerts, isSOSActive, confirmSafe } = useSafety();
  const { theme, isDarkMode } = useTheme();
  
  const [joined, setJoined] = useState(false);
  const [reported, setReported] = useState(false);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity 
            style={[styles.avatar, { backgroundColor: theme.surface }]}
            onPress={() => (navigation as any).navigate('Profile')}>
            <Icon name="person" size={18} color={theme.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>SHIELD AI</Text>
        </View>
        <NotificationBellPopup iconColor={theme.textPrimary} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Map */}
        <View style={styles.mapContainer}>
          <MapView
            provider={PROVIDER_GOOGLE}
            style={StyleSheet.absoluteFillObject}
            region={{
              latitude: location.latitude || 37.78825,
              longitude: location.longitude || -122.4324,
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            }}
          >
            {location.latitude && location.longitude && (
              <Circle
                center={{ latitude: location.latitude, longitude: location.longitude }}
                radius={1000}
                fillColor="rgba(25, 118, 210, 0.1)"
                strokeColor="rgba(25, 118, 210, 0.3)"
                strokeWidth={1}
              />
            )}
            
            <Marker coordinate={{latitude: 37.795, longitude: -122.44}}>
              <View style={styles.wellLitMarker}>
                <View style={styles.wellLitBadge}>
                  <Icon name="sunny" size={10} color="#F9A825" />
                  <Text style={styles.wellLitText}>WELL-LIT AREA</Text>
                </View>
              </View>
            </Marker>
          </MapView>

          <View style={styles.mapControls}>
            <TouchableOpacity style={styles.mapControlBtn}>
              <Icon name="locate" size={18} color="#333" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Shield Program Card */}
        <LinearGradient
          colors={['#0D1B6E', '#1976D2']}
          style={styles.shieldCard}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}>
          <Text style={styles.shieldTitle}>Become a Sentinel</Text>
          <Text style={styles.shieldSubtitle}>
            Help keep your community safe by reporting observations in real-time.
          </Text>
          <TouchableOpacity 
            style={[styles.joinBtn, joined && { backgroundColor: 'rgba(255,255,255,0.2)' }]}
            onPress={() => setJoined(!joined)}
          >
            <Text style={styles.joinBtnText}>{joined ? 'SENTINEL ACTIVE' : 'JOIN THE PROGRAM'}</Text>
          </TouchableOpacity>
        </LinearGradient>

        {/* Observation Reporter */}
        <View style={[styles.observationCard, { backgroundColor: theme.surface }]}>
          <View style={[styles.obsIconWrap, { backgroundColor: isDarkMode ? '#1e3a8a' : '#E3F2FD' }]}>
            <Icon name="flashlight" size={24} color={isDarkMode ? '#60a5fa' : '#1976D2'} />
          </View>
          <Text style={[styles.obsTitle, { color: theme.textPrimary }]}>Report Observation</Text>
          <Text style={[styles.obsSubtitle, { color: theme.textSecondary }]}>
            Is an area well-lit? High security presence? Share it with the community.
          </Text>
          <TouchableOpacity 
            style={[styles.reportBtn, reported && { backgroundColor: '#F5F5F5' }]}
            onPress={() => {
              setReported(true);
              Alert.alert("Report Sent", "Thank you for contributing to community safety!");
            }}
          >
            <Text style={styles.reportBtnText}>{reported ? 'REPORT SENT' : 'SUBMIT UPDATE'}</Text>
          </TouchableOpacity>
        </View>

        {/* Alert Feed */}
        <View style={styles.feedSection}>
          <Text style={[styles.feedTitle, { color: theme.textPrimary }]}>Safety Alert Feed</Text>
          {alerts.length === 0 ? (
            <View style={[styles.statusCard, { backgroundColor: theme.surface }]}>
               <View style={[styles.statusIcon, { backgroundColor: isDarkMode ? '#064e3b' : '#E8F5E9' }]}>
                  <Icon name="shield-checkmark" size={20} color={isDarkMode ? '#34d399' : '#2E7D32'} />
               </View>
               <View style={styles.statusInfo}>
                  <Text style={[styles.statusTextTitle, { color: theme.textPrimary }]}>System Status: Vigilant</Text>
                  <Text style={[styles.statusTextBody, { color: theme.textSecondary }]}>No recent alerts in your area.</Text>
               </View>
            </View>
          ) : (
            alerts.map((item) => {
              const isSOS  = item.type === 'SOS';
              const isSafe = item.type === 'SAFE';
              const isZone = item.type === 'ZONE';

              const accentColor =
                isSafe ? '#2E7D32' :
                isSOS  ? '#C62828' :
                item.riskLevel === 'CRITICAL' ? '#8B0000' :
                item.riskLevel === 'HIGH'     ? '#E65100' : '#F57C00';

              const iconBg =
                isSafe ? '#E8F5E9' :
                isSOS  ? '#FFEBEE' :
                item.riskLevel === 'CRITICAL' ? '#FFEBEE' :
                item.riskLevel === 'HIGH'     ? '#FFF3E0' : '#FFF8E1';

              const iconName =
                isSafe ? 'shield-checkmark' :
                isSOS  ? 'megaphone'        : 'warning';

              return (
                <View
                  key={item.id}
                  style={[styles.statusCard, { backgroundColor: theme.surface, marginBottom: 10, borderLeftWidth: 4, borderLeftColor: accentColor }]}>
                  <View style={[styles.statusIcon, { backgroundColor: isDarkMode ? accentColor + '33' : iconBg }]}>
                    <Icon name={iconName} size={20} color={accentColor} />
                  </View>
                  <View style={styles.statusInfo}>
                    <Text style={[styles.statusTextTitle, { color: theme.textPrimary }]}>{item.title}</Text>
                    <Text style={[styles.statusTextBody, { color: theme.textSecondary }]}>{item.body}</Text>
                    <Text style={[styles.statusTimestamp, { color: theme.textSecondary }]}>
                      {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        <View style={{height: 20}} />
      </ScrollView>

      {/* Floating button: SOS when idle, I'm Safe when session active */}
      <TouchableOpacity
        style={styles.floatingSos}
        onPress={isSOSActive ? confirmSafe : triggerSOSFlow}>
        <LinearGradient
          colors={isSOSActive ? ['#1B5E20', '#43A047'] : ['#CC0000', '#FF0000']}
          style={styles.floatingSosGrad}>
          <Icon name={isSOSActive ? 'shield-checkmark' : 'navigate'} size={24} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>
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
  scrollContent: {paddingBottom: 20},
  mapContainer: {height: 220, position: 'relative', overflow: 'hidden'},
  wellLitMarker: { alignItems: 'center' },
  wellLitBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1B5E20',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  wellLitText: {color: '#fff', fontSize: 9, fontWeight: '700'},
  mapControls: {position: 'absolute', right: 12, bottom: 12},
  mapControlBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  shieldCard: {
    margin: 16,
    borderRadius: 16,
    padding: 20,
  },
  shieldTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
  },
  shieldSubtitle: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 16,
  },
  joinBtn: {
    borderWidth: 1.5,
    borderColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    alignSelf: 'flex-start',
  },
  joinBtnText: {color: '#fff', fontWeight: '700', fontSize: 13},
  observationCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    elevation: 4,
  },
  obsIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  obsTitle: {fontSize: 18, fontWeight: '800', color: '#0D1B6E', marginBottom: 8},
  obsSubtitle: {
    fontSize: 13,
    color: '#757575',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  reportBtn: {
    borderWidth: 1.5,
    borderColor: '#1976D2',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
  },
  reportBtnText: {color: '#1976D2', fontWeight: '700', fontSize: 13},
  feedSection: {paddingHorizontal: 16, marginTop: 10},
  feedTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0D1B6E',
    marginBottom: 12,
  },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    elevation: 2,
  },
  statusIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusInfo: { flex: 1 },
  statusTextTitle: { fontSize: 14, fontWeight: '700', color: '#1A1A2E' },
  statusTextBody: { fontSize: 12, color: '#757575', marginTop: 2 },
  statusTimestamp: { fontSize: 10, color: '#9E9E9E', marginTop: 4, fontWeight: '600' },
  floatingSos: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    elevation: 8,
  },
  floatingSosGrad: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
