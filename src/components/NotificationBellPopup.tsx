import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Platform,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useSafety } from '../context/SafetyContext';
import { useTheme } from '../theme/ThemeContext';

const linkedInStyleAlerts = [
  {
    id: '1',
    author: 'System Security',
    action: 'reported a',
    highlight: 'Danger Zone',
    location: 'in Downtown 5th Ave.',
    time: '2m',
    isUnread: true,
    avatarIcon: 'shield-checkmark',
    avatarBg: '#0D1B6E',
    badgeIcon: 'warning',
    badgeColor: '#FF0000',
  },
  {
    id: '2',
    author: 'Sarah Jenkins',
    action: 'triggered an',
    highlight: 'SOS Alert',
    location: '2km from your location.',
    time: '15m',
    isUnread: true,
    avatarIcon: 'person',
    avatarBg: '#9E9E9E',
    badgeIcon: 'alert-circle',
    badgeColor: '#FF0000',
  },
  {
    id: '3',
    author: 'Community Watch',
    action: 'shared a',
    highlight: 'Weather Update',
    location: 'predicting heavy rain in 30 mins.',
    time: '1h',
    isUnread: false,
    avatarIcon: 'people',
    avatarBg: '#1976D2',
    badgeIcon: 'rainy',
    badgeColor: '#1976D2',
  },
  {
    id: '4',
    author: 'Route Planner',
    action: 'has',
    highlight: 'updated your active route',
    location: 'to ensure maximum safety.',
    time: '2h',
    isUnread: false,
    avatarIcon: 'map',
    avatarBg: '#43A047',
    badgeIcon: 'checkmark-circle',
    badgeColor: '#43A047',
  },
  {
    id: '5',
    author: 'Local Authorities',
    action: 'reported',
    highlight: 'suspicious activity',
    location: 'near Central Park entrance.',
    time: '3h',
    isUnread: false,
    avatarIcon: 'business',
    avatarBg: '#607D8B',
    badgeIcon: 'eye',
    badgeColor: '#FF9800',
  },
  {
    id: '6',
    author: 'System Security',
    action: 'confirmed your',
    highlight: 'Safe Arrival',
    location: 'at Home.',
    time: '1d',
    isUnread: false,
    avatarIcon: 'home',
    avatarBg: '#0D1B6E',
    badgeIcon: 'shield-checkmark',
    badgeColor: '#43A047',
  },
];

export default function NotificationBellPopup({ iconColor }: { iconColor?: string }) {
  const [modalVisible, setModalVisible] = useState(false);
  const { alerts } = useSafety();
  const { theme, isDarkMode } = useTheme();

  const unreadCount = alerts.length; // For simplicity, treating all as unread in this view

  const handleOpen = () => {
    setModalVisible(true);
  };

  const getTimeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={handleOpen} style={styles.bellBtn}>
        <Icon name="notifications" size={24} color={iconColor || theme.textPrimary} />
        {unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadCount}</Text>
          </View>
        )}
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setModalVisible(false)}
        >
          <View 
            style={[styles.popupContainer, { backgroundColor: theme.surface }]}
            onStartShouldSetResponder={() => true}
          >
            
            <View style={[styles.popupHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.popupTitle, { color: theme.textPrimary }]}>Notifications</Text>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color={theme.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView 
              style={styles.notificationList} 
              contentContainerStyle={{ flexGrow: 1, paddingBottom: 10 }}
              showsVerticalScrollIndicator={false}
            >
              {alerts.length === 0 ? (
                <View style={{ padding: 40, alignItems: 'center' }}>
                  <Icon name="notifications-off-outline" size={48} color="#ccc" />
                  <Text style={{ marginTop: 10, color: '#999' }}>No new notifications</Text>
                </View>
              ) : (
                alerts.map((alert, index) => (
                  <View key={alert.id}>
                    <TouchableOpacity 
                      style={styles.alertItem}
                    >
                      {/* AVATAR + BADGE */}
                      <View style={styles.avatarContainer}>
                        <View style={[styles.avatarCircle, { backgroundColor: alert.type === 'SOS' ? '#FFEBEE' : (isDarkMode ? '#1e3a8a' : '#0D1B6E') }]}>
                          <Icon name={alert.type === 'SOS' ? 'megaphone' : 'shield-checkmark'} size={24} color={alert.type === 'SOS' ? '#C62828' : '#FFF'} />
                        </View>
                        <View style={[styles.smallBadge, { backgroundColor: theme.surface, borderColor: theme.surface }]}>
                          <Icon name={alert.type === 'SOS' ? 'alert-circle' : 'warning'} size={10} color={alert.type === 'SOS' ? '#FF0000' : '#FF9800'} />
                        </View>
                      </View>

                      {/* TEXT CONTENT */}
                      <View style={styles.textContainer}>
                        <Text style={[styles.notificationText, { color: theme.textPrimary }]}>
                          <Text style={[styles.boldText, { color: theme.textPrimary }]}>{alert.type === 'SOS' ? 'SOS System' : 'Safety Engine'} </Text>
                          {alert.type === 'SOS' ? 'reported an' : 'detected a'} 
                          <Text style={[styles.boldText, { color: theme.textPrimary }]}> {alert.title} </Text>
                          {alert.body}
                        </Text>
                      </View>

                      {/* RIGHT SIDE (TIME & OPTIONS) */}
                      <View style={styles.rightContainer}>
                        <Text style={[styles.timeText, { color: theme.textSecondary }]}>{getTimeAgo(alert.timestamp)}</Text>
                        <TouchableOpacity style={styles.optionsBtn}>
                          <Icon name="ellipsis-vertical" size={16} color={theme.textSecondary} />
                        </TouchableOpacity>
                      </View>

                    </TouchableOpacity>
                    {index < alerts.length - 1 && <View style={[styles.divider, { backgroundColor: theme.border }]} />}
                  </View>
                ))
              )}
              <View style={{height: 20}} />
            </ScrollView>

          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  bellBtn: {
    padding: 6,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#FF0000',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 90 : 70,
  },
  popupContainer: {
    width: '94%',
    height: 500, 
    maxHeight: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 5,
    overflow: 'hidden',
  },
  popupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  popupTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  closeBtn: {
    padding: 4,
  },
  notificationList: {
    width: '100%',
    flex: 1,
  },
  alertItem: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  alertItemUnread: {
    backgroundColor: '#EDF3F8', // LinkedIn's unread pale blue tint
  },
  alertItemRead: {
    backgroundColor: '#FFFFFF',
  },
  avatarContainer: {
    width: 48,
    height: 48,
    marginRight: 12,
    position: 'relative',
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#FFF',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  notificationText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#1A1A2E',
  },
  boldText: {
    fontWeight: '700',
    color: '#000',
  },
  rightContainer: {
    width: 32,
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  timeText: {
    fontSize: 12,
    color: '#757575',
  },
  optionsBtn: {
    padding: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#E0E0E0',
  },
});
