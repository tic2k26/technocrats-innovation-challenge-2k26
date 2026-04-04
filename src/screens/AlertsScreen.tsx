import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import NotificationBellPopup from '../components/NotificationBellPopup';
import {useNavigation} from '@react-navigation/native';
import { useSafety } from '../context/SafetyContext';

export default function AlertsScreen() {
  const navigation = useNavigation();
  const { triggerSOSFlow, nearbyCount, alerts } = useSafety();

  const sentinelAlerts = alerts.filter((a: any) => a.type === 'SENTINEL');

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

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>

        <View style={styles.communityAlertCard}>
          <LinearGradient
            colors={nearbyCount > 0 ? ['#E8F5E9', '#F5F6FA'] : ['#E3F2FD', '#F5F6FA']}
            style={styles.communityGradient}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}>
            <Icon
              name="people"
              size={48}
              color={nearbyCount > 0 ? '#2E7D32' : '#1976D2'}
              style={{marginBottom: 10}}
            />
            <Text style={styles.communityTitle}>COMMUNITY ALERT</Text>
            <View style={[styles.comingSoonBadge, nearbyCount > 0 && {backgroundColor: '#2E7D32'}]}>
              <Text style={styles.comingSoonText}>
                {nearbyCount > 0 ? `✅ ${nearbyCount} SENTINEL${nearbyCount > 1 ? 'S' : ''} ACTIVE NEARBY` : '📡 SEARCHING FOR SENTINELS...'}
              </Text>
            </View>
            <Text style={styles.communityDesc}>
              {nearbyCount > 1
                ? `${nearbyCount - 1} other Sentinel${nearbyCount - 1 > 1 ? 's' : ''} active in your 5km radius.`
                : nearbyCount === 1
                ? 'You are the only active Sentinel in your area.'
                : 'Building a real-time safety network for your community.'}
            </Text>
          </LinearGradient>
        </View>

        {sentinelAlerts.length > 0 && (
          <View style={styles.sentinelSection}>
            <Text style={styles.sectionTitle}>🚨 EMERGENCY REQUESTS</Text>
            {sentinelAlerts.map((alert: any) => (
              <View key={alert.id} style={styles.sentinelCard}>
                <LinearGradient
                  colors={['#FF1744', '#C62828']}
                  style={styles.sentinelIconBg}>
                  <Icon name="warning" size={22} color="#fff" />
                </LinearGradient>
                <View style={styles.sentinelInfo}>
                  <Text style={styles.sentinelTitle}>{alert.title}</Text>
                  <Text style={styles.sentinelBody}>{alert.body}</Text>
                  <Text style={styles.sentinelTime}>
                    {new Date(alert.timestamp).toLocaleTimeString()}
                  </Text>
                </View>
                {alert.emergencyLat && alert.emergencyLon && (
                  <TouchableOpacity
                    style={styles.routeBtn}
                    onPress={() =>
                      (navigation as any).navigate('Routes', {
                        mockSentinelMode: true,
                        emergencyLat: alert.emergencyLat,
                        emergencyLon: alert.emergencyLon,
                      })
                    }>
                    <Icon name="navigate" size={14} color="#fff" />
                    <Text style={styles.routeBtnText}>ROUTE</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        <View style={{height: 80}} />
      </ScrollView>

      <TouchableOpacity style={styles.floatingSos} onPress={triggerSOSFlow}>
        <LinearGradient colors={['#CC0000', '#FF0000']} style={styles.floatingSosGrad}>
          <Icon name="navigate" size={24} color="#fff" />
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
  headerTitle: {fontSize: 18, fontWeight: '800', color: '#0D1B6E', letterSpacing: 1},
  scrollContent: {paddingBottom: 20},
  communityAlertCard: {
    margin: 16,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#fff',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  communityGradient: {padding: 30, alignItems: 'center', justifyContent: 'center'},
  communityTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0D1B6E',
    letterSpacing: 2,
    marginBottom: 8,
  },
  comingSoonBadge: {
    backgroundColor: '#1976D2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 16,
  },
  comingSoonText: {color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 0.5},
  communityDesc: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  sentinelSection: {paddingHorizontal: 16, marginTop: 4},
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#C62828',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  sentinelCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    elevation: 5,
    borderLeftWidth: 4,
    borderLeftColor: '#FF1744',
  },
  sentinelIconBg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sentinelInfo: {flex: 1},
  sentinelTitle: {fontSize: 14, fontWeight: '800', color: '#1A1A2E'},
  sentinelBody: {fontSize: 12, color: '#757575', marginTop: 2},
  sentinelTime: {fontSize: 10, color: '#9E9E9E', marginTop: 4, fontWeight: '600'},
  routeBtn: {
    backgroundColor: '#0D1B6E',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 8,
  },
  routeBtnText: {color: '#fff', fontWeight: '800', fontSize: 11},
  floatingSos: {position: 'absolute', bottom: 20, right: 20, elevation: 8},
  floatingSosGrad: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
