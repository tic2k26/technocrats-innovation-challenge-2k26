import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { translate, Language, TranslationKeys } from '../i18n';

const STORAGE_KEY = '@app_language';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => Promise<void>;
  t: (key: TranslationKeys) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(stored => {
        const validLangs = ['en', 'hi', 'bn', 'ta', 'kn', 'gu', 'mr'];
        if (stored && validLangs.includes(stored)) {
          setLanguageState(stored as Language);
        }
      })
      .catch(() => {/* silently ignore */});
  }, []);

  const setLanguage = useCallback(async (lang: Language) => {
    setLanguageState(lang);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, lang);
    } catch {/* silently ignore */}
  }, []);

  const t = useCallback(
    (key: TranslationKeys) => translate(key, language),
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
};

/** Standalone helper — reads language from AsyncStorage for use outside React components (e.g. SafetyContext SMS) */
export const getStoredLanguage = async (): Promise<Language> => {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    const validLangs = ['en', 'hi', 'bn', 'ta', 'kn', 'gu', 'mr'];
    if (stored && validLangs.includes(stored)) return stored as Language;
  } catch {/* ignore */}
  return 'en';
};
