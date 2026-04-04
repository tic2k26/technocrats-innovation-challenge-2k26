import React, { createContext, useState, useCallback, useEffect } from 'react';
import translations from '../data/translations';

/**
 * Language Context - Provides language selection across the app
 */
const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    // Try to get from localStorage, default to 'hi'
    if (typeof window !== 'undefined') {
      return localStorage.getItem('selectedLanguage') || 'hi';
    }
    return 'hi';
  });

  // Save language to localStorage whenever it changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('selectedLanguage', language);
    }
  }, [language]);

  const changeLanguage = useCallback((lang) => {
    if (translations[lang]) {
      setLanguage(lang);
    }
  }, []);

  const t = useCallback((key) => {
    // Fallback order: current language -> Hindi -> English -> key itself
    return translations[language]?.[key] || translations['hi']?.[key] || translations['en']?.[key] || key;
  }, [language]);

  const value = {
    language,
    changeLanguage,
    t,
    translations: translations[language],
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export { LanguageContext };
export default LanguageProvider;
