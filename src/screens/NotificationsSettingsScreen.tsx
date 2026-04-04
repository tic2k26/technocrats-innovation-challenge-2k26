import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Switch,
  Platform,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {useNavigation} from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function NotificationsSettingsScreen() {
  const navigation = useNavigation();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();

  const [pushEnabled, setPushEnabled] = useState(true);
  const [safetyAlerts, setSafetyAlerts] = useState(true);
  const [criticalSms, setCriticalSms] = useState(true);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('notifications')}</Text>
        <View style={{width: 40}} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t('delivery_methods')}</Text>
          
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View style={styles.settingRow}>
              <View style={[styles.iconContainer, { backgroundColor: isDarkMode ? 'transparent' : '#F5F6FA' }]}>
                <Icon name="notifications" size={20} color={theme.accent} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingName, { color: theme.textPrimary }]}>{t('app_notifications')}</Text>
                <Text style={[styles.settingDesc, { color: theme.textSecondary }]}>{t('app_notifications_desc')}</Text>
              </View>
              <Switch
                value={pushEnabled}
                onValueChange={setPushEnabled}
                trackColor={{false: theme.border, true: theme.accent}}
                thumbColor={isDarkMode ? '#fff' : '#fff'}
              />
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            
            <View style={styles.settingRow}>
              <View style={[styles.iconContainer, { backgroundColor: isDarkMode ? 'transparent' : '#F5F6FA' }]}>
                <Icon name="chatbubble" size={20} color={theme.accent} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingName, { color: theme.textPrimary }]}>{t('emergency_sms')}</Text>
                <Text style={[styles.settingDesc, { color: theme.textSecondary }]}>{t('emergency_sms_desc')}</Text>
              </View>
              <Switch
                value={criticalSms}
                onValueChange={setCriticalSms}
                trackColor={{false: theme.border, true: theme.accent}}
                thumbColor={isDarkMode ? '#fff' : '#fff'}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t('alerts_section')}</Text>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View style={styles.settingRow}>
               <View style={styles.settingInfo}>
                <Text style={[styles.settingName, { color: theme.textPrimary }]}>{t('safety_zone_entry')}</Text>
                <Text style={[styles.settingDesc, { color: theme.textSecondary }]}>{t('safety_zone_desc')}</Text>
              </View>
              <Switch
                value={safetyAlerts}
                onValueChange={setSafetyAlerts}
                trackColor={{false: theme.border, true: theme.accent}}
                thumbColor={isDarkMode ? '#fff' : '#fff'}
              />
            </View>
          </View>
        </View>
        
        <View style={{height: 40}} />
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
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    elevation: 2,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0D1B6E',
  },
  scrollContent: {paddingHorizontal: 20, paddingTop: 24},
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9E9E9E',
    letterSpacing: 1.5,
    marginBottom: 12,
    marginLeft: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    elevation: 4,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F6FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  settingInfo: {
    flex: 1,
    paddingRight: 16,
  },
  settingName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 4,
  },
  settingDesc: {
    fontSize: 12,
    color: '#757575',
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: '#F5F5F5',
  },
});
