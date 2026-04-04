import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '../../hooks/useLanguage';
import { motion } from 'framer-motion';

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();

  const tabs = [
    { path: '/home', icon: '🏠', label: 'होम' },
    { path: '/jobs', icon: '💼', label: 'जॉब्स' },
    { path: '/profile', icon: '🪔', label: 'प्रोफाइल' }, // Traditional touch
    { path: '/applications', icon: '📝', label: 'Applied' },
    { path: '/schemes', icon: '🏛️', label: 'योजनाएं' },
  ];

  return (
    <nav style={{
      position: 'fixed', bottom: 16, left: '50%',
      transform: 'translateX(-50%)',
      width: 'calc(100% - 32px)', maxWidth: 400,
      height: 70, backgroundColor: 'rgba(253, 251, 247, 0.8)',
      backdropFilter: 'blur(24px)',
      border: '1px solid rgba(195, 141, 48, 0.25)',
      borderRadius: '35px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-around',
      zIndex: 1000,
      boxShadow: '0 16px 40px rgba(122, 27, 34, 0.1), inset 0 1px 2px rgba(255, 255, 255, 1)',
      padding: '0 8px'
    }}>
      {tabs.map((tab, idx) => {
        const active = location.pathname === tab.path;
        return (
          <motion.button 
            key={tab.path}
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate(tab.path)}
            style={{
              position: 'relative',
              flex: 1, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              background: 'none', border: 'none', cursor: 'pointer',
              gap: 4, height: '100%', zIndex: 1
            }}>
            
            {/* Active Indicator Bubble */}
            {active && (
              <motion.div
                layoutId="bottomNavIndicator"
                style={{
                  position: 'absolute',
                  width: '48px', height: '48px',
                  backgroundColor: 'rgba(195, 141, 48, 0.15)',
                  borderRadius: '24px',
                  zIndex: -1,
                  boxShadow: 'inset 0 2px 4px rgba(255, 255, 255, 0.5)'
                }}
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}

            <motion.span 
              animate={{ y: active ? -4 : 0, scale: active ? 1.15 : 1 }}
              style={{ fontSize: 22, textShadow: active ? '0 2px 4px rgba(0,0,0,0.1)' : 'none' }}>
              {tab.icon}
            </motion.span>
            
            <motion.span 
              animate={{ opacity: active ? 1 : 0.7, y: active ? -2 : 0 }}
              style={{
                fontSize: 10, fontWeight: active ? 800 : 500,
                color: active ? '#7A1B22' : '#8A7B75',
                fontFamily: '"DM Sans", sans-serif'
              }}>
              {tab.label}
            </motion.span>
          </motion.button>
        );
      })}
    </nav>
  );
};

export default BottomNav;
