import React, { useState, useEffect } from 'react';
import { MOCK_NOTIFICATIONS } from '../../data/mockData';
import { useLanguage } from '../../hooks/useLanguage';

// NotificationManager: renders nothing — just fires browser notifications
const NotificationManager = () => {
  const { language: lang } = useLanguage();

  useEffect(() => {
    if ('Notification' in window) {
      if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission();
      }
    }

    const timer = setTimeout(() => {
      if ('Notification' in window && Notification.permission === 'granted') {
        const notif = MOCK_NOTIFICATIONS[0];
        const body = lang === 'hi' ? notif.message : notif.messageEn;
        new Notification('रोज़गार साथी', { body, icon: '/favicon.ico' });
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [lang]);

  return null;
};

// NotificationBell: renders a dropdown
export const NotificationBell = ({ count, isOpen, notifications = [], onClick }) => {
  const { language: lang } = useLanguage();
  const unreadCount = count ?? notifications.filter(n => !n.read).length;

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={onClick}
        style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', position: 'relative' }}
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: '-5px', right: '-5px',
            backgroundColor: '#dc3545', color: 'white', borderRadius: '50%',
            fontSize: '10px', width: '15px', height: '15px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold'
          }}>
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div style={{
          position: 'absolute', top: '40px', right: '0', width: '280px',
          backgroundColor: 'white', borderRadius: '12px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.2)', zIndex: 10001,
          padding: '10px', border: '1px solid #eee'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #eee', paddingBottom: '8px', marginBottom: '8px' }}>
            <span style={{ fontWeight: 'bold', color: '#7a1520' }}>Notifications</span>
          </div>
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {notifications.length > 0 ? notifications.map(notif => (
              <div key={notif.id} style={{ padding: '10px', borderBottom: '1px solid #f5f5f5', backgroundColor: notif.read ? 'white' : '#fdf7f0' }}>
                <p style={{ margin: 0, fontSize: '14px', color: '#333', fontWeight: notif.read ? 'normal' : 'bold' }}>
                  {lang === 'hi' ? notif.message : (notif.messageEn || notif.message)}
                </p>
                <span style={{ fontSize: '10px', color: '#888' }}>{notif.time}</span>
              </div>
            )) : (
              <p style={{ textAlign: 'center', color: '#aaa', fontSize: '13px', padding: '16px 0' }}>No notifications</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationManager;
