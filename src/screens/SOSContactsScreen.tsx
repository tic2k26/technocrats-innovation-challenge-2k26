import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  Alert,
  TextInput,
  StatusBar,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useSafety } from '../context/SafetyContext';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function SOSContactsScreen() {
  const navigation = useNavigation();
  const { trustedContacts, inputContacts, setInputContacts, saveTrustedContact } = useSafety();
  const [isEditing, setIsEditing] = useState(false);
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();

  const handleSave = async () => {
    await saveTrustedContact();
    setIsEditing(false);
  };

  const addContactInput = () => {
    if (inputContacts.length < 5) {
      setInputContacts([...inputContacts, '']);
    }
  };

  const updateContact = (val: string, index: number) => {
    const newContacts = [...inputContacts];
    newContacts[index] = val;
    setInputContacts(newContacts);
  };

  const removeContact = (index: number) => {
    const newContacts = inputContacts.filter((_, i) => i !== index);
    setInputContacts(newContacts);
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
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('sentinel_contacts')}</Text>
        <TouchableOpacity onPress={() => setIsEditing(!isEditing)}>
          <Text style={[styles.headerAction, { color: theme.accent }]}>
            {isEditing ? t('cancel') : t('edit')}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.infoBox}>
          <Icon name="shield-checkmark" size={40} color={theme.accent} />
          <Text style={[styles.infoTitle, { color: theme.textPrimary }]}>{t('emergency_guardians')}</Text>
          <Text style={[styles.infoDesc, { color: theme.textSecondary }]}>
            {t('guardians_desc')}
          </Text>
        </View>

        {!isEditing ? (
          <View style={{ gap: 12 }}>
            {trustedContacts.length === 0 ? (
              <View style={[styles.contactCard, { backgroundColor: theme.surface }]}>
                <Text style={[styles.contactValue, { fontSize: 14, color: theme.textSecondary }]}>{t('no_contacts')}</Text>
                <TouchableOpacity 
                   style={[styles.setupBtn, { backgroundColor: theme.accent }]}
                   onPress={() => setIsEditing(true)}
                 >
                   <Text style={styles.setupBtnText}>{t('set_up')}</Text>
                 </TouchableOpacity>
              </View>
            ) : (
              trustedContacts.map((contact, idx) => (
                <View key={`view-contact-${idx}`} style={[styles.contactCard, { backgroundColor: theme.surface }]}>
                  <View style={[styles.avatarCircle, { backgroundColor: isDarkMode ? '#1e3a8a' : '#E3F2FD' }]}>
                    <Icon name="person" size={24} color={theme.accent} />
                  </View>
                  <View style={styles.contactInfo}>
                    <Text style={[styles.contactLabel, { color: theme.textSecondary }]}>SENTINEL {idx + 1}</Text>
                    <Text style={[styles.contactValue, { color: theme.textPrimary }]}>{contact}</Text>
                  </View>
                </View>
              ))
            )}
            {trustedContacts.length > 0 && (
              <TouchableOpacity 
                style={styles.saveBtn}
                onPress={() => setIsEditing(true)}
              >
                <Text style={styles.saveBtnText}>{t('manage_contacts')}</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={[styles.editCard, { backgroundColor: theme.surface }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={[styles.inputLabel, { color: theme.textPrimary }]}>{t('trusted_contacts_max')}</Text>
              {inputContacts.length < 5 && (
                <TouchableOpacity onPress={addContactInput}>
                  <Icon name="add-circle" size={24} color={theme.accent} />
                </TouchableOpacity>
              )}
            </View>

            {inputContacts.map((contact, index) => (
              <View key={`edit-contact-${index}`} style={[styles.inputWrapper, { backgroundColor: isDarkMode ? 'transparent' : '#F5F6FA', borderWidth: isDarkMode ? 1 : 0, borderColor: theme.border }]}>
                <Icon name="call-outline" size={20} color={theme.textSecondary} />
                <TextInput
                  style={[styles.input, { color: theme.textPrimary }]}
                  placeholder={`Contact ${index + 1} (10-digits)`}
                  keyboardType="phone-pad"
                  value={contact}
                  onChangeText={(val) => updateContact(val, index)}
                  maxLength={10}
                  placeholderTextColor={theme.textSecondary}
                />
                {inputContacts.length > 1 && (
                  <TouchableOpacity onPress={() => removeContact(index)}>
                    <Icon name="close-circle" size={24} color="#FF4D4D" />
                  </TouchableOpacity>
                )}
              </View>
            ))}

            <TouchableOpacity 
              style={[styles.saveBtn, { backgroundColor: theme.accent }]}
              onPress={handleSave}
            >
              <Text style={styles.saveBtnText}>{t('verify_save')}</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.safetyTips}>
          <Text style={[styles.tipsTitle, { color: theme.textPrimary }]}>{t('safety_protocol')}</Text>
          <View style={styles.tipItem}>
            <Icon name="radio-outline" size={18} color="#43A047" />
            <Text style={[styles.tipText, { color: theme.textSecondary }]}>{t('tip1')}</Text>
          </View>
          <View style={styles.tipItem}>
            <Icon name="lock-closed-outline" size={18} color="#43A047" />
            <Text style={[styles.tipText, { color: theme.textSecondary }]}>{t('tip2')}</Text>
          </View>
        </View>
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
  headerAction: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1976D2',
  },
  content: {
    padding: 20,
  },
  infoBox: {
    alignItems: 'center',
    marginBottom: 30,
    paddingHorizontal: 10,
  },
  infoTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A2E',
    marginTop: 12,
  },
  infoDesc: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 20,
    elevation: 4,
    marginBottom: 20,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 20,
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9E9E9E',
    letterSpacing: 1,
  },
  contactValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0D1B6E',
    marginTop: 2,
  },
  setupBtn: {
    backgroundColor: '#1976D2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  setupBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
  },
  editCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 20,
    elevation: 4,
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F6FA',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: '#0D1B6E',
    fontWeight: '600',
    marginLeft: 10,
  },
  saveBtn: {
    backgroundColor: '#0D1B6E',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  safetyTips: {
    marginTop: 10,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0D1B6E',
    marginBottom: 12,
    marginLeft: 4,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
    paddingRight: 10,
  },
  tipText: {
    fontSize: 13,
    color: '#616161',
    lineHeight: 18,
  }
});
