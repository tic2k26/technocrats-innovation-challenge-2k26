import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import { useLanguage } from '../../hooks/useLanguage';
import * as api from '../../utils/api';

const ApplicationTracker = () => {
  const { user } = useUser();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchApps = async () => {
      if (!user?.phone) {
        setLoading(false); // Bug fix: must set loading=false even when no phone
        return;
      }
      try {
        const data = await api.getUserApplications(user.phone);
        // Bug fix: guard against non-array responses (e.g. {error: "..."})
        setApplications(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("App fetch failed", err);
        setApplications([]);
      } finally {
        setLoading(false);
      }
    };
    fetchApps();
  }, [user?.phone]);

  const getStatusColor = (status) => {
    switch(status) {
      case 'Applied':      return '#54a0ff';
      case 'Shortlisted':  return '#ff9f43';
      case 'Hired':        return '#1dd1a1';
      case 'Not Selected': return '#ff6b6b';
      default:             return '#8395a7';
    }
  };

  const getStatusLabel = (status) => {
    switch(status) {
      case 'Applied':      return t('applied');
      case 'Shortlisted':  return t('shortlisted');
      case 'Hired':        return t('hired');
      case 'Not Selected': return t('notSelected');
      default:             return t('applied');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#f2e8da',
      padding: '24px',
      fontFamily: '"DM Sans", sans-serif',
      paddingBottom: '80px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
        <button onClick={() => navigate(-1)} style={{ background: '#fceee5', border: '1px solid #7a1520', color: '#7a1520', width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '18px' }}>←</button>
        <h2 style={{ color: '#7a1520', fontFamily: '"Playfair Display", serif', margin: '0 0 0 16px' }}>{t('myApps')}</h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {loading ? (
          [1,2,3].map(i => (
            <div key={i} style={{ height: '90px', borderRadius: '20px', background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
          ))
        ) : applications.length > 0 ? (
          applications.map((app, idx) => (
            <div key={app._id || idx} style={{ backgroundColor: 'white', borderRadius: '20px', padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', border: '1px solid #eee' }}>
              <div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '16px', color: '#7a1520' }}>{app.jobTitle || t('home')}</h4>
                <p style={{ margin: '0 0 8px 0', fontSize: '12px', color: '#666' }}>{app.company || app.companyName || ''}</p>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span style={{ fontSize: '10px', color: '#999' }}>📅 {app.appliedDate || app.createdAt?.split('T')[0] || t('recently')}</span>
                  {app.method && <span style={{ fontSize: '10px', color: '#28a745', fontWeight: 'bold' }}>{t('via')} {app.method}</span>}
                </div>
              </div>
              <div style={{
                backgroundColor: getStatusColor(app.status) + '15',
                color: getStatusColor(app.status),
                padding: '6px 12px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: 'bold',
                border: `1px solid ${getStatusColor(app.status)}`
              }}>
                {getStatusLabel(app.status)}
              </div>
            </div>
          ))
        ) : (
          <div style={{ textAlign: 'center', marginTop: '40px' }}>
            <div style={{ fontSize: '64px' }}>📁</div>
            <h3 style={{ color: '#7a1520', margin: '24px 0' }}>{t('noApps')}</h3>
            <button
               onClick={() => navigate('/jobs')}
               style={{ padding: '16px 32px', backgroundColor: '#7a1520', color: 'white', border: 'none', borderRadius: '16px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              {t('findNewJobs')}
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  );
};

export default ApplicationTracker;
