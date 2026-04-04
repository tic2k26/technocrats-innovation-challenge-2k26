import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import { useLanguage } from '../../hooks/useLanguage';
import LanguageToggle from './LanguageToggle';
import HelplineModal from './HelplineModal';
import { NotificationBell } from './NotificationManager';
import { MOCK_NOTIFICATIONS } from '../../data/mockData';
import { motion, AnimatePresence } from 'framer-motion';

const TopNavbar = () => {
  const { user, logout } = useUser();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [isHelplineOpen, setIsHelplineOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);

  const lang = user?.language || 'hi';
  
  // Hide on auth/onboarding pages
  const hidePaths = ['/', '/otp', '/onboarding'];
  if (hidePaths.includes(location.pathname)) return null;

  const handleLogout = () => {
    logout();
    localStorage.removeItem('rozgar_lang');
    navigate('/');
  };

  const menuItems = [
    { label: t('home'), path: '/home', icon: '🏠' },
    { label: t('myApps'), path: '/applications', icon: '📝' },
    { label: t('schemesTitle'), path: '/schemes', icon: '🏛️' },
    { label: t('learnGrow'), path: '/tutorials', icon: '📖' },
    { label: t('profile'), path: '/profile', icon: '🪔' },
  ];

  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <>
      <div 
        style={{
          position: 'sticky', top: 0, left: 0, right: 0, height: '70px',
          backgroundColor: 'rgba(253, 251, 247, 0.85)', backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(195, 141, 48, 0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 20px', zIndex: 1000, boxShadow: '0 4px 20px rgba(0,0,0,0.04)'
        }}
      >
        {/* Left: Logo & Hamburger for Mobile */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <motion.button 
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            style={{ background: 'rgba(195, 141, 48, 0.1)', border: '1px solid rgba(195,141,48,0.2)', borderRadius: '12px', width: '38px', height: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', cursor: 'pointer', color: '#7A1B22', padding: 0 }}
          >
            ☰
          </motion.button>
          <div 
            onClick={() => navigate('/home')}
            style={{ fontSize: '20px', fontWeight: '900', color: '#7A1B22', cursor: 'pointer', fontFamily: '"Playfair Display", serif', whiteSpace: 'nowrap', textShadow: '0 1px 2px rgba(122,27,34,0.1)' }}
          >
            रोज़गार साथी
          </div>
        </div>

        {/* Right: Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <NotificationBell 
            count={unreadCount} 
            isOpen={isNotificationsOpen} 
            notifications={notifications}
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)} 
          />

          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsHelplineOpen(true)}
            style={{ background: 'linear-gradient(135deg, #7A1B22 0%, #A5212E 100%)', boxShadow: '0 4px 8px rgba(122,27,34,0.2)', color: 'white', border: '1px solid rgba(212,175,55,0.4)', borderRadius: '14px', width: '36px', height: '36px', cursor: 'pointer', fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            🆘
          </motion.button>

          {/* User Profile Trigger */}
          <div style={{ position: 'relative' }}>
            <motion.div 
              whileTap={{ scale: 0.9 }}
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              style={{ width: '36px', height: '36px', borderRadius: '14px', background: 'linear-gradient(135deg, #C38D30 0%, #D4AF37 100%)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', border: '2px solid white', boxShadow: '0 4px 8px rgba(195,141,48,0.25)' }}
            >
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </motion.div>

            <AnimatePresence>
              {isProfileOpen && (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  style={{
                    position: 'absolute', top: '50px', right: '0', 
                    width: '180px', backgroundColor: 'rgba(253, 251, 247, 0.95)', backdropFilter: 'blur(16px)',
                    borderRadius: '16px', boxShadow: '0 16px 40px rgba(0,0,0,0.12)',
                    padding: '8px', zIndex: 10001, border: '1px solid rgba(195,141,48,0.2)'
                  }}>
                  <button onClick={() => { navigate('/profile'); setIsProfileOpen(false); }} style={{ width: '100%', padding: '12px', textAlign: 'left', background: 'none', border: 'none', fontSize: '14px', cursor: 'pointer', color: '#2C1E16', fontWeight: 'bold', borderRadius: '10px', transition: 'background 0.2s' }}>🪔 Profile</button>
                  <button onClick={handleLogout} style={{ width: '100%', padding: '12px', textAlign: 'left', background: 'rgba(122,27,34,0.05)', border: 'none', fontSize: '14px', cursor: 'pointer', color: '#7A1B22', fontWeight: 'bold', borderRadius: '10px', marginTop: '4px' }}>🚪 Logout</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Mobile Drawer (Menu Overlay) */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMenuOpen(false)}
            style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(44, 30, 22, 0.6)', backdropFilter: 'blur(4px)', zIndex: 10002 }}
          >
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: "spring", bounce: 0, duration: 0.4 }}
              onClick={e => e.stopPropagation()}
              style={{ width: '300px', height: '100%', backgroundColor: '#F9F6F0', padding: '40px 24px', boxShadow: '4px 0 24px rgba(0,0,0,0.2)', borderRight: '1px solid rgba(212,175,55,0.4)', display: 'flex', flexDirection: 'column' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <h2 style={{ color: '#7A1B22', fontFamily: '"Playfair Display", serif', margin: 0, fontWeight: 900 }}>Menu</h2>
                <button onClick={() => setIsMenuOpen(false)} style={{ background: 'none', border: 'none', fontSize: '24px', color: '#A37B45', cursor: 'pointer' }}>✕</button>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {menuItems.map(item => (
                  <Link 
                    key={item.path} 
                    to={item.path} 
                    onClick={() => setIsMenuOpen(false)}
                    style={{ textDecoration: 'none', color: '#2C1E16', fontSize: '16px', fontWeight: '800', padding: '16px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '12px', background: location.pathname === item.path ? 'rgba(195,141,48,0.1)' : 'transparent', border: location.pathname === item.path ? '1px solid rgba(195,141,48,0.2)' : '1px solid transparent', transition: 'all 0.2s' }}
                  >
                    <span>{item.icon}</span> {item.label}
                  </Link>
                ))}
              </div>
              
              <div style={{ marginTop: '32px', borderTop: '1px solid rgba(195,141,48,0.2)', paddingTop: '24px' }}>
                <LanguageToggle />
              </div>
              
              <motion.button 
                whileTap={{ scale: 0.95 }}
                onClick={handleLogout}
                style={{ marginTop: 'auto', padding: '18px', background: 'linear-gradient(135deg, #7A1B22 0%, #A5212E 100%)', color: 'white', border: '1px solid rgba(212,175,55,0.4)', borderRadius: '16px', fontWeight: 'bold', fontSize: '16px', width: '100%', boxShadow: '0 8px 16px rgba(122,27,34,0.2)' }}
              >
                Logout
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <HelplineModal 
        isOpen={isHelplineOpen} 
        onClose={() => setIsHelplineOpen(false)} 
        lang={lang} 
      />
    </>
  );
};

export default TopNavbar;
