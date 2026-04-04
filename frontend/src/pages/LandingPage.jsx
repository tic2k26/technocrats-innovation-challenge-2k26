import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useLanguage } from '../hooks/useLanguage';

export default function LandingPage() {
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage();

  const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.2 } } };
  const itemVariants = { hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1, transition: { duration: 0.6, ease: "easeOut" } } };

  return (
    <div style={{ fontFamily: '"DM Sans", sans-serif', width: '100%', minHeight: '100vh', backgroundColor: '#f2e8da', margin: 0, padding: 0, overflowX: 'hidden' }}>
      
      {/* SECTION 1 - Navbar */}
      <motion.nav 
        initial={{ y: -50, opacity: 0 }} 
        animate={{ y: 0, opacity: 1 }} 
        transition={{ duration: 0.5 }}
        style={{ width: '100%', height: '72px', backgroundColor: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 32px', boxSizing: 'border-box', boxShadow: '0 4px 30px rgba(0,0,0,0.05)', position: 'sticky', top: 0, zIndex: 100 }}
      >
        <div style={{ fontFamily: '"Playfair Display", serif', fontSize: '26px', fontWeight: '900', color: '#7a1520', letterSpacing: '-0.5px' }}>
          रोज़गार साथी<span style={{color: '#f1c40f'}}>.</span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {[
            { id: 'hi', label: 'हिंदी' },
            { id: 'en', label: 'English' },
            { id: 'mr', label: 'मराठी' },
            { id: 'te', label: 'తెలుగు' },
            { id: 'gu', label: 'ગુજરાતી' }
          ].map(l => (
            <motion.button 
              whileHover={{ scale: 1.05 }} 
              whileTap={{ scale: 0.95 }} 
              key={l.id} 
              onClick={() => changeLanguage(l.id)} 
              style={{ 
                padding: '6px 12px', 
                borderRadius: '20px', 
                border: '1.5px solid #7a1520', 
                backgroundColor: language === l.id ? '#7a1520' : 'transparent', 
                color: language === l.id ? 'white' : '#7a1520', 
                cursor: 'pointer', 
                fontWeight: '700', 
                fontSize: '12px', 
                transition: 'all 0.2s' 
              }}
            >
              {l.label}
            </motion.button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => navigate('/login')} style={{ border: '2px solid #7a1520', backgroundColor: 'transparent', color: '#7a1520', padding: '10px 20px', borderRadius: '12px', fontWeight: '700', cursor: 'pointer', fontSize: '15px' }}>{t('login')}</motion.button>
          <motion.button whileHover={{ scale: 1.05, boxShadow: "0 10px 20px rgba(122,21,32,0.3)" }} whileTap={{ scale: 0.95 }} onClick={() => navigate('/signup')} style={{ border: 'none', backgroundColor: '#7a1520', color: 'white', padding: '10px 20px', borderRadius: '12px', fontWeight: '700', cursor: 'pointer', fontSize: '15px' }}>{t('signupTitle') || 'Sign Up'}</motion.button>
        </div>
      </motion.nav>

      {/* SECTION 2 - Hero */}
      <motion.section 
        variants={containerVariants} initial="hidden" animate="visible"
        style={{ width: '100%', minHeight: '90vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '80px 20px', boxSizing: 'border-box', position: 'relative' }}
      >
        {/* Decorative Orbs */}
        <div style={{ position: 'absolute', top: '10%', left: '5%', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(122,21,32,0.1) 0%, rgba(242,232,218,0) 70%)', borderRadius: '50%', zIndex: 0 }} />
        <div style={{ position: 'absolute', bottom: '10%', right: '5%', width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(241,196,15,0.1) 0%, rgba(242,232,218,0) 70%)', borderRadius: '50%', zIndex: 0 }} />

        <motion.div variants={itemVariants} style={{ padding: '8px 20px', backgroundColor: 'rgba(122,21,32,0.08)', color: '#7a1520', borderRadius: '30px', fontWeight: '700', fontSize: '14px', marginBottom: '32px', border: '1px solid rgba(122,21,32,0.15)', zIndex: 1, backdropFilter: 'blur(5px)' }}>
          🇮🇳 India's #1 Job Platform for Women Workers
        </motion.div>
        
        <motion.h1 variants={itemVariants} style={{ fontFamily: '"Playfair Display", serif', fontSize: '84px', margin: '0 0 24px 0', color: '#1a1a1a', whiteSpace: 'pre-line', lineHeight: '1.05', letterSpacing: '-2px', zIndex: 1 }}>
          {t('welcome')}<br/>
          <span style={{ color: '#7a1520' }}>Rozgar Sathi</span>
        </motion.h1>
        
        <motion.p variants={itemVariants} style={{ fontSize: '20px', color: '#555', maxWidth: '540px', margin: '0 auto 48px auto', lineHeight: '1.6', zIndex: 1, fontWeight: '500' }}>
          {t('createAccountDescription')}
        </motion.p>
        
        <motion.div variants={itemVariants} style={{ display: 'flex', gap: '20px', marginBottom: '80px', zIndex: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
          <motion.button whileHover={{ scale: 1.05, y: -2, boxShadow: "0 15px 30px rgba(122,21,32,0.4)" }} whileTap={{ scale: 0.95 }} onClick={() => navigate('/signup')} style={{ backgroundColor: '#7a1520', color: 'white', padding: '18px 40px', borderRadius: '16px', border: 'none', fontWeight: '800', fontSize: '18px', cursor: 'pointer', transition: 'box-shadow 0.2s', backgroundImage: 'linear-gradient(135deg, #8B1A1A 0%, #5a1111 100%)' }}>
            {t('next')}
          </motion.button>
          <motion.button whileHover={{ scale: 1.05, y: -2, backgroundColor: "rgba(122,21,32,0.05)" }} whileTap={{ scale: 0.95 }} onClick={() => navigate('/login')} style={{ backgroundColor: 'white', color: '#7a1520', border: '2px solid #7a1520', padding: '18px 40px', borderRadius: '16px', fontWeight: '800', fontSize: '18px', cursor: 'pointer', transition: 'all 0.2s' }}>
            {t('login')}
          </motion.button>
        </motion.div>
        
        <motion.div variants={itemVariants} style={{ display: 'flex', gap: '48px', color: '#888', fontWeight: '600', zIndex: 1, backgroundColor: 'white', padding: '30px 60px', borderRadius: '24px', boxShadow: '0 20px 40px rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.05)', flexWrap: 'wrap', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}><span style={{color: '#7a1520', fontSize: '36px', fontWeight: '900', display: 'block', marginBottom: '4px'}}>10k+</span> Women Empowered</div>
          <div style={{ width: '1px', backgroundColor: '#eee', display: 'none' /* hidden on mobile wrap */ }}></div>
          <div style={{ textAlign: 'center' }}><span style={{color: '#7a1520', fontSize: '36px', fontWeight: '900', display: 'block', marginBottom: '4px'}}>500+</span> Jobs Listed</div>
          <div style={{ width: '1px', backgroundColor: '#eee', display: 'none' }}></div>
          <div style={{ textAlign: 'center' }}><span style={{color: '#7a1520', fontSize: '36px', fontWeight: '900', display: 'block', marginBottom: '4px'}}>50+</span> Cities</div>
        </motion.div>
      </motion.section>

      {/* SECTION - Our Mission */}
      <section style={{ backgroundColor: 'white', padding: '100px 24px', width: '100%', boxSizing: 'border-box', position: 'relative' }}>
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '42px', color: '#1a1a1a', marginBottom: '32px' }}>Our <span style={{ color: '#7a1520' }}>Mission</span></h2>
          <p style={{ fontSize: '22px', color: '#555', lineHeight: '1.8', margin: 0, fontWeight: '400' }}>
            Rozgar Sathi is a digital initiative dedicated to empowering India's informal women workforce. By bridging the gap between local verified opportunities and skilled workers, we aim to provide safe, reliable, and fair livelihood opportunities at their fingertips.
          </p>
        </motion.div>
      </section>

      {/* SECTION 3 - Features */}
      <section style={{ backgroundColor: '#fcfaf8', padding: '100px 24px', width: '100%', boxSizing: 'border-box', borderTop: '1px solid #f0e8df', borderBottom: '1px solid #f0e8df' }}>
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '42px', color: '#1a1a1a', marginBottom: '64px', textAlign: 'center' }}>Why choose <span style={{ color: '#7a1520' }}>Rozgar Sathi</span>?</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px' }}>
            {[
              { icon: '💼', title: 'Nearby Jobs', desc: 'GPS sorted verified jobs matched to your skills.' },
              { icon: '🤖', title: 'AI Resume', desc: 'Generate a professional resume in 30 seconds using AI.' },
              { icon: '🚨', title: 'SOS Safety', desc: 'Real Twilio voice call safety alerts in an emergency.' }
            ].map((f, i) => (
              <motion.div whileHover={{ y: -10, boxShadow: '0 20px 40px rgba(122,21,32,0.1)' }} key={i} style={{ backgroundColor: 'white', borderRadius: '24px', padding: '40px', textAlign: 'left', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.05)', transition: 'all 0.3s' }}>
                <div style={{ fontSize: '56px', marginBottom: '24px', background: '#fff0f0', width: '80px', height: '80px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{f.icon}</div>
                <h3 style={{ fontSize: '24px', fontWeight: '800', color: '#1a1a1a', marginBottom: '12px' }}>{f.title}</h3>
                <p style={{ fontSize: '16px', color: '#666', margin: 0, lineHeight: '1.6' }}>{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* SECTION 4 - How it works */}
      <section style={{ padding: '100px 24px', width: '100%', boxSizing: 'border-box', textAlign: 'center', backgroundColor: 'white' }}>
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
          <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '42px', color: '#1a1a1a', marginBottom: '64px' }}>How it Works</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', justifyContent: 'center', alignItems: 'center', maxWidth: '900px', margin: '0 auto' }}>
            <div style={{ flex: 1, minWidth: '200px', padding: '32px', backgroundColor: '#fcfaf8', borderRadius: '24px' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>📱</div>
              <div style={{ fontSize: '20px', fontWeight: '800', color: '#333' }}>Register</div>
            </div>
            <div style={{ color: '#7a1520', fontSize: '32px', fontWeight: 'bold' }}>→</div>
            <div style={{ flex: 1, minWidth: '200px', padding: '32px', backgroundColor: '#fcfaf8', borderRadius: '24px' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🗺️</div>
              <div style={{ fontSize: '20px', fontWeight: '800', color: '#333' }}>Find Job</div>
            </div>
            <div style={{ color: '#7a1520', fontSize: '32px', fontWeight: 'bold' }}>→</div>
            <div style={{ flex: 1, minWidth: '200px', padding: '32px', backgroundColor: '#fcfaf8', borderRadius: '24px', border: '2px solid #7a1520' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
              <div style={{ fontSize: '20px', fontWeight: '800', color: '#7a1520' }}>Apply</div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* SECTION 5 - Footer */}
      <footer style={{ backgroundColor: '#1a1a1a', padding: '60px 24px', textAlign: 'center', color: 'white' }}>
        <div style={{ fontFamily: '"Playfair Display", serif', fontSize: '32px', fontWeight: '900', color: 'white', marginBottom: '24px' }}>
          रोज़गार साथी<span style={{color: '#7a1520'}}>.</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '32px', fontSize: '16px', marginBottom: '32px', fontWeight: '600' }}>
          <a href="#" style={{ color: '#ccc', textDecoration: 'none' }}>About us</a>
          <a href="#" style={{ color: '#ccc', textDecoration: 'none' }}>Privacy Policy</a>
          <a href="#" style={{ color: '#ccc', textDecoration: 'none' }}>Contact Us</a>
        </div>
        <div style={{ height: '1px', width: '100%', maxWidth: '400px', backgroundColor: '#333', margin: '0 auto 32px auto' }}></div>
        <p style={{ color: '#888', margin: 0, fontSize: '15px' }}>
          © 2026 Rozgar Sathi | Empowering India's Women Workers
        </p>
      </footer>
    </div>
  );
}
