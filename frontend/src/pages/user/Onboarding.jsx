import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import { SKILLS_CONFIG } from '../../data/mockData';
import { useLanguage } from '../../hooks/useLanguage';

const Onboarding = () => {
  const [step, setStep] = useState(1);
  const { user, login } = useUser();
  const navigate = useNavigate();
  const [locData, setLocData] = useState({ lat: null, lng: null, city: '' });
  const [selectedSkills, setSelectedSkills] = useState([]);
  
  const { t, changeLanguage, language: currentLang } = useLanguage();
  const [lang, setLang] = useState(user?.language || currentLang || 'hi');

  const handleLangSelect = (selected) => {
    setLang(selected);
    changeLanguage(selected);
    localStorage.setItem('lang', selected);
    setStep(2);
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLocData(prev => ({ ...prev, lat: latitude, lng: longitude }));
        
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`);
          const data = await res.json();
          const city = data.address.city || data.address.town || data.address.village || data.address.state || "Bhopal";
          setLocData(prev => ({ ...prev, city }));
        } catch (err) {
          console.log("Geocoding error:", err);
          setLocData(prev => ({ ...prev, city: "Bhopal, MP" }));
        }
      },
      (err) => {
        console.log("Geolocation error:", err);
        alert("Please enable location access to find jobs near you.");
      }
    );
  };

  const toggleSkill = (id) => {
    setSelectedSkills(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  };

  const handleFinish = async () => {
    if (selectedSkills.length === 0) return;
    
    const finalUser = {
      ...user,
      language: lang,
      lat: locData.lat,
      lng: locData.lng,
      city: locData.city,
      area: locData.city || 'Bhopal',
      skills: selectedSkills,
      name: user?.name || "Sunita Devi"
    };
    
    login(finalUser);

    try {
      const ML_URL = import.meta.env.VITE_ML_URL || 'http://localhost:8000';
      await fetch(`${ML_URL}/user/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: finalUser.name || '',
          phone: finalUser.phone,
          skills: selectedSkills,
          area: locData.city || 'Bhopal',
          language: lang || 'hi',
          lat: locData.lat || 23.2599,
          lng: locData.lng || 77.4126,
          experience: '',
        })
      });
      console.log('✅ Profile saved to MongoDB after onboarding');
    } catch (e) {
      console.log('Profile save (non-critical):', e);
    }

    navigate('/home');
  };

  return (
    <div style={{
      minHeight: '100vh',
      width: '100vw',
      backgroundColor: '#f2e8da',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '24px',
      fontFamily: '"DM Sans", sans-serif',
      boxSizing: 'border-box'
    }}>
      <div style={{
        maxWidth: '450px',
        width: '100%',
        backgroundColor: 'white',
        borderRadius: '24px',
        padding: '32px 24px',
        boxShadow: '0 20px 50px rgba(0,0,0,0.1)',
        display: 'flex',
        flexDirection: 'column',
        minHeight: '80vh'
      }}>
        <div style={{ width: '100%', height: '8px', backgroundColor: '#ddd', borderRadius: '4px', marginBottom: '32px', position: 'relative' }}>
          <div style={{ width: `${(step/3)*100}%`, height: '100%', backgroundColor: '#7a1520', borderRadius: '4px', transition: 'width 0.3s ease' }} />
        </div>
        
        {step === 1 && (
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ color: '#7a1520', fontFamily: '"Playfair Display", serif', marginBottom: '24px' }}>{t('chooseLang')}</h2>
            <div style={{ display: 'flex', gap: '16px' }}>
              <button onClick={() => handleLangSelect('hi')} style={{ flex: 1, padding: '24px 16px', borderRadius: '16px', border: '2px solid #7a1520', backgroundColor: lang === 'hi' ? '#fceee5' : 'white', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer' }}>हिंदी</button>
              <button onClick={() => handleLangSelect('en')} style={{ flex: 1, padding: '24px 16px', borderRadius: '16px', border: '2px solid #7a1520', backgroundColor: lang === 'en' ? '#fceee5' : 'white', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer' }}>English</button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ color: '#7a1520', fontFamily: '"Playfair Display", serif', marginBottom: '24px' }}>{t('giveLocation')}</h2>
            <button onClick={handleGetLocation} style={{ width: '100%', padding: '20px', borderRadius: '16px', border: '2px dashed #7a1520', backgroundColor: '#fdf7f0', color: '#7a1520', fontWeight: 'bold', cursor: 'pointer', marginBottom: '20px' }}>
              📍 {locData.city ? `${t('locationFound')} (${locData.city})` : t('giveLocation')}
            </button>
            {!locData.lat && (
              <input placeholder="Or enter City name" value={locData.city} onChange={e => setLocData({...locData, city: e.target.value})} style={{ width: '100%', padding: '16px', borderRadius: '12px', border: '1px solid #ddd', marginBottom: '24px' }} />
            )}
            <button onClick={() => setStep(3)} disabled={!locData.city && !locData.lat} style={{ width: '100%', padding: '16px', backgroundColor: (locData.city || locData.lat) ? '#7a1520' : '#ccc', color: 'white', border: 'none', borderRadius: '16px', fontWeight: 'bold' }}>{t('next')}</button>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 style={{ color: '#7a1520', fontFamily: '"Playfair Display", serif', marginBottom: '8px', textAlign: 'center' }}>{t('whatWork')}</h2>
            <p style={{ color: '#666', fontSize: '14px', textAlign: 'center', marginBottom: '24px' }}>{t('selectSkills') || 'Select skills you have'}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '32px' }}>
              {SKILLS_CONFIG.map(skill => (
                <button key={skill.id} onClick={() => toggleSkill(skill.id)} style={{ backgroundColor: selectedSkills.includes(skill.id) ? skill.color : 'white', color: selectedSkills.includes(skill.id) ? 'white' : '#333', border: `1px solid ${selectedSkills.includes(skill.id) ? 'transparent' : '#eee'}`, padding: '16px 8px', borderRadius: '16px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}>{skill[lang] || skill['hi'] || skill['en'] || skill.id}</button>
              ))}
            </div>
            <button onClick={handleFinish} disabled={selectedSkills.length === 0} style={{ width: '100%', padding: '16px', backgroundColor: selectedSkills.length > 0 ? '#7a1520' : '#ccc', color: 'white', border: 'none', borderRadius: '16px', fontWeight: 'bold' }}>{t('createProfile')}</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Onboarding;
