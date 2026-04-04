import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import {useSafety} from '../context/SafetyContext';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function SigninScreen() {
  const {updateUserProfile, inputContacts, setInputContacts, saveTrustedContact, requestLocationPermissions} = useSafety();
  
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();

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

  // Ensure at least one input field is present
  useEffect(() => {
    if (inputContacts.length === 0) setInputContacts(['']);
  }, [inputContacts.length, setInputContacts]);

  const handleGetStarted = async () => {
    const validCount = inputContacts.filter(c => /^\d{10}$/.test(c.trim())).length;

    if (!name.trim() || !phone.trim() || validCount === 0) {
      Alert.alert(t('missing_fields'), t('missing_fields_msg'));
      return;
    }

    if (!/^\d{10}$/.test(phone)) {
      Alert.alert(t('invalid_phone'), t('invalid_phone_msg'));
      return;
    }

    setLoading(true);
    try {
      const permissionsGranted = await requestLocationPermissions();
      if (!permissionsGranted) {
        setLoading(false);
        return;
      }

      await saveTrustedContact();
      await updateUserProfile({name, phone});
      
    } catch (error) {
      Alert.alert(t('error'), t('error_msg'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0D1B6E" />
      <LinearGradient colors={['#0D1B6E', '#1976D2']} style={styles.gradient}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{flex: 1}}>
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <View style={styles.logoContainer}>
                <Icon name="shield-checkmark" size={60} color="#fff" />
              </View>
              <Text style={styles.title}>SHEild AI</Text>
              <Text style={styles.subtitle}>{t('your_companion')}</Text>
            </View>

            <View style={[styles.card, { backgroundColor: theme.surface }]}>
              <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{t('create_profile')}</Text>
              <Text style={[styles.cardSubtitle, { color: theme.textSecondary }]}>{t('enter_details')}</Text>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.textPrimary }]}>{t('full_name')}</Text>
                <View style={[styles.inputContainer, { backgroundColor: isDarkMode ? 'transparent' : '#f5f5f5', borderColor: theme.border }]}>
                  <Icon name="person-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { color: theme.textPrimary }]}
                    placeholder={t('enter_name')}
                    placeholderTextColor={theme.textSecondary}
                    value={name}
                    onChangeText={setName}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.textPrimary }]}>{t('mobile_number')}</Text>
                <View style={[styles.inputContainer, { backgroundColor: isDarkMode ? 'transparent' : '#f5f5f5', borderColor: theme.border }]}>
                  <Icon name="call-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { color: theme.textPrimary }]}
                    placeholder={t('ten_digit')}
                    placeholderTextColor={theme.textSecondary}
                    keyboardType="phone-pad"
                    maxLength={10}
                    value={phone}
                    onChangeText={setPhone}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[styles.label, { color: theme.textPrimary }]}>{t('trusted_contacts')}</Text>
                  {inputContacts.length < 5 && (
                    <TouchableOpacity onPress={addContactInput}>
                      <Icon name="add-circle" size={20} color={theme.accent} />
                    </TouchableOpacity>
                  )}
                </View>
                
                {inputContacts.map((contact, index) => (
                  <View key={`contact-${index}`} style={[styles.inputContainer, { marginBottom: 10, backgroundColor: isDarkMode ? 'transparent' : '#f5f5f5', borderColor: theme.border }]}>
                    <Icon name="heart-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                    <TextInput
                      style={[styles.input, { color: theme.textPrimary }]}
                      placeholder={`${t('contact_n')} ${index + 1} ${t('ten_digits')}`}
                      placeholderTextColor={theme.textSecondary}
                      keyboardType="phone-pad"
                      maxLength={10}
                      value={contact}
                      onChangeText={(val) => updateContact(val, index)}
                    />
                    {inputContacts.length > 1 && (
                      <TouchableOpacity onPress={() => removeContact(index)}>
                        <Icon name="close-circle" size={20} color="#FF4D4D" />
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </View>

              <TouchableOpacity
                style={styles.button}
                onPress={handleGetStarted}
                disabled={loading}>
                <LinearGradient
                  colors={['#0D1B6E', '#1a237e']}
                  style={styles.buttonGradient}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 0}}>
                   <Text style={styles.buttonText}>
                    {loading ? t('setting_up') : t('activate_protection')}
                  </Text>
                  <Icon name="arrow-forward" size={20} color="#fff" style={{marginLeft: 8}} />
                </LinearGradient>
              </TouchableOpacity>

              <View style={[styles.infoBox, { backgroundColor: isDarkMode ? '#1e3a8a' : '#e3f2fd' }]}>
                <Icon name="information-circle-outline" size={18} color={isDarkMode ? '#60a5fa' : '#1976D2'} />
                <Text style={[styles.infoText, { color: isDarkMode ? '#60a5fa' : '#1976D2' }]}>
                  {t('location_info')}
                </Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#0D1B6E'},
  gradient: {flex: 1},
  scroll: {flexGrow: 1, padding: 24, justifyContent: 'center'},
  header: {alignItems: 'center', marginBottom: 40},
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {fontSize: 32, fontWeight: '900', color: '#fff', letterSpacing: 2},
  subtitle: {fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4},
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  cardTitle: {fontSize: 22, fontWeight: '800', color: '#1a237e'},
  cardSubtitle: {fontSize: 14, color: '#666', marginTop: 4, marginBottom: 24},
  inputGroup: {marginBottom: 20},
  label: {fontSize: 13, fontWeight: '700', color: '#1a237e', marginBottom: 8, marginLeft: 4},
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  inputIcon: {marginRight: 10},
  input: {flex: 1, height: 50, fontSize: 15, color: '#333'},
  button: {marginTop: 10, borderRadius: 12, overflow: 'hidden'},
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  buttonText: {color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 1},
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e3f2fd',
    padding: 12,
    borderRadius: 12,
    marginTop: 24,
  },
  infoText: {flex: 1, fontSize: 12, color: '#1976D2', marginLeft: 8, lineHeight: 18},
});
