import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate, useLocation } from 'react-router-dom'
import { pageVariants, cardContainerVariants, cardVariants } from '../../animations/variants'
import { useLanguage } from '../../hooks/useLanguage.js'
import '../../styles/auth.scss'

const Verification = () => {
    const { t } = useLanguage()
    const [code, setCode] = useState(['', '', '', ''])
    const navigate = useNavigate()
    const location = useLocation()
    const role = location.state?.role || 'user'

    const handleChange = (index, value) => {
        if (isNaN(value)) return
        const newCode = [...code]
        newCode[index] = value.substring(value.length - 1)
        setCode(newCode)

        // Auto-focus next input
        if (value && index < 3) {
            document.getElementById(`code-${index + 1}`).focus()
        }
    }

    const handleKeyDown = (index, e) => {
        if (e.key === 'Backspace' && !code[index] && index > 0) {
            document.getElementById(`code-${index - 1}`).focus()
        }
    }

    const handleSubmit = (e) => {
        e.preventDefault()
        console.log('Verifying code:', code.join(''))
        if (role === 'employee') {
            navigate('/employee/dashboard')
        } else {
            navigate('/user/dashboard')
        }
    }

    const MotionMain = motion.main

    return (
        <MotionMain
            className="auth-page"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
        >
            <div className="bg-orb orb-1" />
            <div className="bg-orb orb-2" />

            <div className="auth-card verification-card">
                <div className="card-body">
                    <div className="form-header">
                        <h2>{t('verification')}</h2>
                        <p style={{ textAlign: 'center', color: '#666', marginTop: '10px' }}>
                            {t('enterTheCode')}
                        </p>
                    </div>

                    <motion.form 
                        className="auth-form" 
                        onSubmit={handleSubmit}
                        variants={cardContainerVariants}
                        initial="initial"
                        animate="animate"
                    >
                        <div className="verification-grid" style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginBottom: '20px' }}>
                            {code.map((digit, idx) => (
                                <motion.input
                                    key={idx}
                                    id={`code-${idx}`}
                                    type="text"
                                    inputMode="numeric"
                                    maxLength="1"
                                    value={digit}
                                    onChange={(e) => handleChange(idx, e.target.value)}
                                    onKeyDown={(e) => handleKeyDown(idx, e)}
                                    variants={cardVariants}
                                    whileHover={{ scale: 1.05 }}
                                    whileFocus={{ scale: 1.08, boxShadow: '0 0 0 4px rgba(122, 21, 32, 0.1)' }}
                                    style={{
                                        width: '60px',
                                        height: '70px',
                                        fontSize: '28px',
                                        fontWeight: '700',
                                        textAlign: 'center',
                                        borderRadius: '12px',
                                        border: '2px solid #ddd',
                                        background: 'white',
                                        fontFamily: 'inherit',
                                        transition: 'all 0.2s ease',
                                        cursor: 'text'
                                    }}
                                />
                            ))}
                        </div>

                        <motion.button 
                            type="submit" 
                            className="submit-btn full-width"
                            variants={cardVariants}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                        >
                            {t('verifyAndContinue')}
                        </motion.button>
                    </motion.form>

                    <div className="links">
                        <p>{t('didNotReceive')} <a href="#" onClick={(e) => e.preventDefault()}>{t('resendCode')}</a></p>
                        <button onClick={() => navigate('/signup')} style={{ background: 'none', border: 'none', color: '#7a1520', fontWeight: '600', cursor: 'pointer', fontFamily: 'inherit' }}>
                            {t('backToSignUp')}
                        </button>
                    </div>
                </div>
            </div>
        </MotionMain>
    )
}

export default Verification
