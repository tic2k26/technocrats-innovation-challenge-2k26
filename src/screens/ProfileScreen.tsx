import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import {useNavigation} from '@react-navigation/native';
import { useSafety } from '../context/SafetyContext';
import { useTheme } from '../theme/ThemeContext';
import ThemeToggle from '../components/ThemeToggle';
import { useLanguage } from '../context/LanguageContext';

export default function ProfileScreen() {
  const navigation = useNavigation();
  const { currentRisk, trustedContacts, userProfile } = useSafety();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('profile_title')}</Text>
        <View style={{width: 40}} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Profile Info */}
        <View style={[styles.profileCard, { backgroundColor: theme.surface }]}>
          <LinearGradient
            colors={['#0D1B6E', '#1976D2']}
            style={styles.avatarGradient}>
            <Icon name="person" size={50} color="#fff" />
          </LinearGradient>
          <Text style={[styles.nameText, { color: theme.textPrimary }]}>{userProfile.name || 'Safety Watcher'}</Text>
          <Text style={[styles.emailText, { color: theme.textSecondary }]}>{t('status_label')}: {currentRisk.label} {t('risk_label')}</Text>
          
          <View style={[styles.statsRow, { borderTopColor: theme.border }]}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.accent }]}>{currentRisk.score}%</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{t('risk_level_stat')}</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.accent }]}>{t('active')}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{t('security_model')}</Text>
            </View>
          </View>
        </View>

        {/* Options */}
        <View style={styles.optionsSection}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t('account_settings')}</Text>

          <TouchableOpacity 
            style={[styles.optionItem, { backgroundColor: theme.surface }]}
            onPress={() => navigation.navigate('PersonalInfo' as never)}>
            <View style={[styles.optionIcon, {backgroundColor: '#F3E5F5'}]}>
              <Icon name="person" size={20} color="#7B1FA2" />
            </View>
            <Text style={[styles.optionText, { color: theme.textPrimary }]}>{t('personal_information')}</Text>
            <Icon name="chevron-forward" size={20} color={theme.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.optionItem, { backgroundColor: theme.surface }]}
            onPress={() => navigation.navigate('SOSContacts' as never)}>
            <View style={[styles.optionIcon, {backgroundColor: '#FFE5E5'}]}>
              <Icon name="heart" size={20} color="#FF0000" />
            </View>
            <View style={styles.optionContent}>
              <Text style={[styles.optionText, { color: theme.textPrimary }]}>{t('sos_guardians')}</Text>
              <Text style={[styles.optionSubText, { color: theme.textSecondary }]}>{trustedContacts.length} {t('contacts_active')}</Text>
            </View>
            <Icon name="chevron-forward" size={20} color={theme.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.optionsSection}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t('app_preferences')}</Text>

          <TouchableOpacity 
            style={[styles.optionItem, { backgroundColor: theme.surface }]}
            onPress={() => navigation.navigate('NotificationsSettings' as never)}>
            <View style={[styles.optionIcon, {backgroundColor: '#E3F2FD'}]}>
              <Icon name="notifications" size={20} color="#1976D2" />
            </View>
            <Text style={[styles.optionText, { color: theme.textPrimary }]}>{t('safety_notifications')}</Text>
            <Icon name="chevron-forward" size={20} color={theme.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.optionItem, { backgroundColor: theme.surface }]}
            onPress={() => navigation.navigate('Language' as never)}>
            <View style={[styles.optionIcon, {backgroundColor: '#FFF8E1'}]}>
              <Icon name="language" size={20} color="#FF8F00" />
            </View>
            <Text style={[styles.optionText, { color: theme.textPrimary }]}>{t('app_language')}</Text>
            <Icon name="chevron-forward" size={20} color={theme.textSecondary} />
          </TouchableOpacity>

          {/* Dark Mode Toggle */}
          <View style={[styles.optionItem, { backgroundColor: theme.surface }]}>
            <View style={[styles.optionIcon, {backgroundColor: '#E8EAF6'}]}>
              <Icon name={isDarkMode ? 'moon' : 'sunny'} size={20} color="#3F51B5" />
            </View>
            <View style={styles.optionContent}>
              <Text style={[styles.optionText, { color: theme.textPrimary }]}>
                {isDarkMode ? t('dark_mode') : t('light_mode')}
              </Text>
            </View>
            <ThemeToggle />
          </View>
        </View>

        {/* Logout Button (Simulated as Exit) */}
        <TouchableOpacity 
          style={[styles.logoutBtn, { backgroundColor: isDarkMode ? '#1e3a8a' : '#E3F2FD' }]}
          onPress={() => navigation.navigate('Home' as never)}
        >
          <Icon name="log-out-outline" size={20} color={isDarkMode ? '#60a5fa' : '#1976D2'} />
          <Text style={[styles.logoutText, { color: isDarkMode ? '#60a5fa' : '#1976D2' }]}>{t('return_home')}</Text>
        </TouchableOpacity>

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
    paddingVertical: 12,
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
  scrollContent: {paddingHorizontal: 16, paddingTop: 16},
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 6,
  },
  avatarGradient: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    elevation: 4,
  },
  nameText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 4,
  },
  emailText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '600',
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0D1B6E',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#9E9E9E',
    fontWeight: '700',
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#E0E0E0',
  },
  optionsSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#9E9E9E',
    letterSpacing: 1.5,
    marginBottom: 12,
    marginLeft: 8,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    elevation: 3,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  optionContent: {
    flex: 1,
  },
  optionText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  optionSubText: {
    fontSize: 12,
    color: '#757575',
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E3F2FD',
    paddingVertical: 16,
    borderRadius: 16,
    marginTop: 8,
    gap: 8,
  },
  logoutText: {
    color: '#1976D2',
    fontSize: 16,
    fontWeight: '800',
  },
});
