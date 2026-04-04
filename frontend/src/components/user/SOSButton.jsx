import React, { useState, useEffect, useContext } from 'react';
import { useUser } from '../../context/UserContext';
import { EmployerAuthContext } from '../../context/EmployerAuthContext';

const SOSButton = () => {
  const { user } = useUser();
  const { employer } = useContext(EmployerAuthContext);
  
  // Determine active identity
  const activeUser = user?.phone ? user : (employer?.phone ? { ...employer, name: employer.companyName || employer.name } : null);

  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let timer;
    if (success && countdown > 0) {
      timer = setInterval(() => setCountdown((prev) => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [success, countdown]);

  const handleSOSConfirm = async () => {
    if (!activeUser) {
      alert("Please login to use SOS");
      setShowConfirm(false);
      return;
    }

    setLoading(true);
    setOffline(false);
    
    // 1. Get GPS
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
          const response = await fetch(`${API_URL}/api/sos_alert`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userPhone: activeUser.phone,
              name: activeUser.name || 'User',
              lat: position.coords.latitude,
              lng: position.coords.longitude
            }),
          });

          const data = await response.json();
          if (data.success) {
            setSuccess(true);
            setShowConfirm(false);
          } else {
            throw new Error(data.error);
          }
        } catch (err) {
          console.error('SOS Trigger Error:', err);
          setOffline(true);
        } finally {
          setLoading(false);
        }
      },
      async (err) => {
        // Fallback if GPS fails
        try {
          const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
          await fetch(`${API_URL}/api/sos_alert`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userPhone: activeUser.phone,
              name: activeUser.name || 'User'
            }),
          });
          setSuccess(true);
          setShowConfirm(false);
        } catch (e) {
          setOffline(true);
        }
        setLoading(false);
      }
    );
  };

  if (!activeUser) return null; // Don't show if not logged in

  if (success) {
    return (
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: '#7a1520', color: 'white', zIndex: 10001,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '20px'
      }}>
        <div style={{ fontSize: '100px', marginBottom: '20px' }}>🚨</div>
        <h1 style={{ fontSize: '32px', marginBottom: '16px' }}>Help is on the way!</h1>
        <p style={{ fontSize: '18px', marginBottom: '32px' }}>शांत रहें। Help आ रही है।</p>
        
        <div style={{ fontSize: '48px', fontWeight: 'bold', marginBottom: '40px' }}>{countdown}s</div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', maxWidth: '300px' }}>
          <a href="tel:181" style={{ backgroundColor: 'white', color: '#7a1520', padding: '16px', borderRadius: '12px', textDecoration: 'none', fontWeight: 'bold' }}>📞 Women's Helpline (181)</a>
          <a href="tel:100" style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white', padding: '16px', borderRadius: '12px', textDecoration: 'none', fontWeight: 'bold', border: '1px solid white' }}>📞 Police (100)</a>
          <button onClick={() => setSuccess(false)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', marginTop: '20px', textDecoration: 'underline' }}>I am safe now, dismiss</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 9999 }}>
        <button 
          onClick={() => setShowConfirm(true)}
          style={{
            width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#7a1520', color: 'white', border: '4px solid #fceee5', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 10px 30px rgba(122,21,32,0.3)', animation: 'pulse-sos 2s infinite'
          }}
        >
          SOS
        </button>
      </div>

      {showConfirm && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 10000, 
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{ backgroundColor: 'white', padding: '32px 24px', borderRadius: '24px', width: '90%', maxWidth: '400px', textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🚨</div>
            <h2 style={{ color: '#7a1520', marginBottom: '8px' }}>क्या आपको सच में मदद चाहिए?</h2>
            <p style={{ color: '#666', marginBottom: '24px' }}>Do you really need help?</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button 
                onClick={handleSOSConfirm}
                disabled={loading}
                style={{ width: '100%', padding: '18px', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '16px', fontWeight: 'bold', fontSize: '16px' }}
              >
                {loading ? "Help call हो रही है..." : "हाँ, मदद चाहिए (Trigger Call)"}
              </button>
              
              <button 
                onClick={() => { setShowConfirm(false); navigate('/sos/voice'); }}
                style={{ width: '100%', padding: '18px', backgroundColor: 'white', color: '#7a1520', border: '2px solid #7a1520', borderRadius: '16px', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer' }}
              >
                🎙️ आवाज़ साथी (Live Audio SOS)
              </button>

              <button 
                onClick={() => { setShowConfirm(false); setOffline(false); }}
                style={{ width: '100%', padding: '16px', backgroundColor: '#eee', color: '#666', border: 'none', borderRadius: '16px', fontWeight: 'bold' }}
              >
                नहीं, cancel
              </button>
            </div>

            {offline && (
              <div style={{ marginTop: '20px', color: '#dc3545' }}>
                <p style={{ fontWeight: 'bold' }}>Call नहीं हो सका। ML service ऑफलाइन है।</p>
                <a href="tel:100" style={{ display: 'block', padding: '12px', backgroundColor: '#dc3545', color: 'white', borderRadius: '12px', textDecoration: 'none', fontWeight: 'bold', marginTop: '8px' }}>📞 100 पर Call करें</a>
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse-sos {
          0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(122,21,32,0.7); }
          50% { transform: scale(1.05); box-shadow: 0 0 0 15px rgba(122,21,32,0); }
          100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(122,21,32,0); }
        }
      `}</style>
    </>
  );
};

export default SOSButton;
