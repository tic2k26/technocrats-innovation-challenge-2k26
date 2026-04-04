import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { useLanguage } from '../hooks/useLanguage';
import logo from '../assets/logo.png';

const DEV_BYPASS_PHONES = ['9999999999'];
const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const LoginPage = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const { setUser, user } = useUser();
    const lang = user?.language || 'hi';
    
    const [role, setRole] = useState('user');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const otpRefs = useRef([]);

    const handleSendOtp = async (e) => {
        e.preventDefault();
        setError('');
        if (phone.length < 10) {
            setError(t('exactly10Digits'));
            return;
        }
        if (DEV_BYPASS_PHONES.includes(phone)) {
            setOtpSent(true);
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`${BACKEND_URL}/api/send-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: `+91${phone}` }),
            });
            const data = await response.json();
            if (data.success) {
                setOtpSent(true);
            } else {
                setError(data.error || 'OTP भेजने में समस्या आई। फिर से प्रयास करें।');
            }
        } catch (err) {
            setError('सर्वर से संपर्क नहीं हो पाया। Backend चालू है? (localhost:5000)');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setError('');
        const otpString = otp.join('');
        if (otpString.length < 6) {
            setError(t('otpCode'));
            return;
        }

        if (DEV_BYPASS_PHONES.includes(phone) || otpString === '123456') { // dev stub
            setUser(prev => ({ ...prev, phone, role, language: lang, name: "Worker Demo" }));
            navigate(role === 'user' ? '/home' : '/employer/dashboard');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`${BACKEND_URL}/api/verify-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: `+91${phone}`, code: otpString }),
            });
            const data = await response.json();
            if (data.success) {
                setUser(prev => ({ ...prev, phone, role, language: lang, name: data.user?.name || "Verified User" }));
                navigate(role === 'user' ? '/home' : '/employer/dashboard');
            } else {
                setError('OTP गलत है। सही कोड डालें।');
            }
        } catch (err) {
            setError('सर्वर से संपर्क नहीं हो पाया। Backend चालू है? (localhost:5000)');
        } finally {
            setLoading(false);
        }
    };

    const handleOtpChange = (index, value) => {
        if (!/^[0-9]*$/.test(value)) return;
        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);
        if (value && index < 5) otpRefs.current[index + 1].focus();
    };

    const handleOtpKeyDown = (index, e) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            otpRefs.current[index - 1].focus();
        }
    };

    return (
        <div style={{ minHeight: '100vh', backgroundColor: '#f2e8da', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: '"DM Sans", sans-serif' }}>
            <div style={{ width: '100%', maxWidth: '460px', backgroundColor: 'white', borderRadius: '24px', padding: '40px', boxShadow: '0 20px 60px rgba(0,0,0,0.1)', position: 'relative' }}>
                
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '32px', position: 'relative' }}>
                    <button onClick={() => navigate('/')} style={{ position: 'absolute', left: 0, background: 'none', border: 'none', fontSize: '24px', color: '#333', cursor: 'pointer' }}>←</button>
                    <img src={logo} alt="Logo" style={{ height: '40px' }} onError={(e) => e.target.style.display='none'} />
                    <span style={{ fontSize: '24px', fontWeight: 'bold', color: '#7a1520', fontFamily: '"Playfair Display", serif', marginLeft: '8px' }}>रोज़गार साथी</span>
                </div>

                {!otpSent && (
                    <div style={{ display: 'flex', backgroundColor: '#f5f5f5', borderRadius: '12px', padding: '4px', marginBottom: '32px' }}>
                        <button 
                            onClick={() => setRole('user')}
                            style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s', backgroundColor: role === 'user' ? '#7a1520' : 'transparent', color: role === 'user' ? 'white' : '#666' }}
                        >
                            👷‍♀️ {t('worker')}
                        </button>
                        <button 
                            onClick={() => setRole('employee')}
                            style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s', backgroundColor: role === 'employee' ? '#0066cc' : 'transparent', color: role === 'employee' ? 'white' : '#666' }}
                        >
                            🏢 {t('employer')}
                        </button>
                    </div>
                )}

                <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px', color: '#333', textAlign: 'center' }}>
                    {otpSent ? t('enterOtp') : t('welcomeBack')}
                </h2>
                <p style={{ color: '#666', textAlign: 'center', marginBottom: '32px', fontSize: '15px' }}>
                    {otpSent ? `${t('sentTo')} +91 ${phone}` : t('enterPhoneToContinue')}
                </p>

                {!otpSent ? (
                    <form onSubmit={handleSendOtp}>
                        <div style={{ display: 'flex', alignItems: 'center', border: '2px solid #e0e0e0', borderRadius: '16px', padding: '8px 16px', overflow: 'hidden', focusWithin: { borderColor: role === 'user' ? '#7a1520' : '#0066cc' } }}>
                            <span style={{ fontSize: '18px', fontWeight: 'bold', color: '#333', paddingRight: '12px', borderRight: '1px solid #e0e0e0', flexShrink: 0, whiteSpace: 'nowrap' }}>🇮🇳 +91</span>
                            <input 
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                placeholder={t('phoneNumber')}
                                style={{ flex: 1, padding: '12px', border: 'none', fontSize: '18px', outline: 'none', background: 'transparent' }}
                                autoFocus
                            />
                        </div>
                        {error && <div style={{ color: '#dc3545', fontSize: '14px', marginTop: '8px', textAlign: 'center', fontWeight: 'bold' }}>{error}</div>}
                        
                        <button type="submit" disabled={loading || phone.length !== 10} style={{ width: '100%', marginTop: '24px', padding: '16px', backgroundColor: role === 'user' ? '#7a1520' : '#0066cc', color: 'white', borderRadius: '16px', border: 'none', fontSize: '16px', fontWeight: 'bold', cursor: (loading || phone.length !== 10) ? 'not-allowed' : 'pointer', opacity: (loading || phone.length !== 10) ? 0.7 : 1 }}>
                            {loading ? t('sendingOtp') : `${t('continue')} ->`}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleVerifyOtp}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '24px' }}>
                            {otp.map((digit, index) => (
                                <input
                                    key={index}
                                    ref={el => otpRefs.current[index] = el}
                                    type="text"
                                    maxLength="1"
                                    value={digit}
                                    onChange={(e) => handleOtpChange(index, e.target.value)}
                                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                    style={{ width: '48px', height: '56px', fontSize: '24px', fontWeight: 'bold', textAlign: 'center', border: '2px solid #e0e0e0', borderRadius: '12px', outline: 'none', transition: 'border 0.2s' }}
                                />
                            ))}
                        </div>
                        {error && <div style={{ color: '#dc3545', fontSize: '14px', marginTop: '8px', textAlign: 'center', fontWeight: 'bold' }}>{error}</div>}
                        
                        <button type="submit" disabled={loading} style={{ width: '100%', marginTop: '16px', padding: '16px', backgroundColor: role === 'user' ? '#7a1520' : '#0066cc', color: 'white', borderRadius: '16px', border: 'none', fontSize: '16px', fontWeight: 'bold', cursor: loading ? 'not-allowed' : 'pointer' }}>
                            {loading ? t('verifying') : t('verifyAndLogin')}
                        </button>
                        <button type="button" onClick={() => setOtpSent(false)} style={{ width: '100%', marginTop: '16px', background: 'none', border: 'none', color: '#666', fontWeight: 'bold', cursor: 'pointer' }}>{t('changeNumber')}</button>
                    </form>
                )}

                <div style={{ marginTop: '32px', textAlign: 'center', fontSize: '15px' }}>
                    <span style={{ color: '#666' }}>{t('dontHaveAccount')} </span>
                    <button onClick={() => navigate('/signup')} style={{ background: 'none', border: 'none', color: '#7a1520', fontWeight: 'bold', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
                        {t('createAnAccount')}
                    </button>
                </div>

                {/* DEV BYPASS */}
                <div style={{ marginTop: '40px', paddingTop: '20px', borderTop: '2px dashed #eee', textAlign: 'center' }}>
                        <button
                            type="button"
                            onClick={() => {
                                // Direct bypass — don't rely on async setPhone state
                                const bypassPhone = '9999999999';
                                setUser(prev => ({ ...prev, phone: bypassPhone, role, language: lang, name: 'Worker Demo' }));
                                navigate(role === 'user' ? '/home' : '/employer/dashboard');
                            }}
                            style={{ background: 'none', border: '1px dashed #7a1520', color: '#7a1520', padding: '12px 24px', borderRadius: '12px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', opacity: 0.8 }}
                        >
                            🛠️ Dev Bypass Login
                        </button>
                    </div>
            </div>
        </div>
    );
};

export default LoginPage;
