import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n';

const languages: { id: Language; name: string; nativeName: string }[] = [
  { id: 'en', name: 'English', nativeName: 'English' },
  { id: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { id: 'bn', name: 'Bangla', nativeName: 'বাংলা' },
  { id: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { id: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { id: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { id: 'mr', name: 'Marathi', nativeName: 'मराठी' },
];

export default function LanguageScreen() {
  const navigation = useNavigation();
  const { theme, isDarkMode } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const [selected, setSelected] = useState<Language>(language);

  const handleSave = async () => {
    await setLanguage(selected);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('language')}</Text>
        <TouchableOpacity onPress={handleSave}>
          <Text style={[styles.saveText, { color: theme.accent }]}>{t('save')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t('select_preference')}</Text>

          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            {languages.map((lang, index) => (
              <React.Fragment key={lang.id}>
                <TouchableOpacity style={styles.languageRow} onPress={() => setSelected(lang.id)}>
                  <View style={styles.languageInfo}>
                    <Text style={[styles.languageName, { color: theme.textPrimary }]}>{lang.name}</Text>
                    <Text style={[styles.languageNative, { color: theme.textSecondary }]}>{lang.nativeName}</Text>
                  </View>
                  <View style={[
                    styles.radioBtn,
                    { borderColor: theme.border },
                    selected === lang.id && [styles.radioBtnSelected, { borderColor: theme.accent }]
                  ]}>
                    {selected === lang.id && (
                      <View style={[styles.radioInner, { backgroundColor: theme.accent }]} />
                    )}
                  </View>
                </TouchableOpacity>
                {index < languages.length - 1 && (
                  <View style={[styles.divider, { backgroundColor: theme.border }]} />
                )}
              </React.Fragment>
            ))}
          </View>
        </View>
        <View style={{ height: 40 }} />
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
    elevation: 2,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', letterSpacing: 1 },
  saveText: { fontWeight: '800', fontSize: 14 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 24 },
  section: { marginBottom: 24 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 12,
    marginLeft: 8,
  },
  card: {
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    elevation: 4,
  },
  languageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
  },
  languageInfo: { flex: 1 },
  languageName: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  languageNative: { fontSize: 13 },
  radioBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioBtnSelected: {},
  radioInner: { width: 12, height: 12, borderRadius: 6 },
  divider: { height: 1 },
});
