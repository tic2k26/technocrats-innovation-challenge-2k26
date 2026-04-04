import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import {useNavigation} from '@react-navigation/native';
import { useSafety } from '../context/SafetyContext';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function PersonalInfoScreen() {
  const navigation = useNavigation();
  const { userProfile, updateUserProfile } = useSafety();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(userProfile.name);
  const [phone, setPhone] = useState(userProfile.phone);

  const handleSave = async () => {
    if (isEditing) {
      await updateUserProfile({ name, phone });
    }
    setIsEditing(!isEditing);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('personal_info')}</Text>
        <TouchableOpacity 
          onPress={handleSave}>
          <Text style={[styles.saveText, { color: theme.accent }]}>{isEditing ? t('save') : t('edit')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.avatarSection}>
          <LinearGradient
            colors={['#0D1B6E', '#1976D2']}
            style={styles.avatarGradient}>
            <Icon name="person" size={40} color="#fff" />
          </LinearGradient>
          <Text style={{ marginTop: 12, fontSize: 18, fontWeight: '800', color: theme.textPrimary }}>{userProfile.name}</Text>
        </View>

        <View style={[styles.formSection, { backgroundColor: theme.surface }]}>
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>{t('full_name_label')}</Text>
            <View style={[styles.inputContainer, { backgroundColor: isDarkMode ? 'transparent' : '#F9FAFC' }, !isEditing && [styles.inputDisabled, { backgroundColor: theme.surface, borderBottomColor: theme.border }]]}>
              <Icon name="person-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: theme.textPrimary }, !isEditing && styles.textDisabled]}
                value={name}
                onChangeText={setName}
                editable={isEditing}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>{t('mobile_label')}</Text>
            <View style={[styles.inputContainer, { backgroundColor: isDarkMode ? 'transparent' : '#F9FAFC' }, !isEditing && [styles.inputDisabled, { backgroundColor: theme.surface, borderBottomColor: theme.border }]]}>
              <Icon name="call-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: theme.textPrimary }, !isEditing && styles.textDisabled]}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                editable={isEditing}
                maxLength={10}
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
    fontSize: 18,
    fontWeight: '800',
    color: '#0D1B6E',
  },
  saveText: {
    color: '#1976D2',
    fontWeight: '800',
    fontSize: 14,
  },
  scrollContent: {paddingHorizontal: 20, paddingTop: 24},
  avatarSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarGradient: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  formSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    elevation: 4,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9E9E9E',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFC',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 52,
  },
  inputDisabled: {
    backgroundColor: '#FFFFFF',
    borderColor: 'transparent',
    borderBottomColor: '#F0F0F0',
    borderRadius: 0,
    borderBottomWidth: 1,
    paddingHorizontal: 4,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#1A1A2E',
    fontWeight: '600',
  },
  textDisabled: {
    color: '#757575',
  },
});
