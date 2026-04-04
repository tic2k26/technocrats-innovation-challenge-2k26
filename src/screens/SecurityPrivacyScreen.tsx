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
import { useSafety } from '../context/SafetyContext';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function SecurityPrivacyScreen() {
  const navigation = useNavigation();
  const { permissionStatus, gpsStatus } = useSafety();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [biometricsEnabled, setBiometricsEnabled] = useState(true);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('security')}</Text>
        <View style={{width: 40}} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t('system_permissions')}</Text>
          
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingName, { color: theme.textPrimary }]}>{t('location_access')}</Text>
                <Text style={[styles.settingDesc, { color: theme.textSecondary }]}>{t('status')}: {permissionStatus.toUpperCase()}</Text>
              </View>
              <Icon 
                name={permissionStatus === 'granted' ? "shield-checkmark" : "warning"} 
                size={24} 
                color={permissionStatus === 'granted' ? "#43A047" : "#FF0000"} 
              />
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingName, { color: theme.textPrimary }]}>{t('gps_hardware')}</Text>
                <Text style={[styles.settingDesc, { color: theme.textSecondary }]}>{t('status')}: {gpsStatus.toUpperCase()}</Text>
              </View>
              <Icon 
                name={gpsStatus === 'enabled' ? "locate" : "close-circle"} 
                size={24} 
                color={gpsStatus === 'enabled' ? "#43A047" : "#FF0000"} 
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t('account_security')}</Text>
          
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingName, { color: theme.textPrimary }]}>{t('two_factor')}</Text>
                <Text style={[styles.settingDesc, { color: theme.textSecondary }]}>{t('two_factor_desc')}</Text>
              </View>
              <Switch
                value={twoFactorEnabled}
                onValueChange={setTwoFactorEnabled}
                trackColor={{false: theme.border, true: theme.accent}}
                thumbColor={isDarkMode ? '#fff' : '#fff'}
              />
            </View>
            
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingName, { color: theme.textPrimary }]}>{t('biometric')}</Text>
                <Text style={[styles.settingDesc, { color: theme.textSecondary }]}>{t('biometric_desc')}</Text>
              </View>
              <Switch
                value={biometricsEnabled}
                onValueChange={setBiometricsEnabled}
                trackColor={{false: theme.border, true: theme.accent}}
                thumbColor={isDarkMode ? '#fff' : '#fff'}
              />
            </View>
          </View>
        </View>
        
        <View style={styles.section}>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: isDarkMode ? '#1e3a8a' : '#E3F2FD' }]}>
            <Icon name="trash-outline" size={20} color={isDarkMode ? '#60a5fa' : '#1976D2'} />
            <Text style={[styles.actionText, { color: isDarkMode ? '#60a5fa' : '#1976D2' }]}>{t('identity_wipe')}</Text>
          </TouchableOpacity>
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
    letterSpacing: 1,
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
    paddingVertical: 16,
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
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E3F2FD',
    paddingVertical: 18,
    borderRadius: 16,
    gap: 8,
    elevation: 4,
  },
  actionText: {
    color: '#1976D2',
    fontSize: 15,
    fontWeight: '800',
  },
});
