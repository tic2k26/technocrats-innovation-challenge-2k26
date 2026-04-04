import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import { useLanguage } from '../../hooks/useLanguage';

const DEV_BYPASS_PHONES = ['9999999999'];
const DEV_OTP_CODE = '123456';
const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const OTPVerify = () => {
  const { user, setUser, login } = useUser();
  const [otp, setOtp] = useState(new Array(6).fill(''));
  const [timer, setTimer] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputsRef = useRef([]);
  const navigate = useNavigate();
  const { t, language: lang } = useLanguage();

  useEffect(() => {
    const countdown = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(countdown);
  }, []);

  const handleChange = (e, index) => {
    const value = e.target.value;
    if (isNaN(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);
    if (value && index < 5) inputsRef.current[index + 1].focus();
  };

  const handleBackspace = (e, index) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) inputsRef.current[index - 1].focus();
  };

  const handleVerify = async (e) => {
    if (e) e.preventDefault();
    const otpValue = otp.join('');
    if (otpValue.length < 6) return setError('कृपया 6 अंकों का OTP डालें।');

    setLoading(true);
    setError('');

    try {
      // ✅ DEV BYPASS
      if (DEV_BYPASS_PHONES.includes(user?.phone)) {
        if (otpValue === DEV_OTP_CODE) {
          const userData = { ...user, uid: user?.phone || 'demo_uid', phone: user?.phone, name: user?.name || '' };
          login(userData);
          // Save to MongoDB
          try {
            const ML_URL = import.meta.env.VITE_ML_URL || 'http://localhost:8000';
            await fetch(`${ML_URL}/user/profile`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: userData.name || '', phone: userData.phone, skills: userData.skills || [], area: userData.area || '', experience: '', language: userData.language || 'hi', lat: userData.lat || 23.2599, lng: userData.lng || 77.4126, role: 'user' })
            });
          } catch (e) { console.log('Profile save (non-critical):', e); }
          if (userData.role === 'employee') {
            navigate('/employer/dashboard');
          } else {
            navigate('/onboarding');
          }
        } else {
          setError('गलत OTP है।');
        }
        setLoading(false);
        return;
      }

      // ✅ Real Backend Verification
      const response = await fetch(`${BACKEND_URL}/api/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: `+91${user.phone}`, code: otpValue }),
      });

      const data = await response.json();
      if (data.success) {
        const userData = { ...user, uid: user?.phone || 'demo_uid', phone: user?.phone, name: user?.name || '' };
        login(userData);
        // Save to MongoDB (non-critical)
        try {
          const ML_URL = import.meta.env.VITE_ML_URL || 'http://localhost:8000';
          await fetch(`${ML_URL}/user/profile`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: userData.name || '', phone: userData.phone, skills: userData.skills || [], area: userData.area || '', experience: '', language: userData.language || 'hi', lat: userData.lat || 23.2599, lng: userData.lng || 77.4126, role: 'user' })
          });
        } catch (e) { console.log('Profile save (non-critical):', e); }
        if (userData.role === 'employee') {
          navigate('/employer/dashboard');
        } else {
          navigate('/onboarding');
        }
      } else {
        setError(data.error || 'गलत OTP है। दोबारा कोशिश करें।');
      }
    } catch (err) {
      console.error('Verify Error:', err);
      setError('सर्वर से संपर्क नहीं हो पाया।');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setTimer(30);
    setError('');
    try {
      await fetch(`${BACKEND_URL}/api/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: `+91${user.phone}` }),
      });
    } catch (err) {
      setError('OTP दोबारा नहीं गया। काफी देर बाद कोशिश करें।');
    }
  };

  return (
    <div style={{
      height: '100vh', width: '100vw',
      display: 'flex', flexDirection: 'column',
      justifyContent: 'center', alignItems: 'center',
      backgroundColor: '#f2e8da', padding: '24px',
      fontFamily: '"DM Sans", sans-serif'
    }}>
      <div style={{
        backgroundColor: 'white', borderRadius: '24px',
        padding: '32px 24px', width: '100%', maxWidth: '400px',
        textAlign: 'center', boxShadow: '0 20px 50px rgba(0,0,0,0.1)'
      }}>
        <div style={{ fontSize: '40px', marginBottom: '8px' }}>🚀</div>
        <h2 style={{ color: '#7a1520', fontFamily: '"Playfair Display", serif', marginBottom: '8px' }}>
          {t('otpSent') || 'OTP आ गया!'}
        </h2>
        <p style={{ color: '#666', fontSize: '14px', marginBottom: '24px' }}>
          +91 {user?.phone} पर भेजा गया
        </p>

        <form onSubmit={handleVerify}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '24px' }}>
            {otp.map((digit, i) => (
              <input
                key={i}
                type="tel"
                maxLength={1}
                ref={(el) => (inputsRef.current[i] = el)}
                value={digit}
                onChange={(e) => handleChange(e, i)}
                onKeyDown={(e) => handleBackspace(e, i)}
                style={{
                  width: '45px', height: '55px',
                  borderRadius: '12px', border: `2px solid ${digit ? '#7a1520' : '#ddd'}`,
                  textAlign: 'center', fontSize: '20px', fontWeight: 'bold',
                  backgroundColor: digit ? '#fdf7f0' : '#fff', outlineColor: '#7a1520'
                }}
              />
            ))}
          </div>

          {error && (
            <p style={{ color: '#dc3545', fontSize: '13px', marginBottom: '16px', fontWeight: 'bold' }}>
              ⚠️ {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '16px',
              backgroundColor: loading ? '#ccc' : '#7a1520',
              color: 'white', border: 'none', borderRadius: '16px',
              fontSize: '16px', fontWeight: 'bold',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Verify हो रहा है... ⏳' : (t('verify') || 'Verify करो')}
          </button>
        </form>

        <div style={{ marginTop: '20px', fontSize: '14px' }}>
          <button
            disabled={timer > 0}
            onClick={handleResend}
            style={{
              background: 'none', border: 'none',
              color: timer > 0 ? '#aaa' : '#7a1520',
              cursor: timer > 0 ? 'not-allowed' : 'pointer',
              fontWeight: 'bold', fontSize: '14px'
            }}
          >
            {t('resend') || 'OTP दोबारा भेजो'} {timer > 0 && `(${timer}s)`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default OTPVerify;
