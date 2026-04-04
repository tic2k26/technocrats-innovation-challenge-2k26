import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';

const LanguageToggle = () => {
  const { language, changeLanguage } = useLanguage();

  const langs = [
    { id: 'en', label: 'EN' },
    { id: 'hi', label: 'हिन्दी' },
    { id: 'mr', label: 'मराठी' },
    { id: 'te', label: 'తెలుగు' },
    { id: 'gu', label: 'ગુજરાતી' }
  ];

  return (
    <div style={{ display: 'flex', backgroundColor: '#f0f0f0', borderRadius: '20px', padding: '4px', overflowX: 'auto', maxWidth: '100%' }} className="no-scrollbar">
      {langs.map((lang) => (
        <button
          key={lang.id}
          onClick={() => changeLanguage(lang.id)}
          style={{
            background: language === lang.id ? '#7a1520' : 'transparent',
            color: language === lang.id ? 'white' : '#666',
            border: 'none',
            padding: '6px 12px',
            borderRadius: '16px',
            fontSize: '12px',
            fontWeight: 'bold',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            whiteSpace: 'nowrap'
          }}
        >
          {lang.label}
        </button>
      ))}
    </div>
  );
};

export default LanguageToggle;
