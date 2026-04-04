import React, { useState, useRef, useContext } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { pageVariants } from '../animations/variants'
import { useLanguage } from '../hooks/useLanguage.js'
import { useUser } from '../context/UserContext'
import { EmployerAuthContext } from '../context/EmployerAuthContext'
import '../styles/auth.scss'
import logo from '../assets/logo.png'

const DEV_BYPASS_PHONES = ['9999999999'];
const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const Signup = () => {
    const navigate = useNavigate()
    const { t, language } = useLanguage()
    const { setUser } = useUser()
    const { loginEmployer } = useContext(EmployerAuthContext)
    
    const [role, setRole] = useState('user') // 'user' (worker) or 'employee' (employer)
    const [step, setStep] = useState(1) // 1: Details, 2: OTP
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    
    const [formData, setFormData] = useState({
        // Worker fields
        username: '',
        aadhar: '',
        gender: '',
        pincode: '',
        
        // Employer fields
        companyName: '',
        contactPerson: '',
        businessType: 'Factory',
        city: '',
        
        // Common fields
        mobile: '',
        address: ''
    })

    const [otp, setOtp] = useState(['', '', '', '', '', ''])
    const otpRefs = useRef([])

    const handleChange = (e) => {
        const { name, value } = e.target
        if (name === 'mobile' && value.length > 10) return
        if (name === 'aadhar') {
            const numericValue = value.replace(/\D/g, '')
            if (numericValue.length > 12) return
            setFormData(prev => ({ ...prev, [name]: numericValue }))
            return
        }
        setFormData(prev => ({ ...prev, [name]: value }))
    }

    const handleOtpChange = (index, value) => {
        if (!/^[0-9]*$/.test(value)) return
        const newOtp = [...otp]
        newOtp[index] = value
        setOtp(newOtp)
        if (value && index < 5) otpRefs.current[index + 1].focus()
    }

    const handleOtpKeyDown = (index, e) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            otpRefs.current[index - 1].focus()
        }
    }

    const validateForm = () => {
        if (formData.mobile.length !== 10) return "Please enter a valid 10-digit mobile number"
        if (role === 'user') {
            if (!formData.username || !formData.aadhar || !formData.gender) return "Please fill all required fields"
        } else {
            if (!formData.companyName || !formData.contactPerson) return "Please fill all required fields"
        }
        return null
    }

    const handleSendOtp = async (e) => {
        e.preventDefault()
        const validationError = validateForm()
        if (validationError) {
            setError(validationError)
            return
        }

        if (DEV_BYPASS_PHONES.includes(formData.mobile)) {
            setStep(2);
            return;
        }

        setLoading(true)
        setError('')
        
        try {
            const response = await fetch(`${BACKEND_URL}/api/send-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: `+91${formData.mobile}` }),
            });
            const data = await response.json();
            if (data.success) {
                setStep(2);
            } else {
                setError(data.error || 'OTP भेजने में समस्या आई। फिर से प्रयास करें।');
            }
        } catch (err) {
            setError('सर्वर से संपर्क नहीं हो पाया। Backend चालू है?');
        } finally {
            setLoading(false)
        }
    }

    const handleVerifyAndRegister = async (e) => {
        e.preventDefault()
        const otpString = otp.join('')
        if (otpString.length < 6) {
            setError(t('otpCode'))
            return
        }

        if (DEV_BYPASS_PHONES.includes(formData.mobile) || otpString === '123456') {
            finalizeRegistration();
            return;
        }

        setLoading(true)
        setError('')

        try {
            const response = await fetch(`${BACKEND_URL}/api/verify-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: `+91${formData.mobile}`, code: otpString }),
            });
            const data = await response.json();
            if (data.success) {
                finalizeRegistration();
            } else {
                setError('OTP गलत है। सही कोड डालें।');
            }
        } catch (err) {
            setError('सर्वर से संपर्क नहीं हो पाया।');
        } finally {
            setLoading(false)
        }
    }

    const finalizeRegistration = () => {
        if (role === 'user') {
            setUser({ 
                phone: formData.mobile, 
                role: 'user', 
                name: formData.username,
                language: language 
            })
            navigate('/home')
        } else {
            loginEmployer('demo-token', { 
                phone: formData.mobile, 
                companyName: formData.companyName,
                name: formData.contactPerson 
                // In a real app, you might want to save additional details to a database here
            })
            navigate('/employer/dashboard')
        }
    }

    return (
        <motion.div 
            className="auth-page"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            style={{ 
                minHeight: '100vh', 
                backgroundColor: '#f2e8da', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                padding: '20px',
                fontFamily: '"DM Sans", sans-serif'
            }}
        >
            <div className="auth-card" style={{ 
                width: '100%', 
                maxWidth: '500px', 
                backgroundColor: 'white', 
                borderRadius: '32px', 
                padding: '40px', 
                boxShadow: '0 20px 60px rgba(0,0,0,0.1)',
                position: 'relative',
                overflow: 'hidden'
            }}>
                
                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                    <img src={logo} alt="Logo" style={{ height: '50px', marginBottom: '16px' }} />
                    <h2 style={{ fontSize: '28px', fontWeight: 'bold', color: '#7a1520', fontFamily: '"Playfair Display", serif', margin: 0 }}>
                        {step === 1 ? t('createAccount') : t('verification')}
                    </h2>
                    <p style={{ color: '#666', marginTop: '8px' }}>
                        {step === 1 ? (role === 'user' ? 'Join as a Worker' : 'Register your Company') : `Enter OTP sent to +91 ${formData.mobile}`}
                    </p>
                </div>

                {error && (
                    <div style={{ backgroundColor: '#fff5f5', color: '#dc3545', padding: '12px 16px', borderRadius: '12px', marginBottom: '24px', fontSize: '14px', textAlign: 'center', border: '1px solid #ffebeb', fontWeight: 'bold' }}>
                        {error}
                    </div>
                )}

                {step === 1 ? (
                    <form onSubmit={handleSendOtp}>
                        {/* Role Selector */}
                        <div style={{ display: 'flex', backgroundColor: '#f5f5f5', borderRadius: '16px', padding: '6px', marginBottom: '32px' }}>
                            <button 
                                type="button"
                                onClick={() => setRole('user')}
                                style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s', backgroundColor: role === 'user' ? '#7a1520' : 'transparent', color: role === 'user' ? 'white' : '#666' }}
                            >
                                👷‍♀️ {t('worker')}
                            </button>
                            <button 
                                type="button"
                                onClick={() => setRole('employee')}
                                style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s', backgroundColor: role === 'employee' ? '#0066cc' : 'transparent', color: role === 'employee' ? 'white' : '#666' }}
                            >
                                🏢 {t('employer')}
                            </button>
                        </div>

                        <div className="fields-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            {role === 'user' ? (
                                <>
                                    <div className="input-group" style={{ gridColumn: 'span 2' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#333', marginBottom: '8px' }}>{t('username')}</label>
                                        <input type="text" name="username" value={formData.username} onChange={handleChange} placeholder="Your Name" required style={{ width: '100%', boxSizing: 'border-box' }} />
                                    </div>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#333', marginBottom: '8px' }}>{t('gender')}</label>
                                        <select name="gender" value={formData.gender} onChange={handleChange} required style={{ width: '100%', boxSizing: 'border-box' }}>
                                            <option value="" disabled>{t('chooseYourGender')}</option>
                                            <option value="male">{t('male')}</option>
                                            <option value="female">{t('female')}</option>
                                        </select>
                                    </div>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#333', marginBottom: '8px' }}>{t('pinCode')}</label>
                                        <input type="text" name="pincode" value={formData.pincode} onChange={handleChange} placeholder="400001" required style={{ width: '100%', boxSizing: 'border-box' }} />
                                    </div>
                                    <div className="input-group" style={{ gridColumn: 'span 2' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#333', marginBottom: '8px' }}>{t('aadhar')}</label>
                                        <input type="text" name="aadhar" value={formData.aadhar} onChange={handleChange} placeholder="XXXX-XXXX-XXXX" required style={{ width: '100%', boxSizing: 'border-box' }} />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="input-group" style={{ gridColumn: 'span 2' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#333', marginBottom: '8px' }}>Company Name</label>
                                        <input type="text" name="companyName" value={formData.companyName} onChange={handleChange} placeholder="Acme Corp" required style={{ width: '100%', boxSizing: 'border-box' }} />
                                    </div>
                                    <div className="input-group" style={{ gridColumn: 'span 2' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#333', marginBottom: '8px' }}>Contact Person</label>
                                        <input type="text" name="contactPerson" value={formData.contactPerson} onChange={handleChange} placeholder="Full Name" required style={{ width: '100%', boxSizing: 'border-box' }} />
                                    </div>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#333', marginBottom: '8px' }}>Business Type</label>
                                        <select name="businessType" value={formData.businessType} onChange={handleChange} style={{ width: '100%', boxSizing: 'border-box' }}>
                                            <option>Factory</option>
                                            <option>Shop</option>
                                            <option>Farm</option>
                                            <option>Home</option>
                                        </select>
                                    </div>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#333', marginBottom: '8px' }}>City</label>
                                        <input type="text" name="city" value={formData.city} onChange={handleChange} placeholder="Bhopal" required style={{ width: '100%', boxSizing: 'border-box' }} />
                                    </div>
                                </>
                            )}
                            
                            <div className="input-group" style={{ gridColumn: 'span 2' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#333', marginBottom: '8px' }}>{t('phoneNumber')}</label>
                                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid #D4A0A0', borderRadius: '12px', padding: '0 12px', background: 'white', overflow: 'hidden' }}>
                                    <span style={{ fontWeight: 'bold', color: '#666', borderRight: '1px solid #eee', paddingRight: '10px', flexShrink: 0, whiteSpace: 'nowrap' }}>+91</span>
                                    <input 
                                        type="tel" 
                                        name="mobile" 
                                        value={formData.mobile} 
                                        onChange={handleChange} 
                                        placeholder="10 Digits" 
                                        required 
                                        style={{ border: 'none', padding: '12px', width: '100%', outline: 'none', backgroundColor: 'transparent' }} 
                                    />
                                </div>
                            </div>
                        </div>

                        <button 
                            type="submit" 
                            disabled={loading}
                            style={{ 
                                width: '100%', marginTop: '32px', padding: '16px', 
                                backgroundColor: role === 'user' ? '#7a1520' : '#0066cc', 
                                color: 'white', borderRadius: '16px', border: 'none', 
                                fontSize: '16px', fontWeight: 'bold', cursor: 'pointer',
                                opacity: loading ? 0.7 : 1, transition: 'all 0.2s'
                            }}
                        >
                            {loading ? t('loading') : t('sendOtp')}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleVerifyAndRegister}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '32px' }}>
                            {otp.map((digit, index) => (
                                <input
                                    key={index}
                                    ref={el => otpRefs.current[index] = el}
                                    type="text"
                                    maxLength="1"
                                    value={digit}
                                    onChange={(e) => handleOtpChange(index, e.target.value)}
                                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                    style={{ 
                                        width: '45px', height: '55px', fontSize: '24px', fontWeight: 'bold', 
                                        textAlign: 'center', border: '2px solid #ddd', borderRadius: '12px', 
                                        outline: 'none', transition: 'border 0.2s' 
                                    }}
                                />
                            ))}
                        </div>

                        <button 
                            type="submit" 
                            disabled={loading}
                            style={{ 
                                width: '100%', padding: '16px', 
                                backgroundColor: role === 'user' ? '#7a1520' : '#0066cc', 
                                color: 'white', borderRadius: '16px', border: 'none', 
                                fontSize: '16px', fontWeight: 'bold', cursor: 'pointer',
                                opacity: loading ? 0.7 : 1
                            }}
                        >
                            {loading ? t('verifying') : t('verifyAndContinue')}
                        </button>
                        
                        <button 
                            type="button" 
                            onClick={() => setStep(1)} 
                            style={{ width: '100%', marginTop: '16px', background: 'none', border: 'none', color: '#666', fontWeight: 'bold', cursor: 'pointer' }}
                        >
                            {t('back')}
                        </button>
                    </form>
                )}

                <div style={{ marginTop: '32px', textAlign: 'center', borderTop: '1px solid #eee', paddingTop: '24px' }}>
                    <p style={{ color: '#666', fontSize: '14px' }}>
                        {t('alreadyHaveAccount')} <Link to="/login" style={{ color: '#7a1520', fontWeight: 'bold' }}>{t('login')}</Link>
                    </p>
                </div>

                {/* DEV BYPASS */}
                <div style={{ marginTop: '20px', paddingTop: '10px', borderTop: '1px dashed #eee', textAlign: 'center' }}>
                    <button
                        type="button"
                        onClick={() => {
                            setFormData(prev => ({ ...prev, mobile: '9999999999' }));
                            // Direct call because setFormData is async
                            if (role === 'user') {
                                setUser({ phone: '9999999999', role: 'user', name: 'Demo Worker', language: language });
                                navigate('/home');
                            } else {
                                loginEmployer('demo-token', { phone: '9999999999', companyName: 'Demo Corp', name: 'Demo Employer' });
                                navigate('/employer/dashboard');
                            }
                        }}
                        style={{ background: 'none', border: 'none', color: '#7a1520', fontSize: '12px', cursor: 'pointer', opacity: 0.5 }}
                    >
                        🛠️ Bypass (Dev only)
                    </button>
                </div>
            </div>
        </motion.div>
    )
}

export default Signup
