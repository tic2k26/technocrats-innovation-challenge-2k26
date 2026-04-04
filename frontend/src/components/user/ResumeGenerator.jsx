import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useLanguage } from '../../hooks/useLanguage';
import * as api from '../../utils/api';

const ResumeGenerator = ({ user }) => {
  const [loading, setLoading] = useState(false);
  const [resumeText, setResumeText] = useState(null);
  const [error, setError] = useState(false);
  const [langSelection, setLangSelection] = useState(user?.language || 'hi');
  const { t } = useLanguage();

  const handleGenerate = async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await api.generateResume({
        name: user?.name || "Sunita Devi",
        phone: user?.phone || "9876543210",
        skills: user?.skills || ["Silai"],
        area: user?.city || 'Bhopal, MP',
        experience: 3,
        language: langSelection
      });
      const fetched = data?.resume;
      const isBadResponse = !fetched ||
        fetched.trim() === '' ||
        fetched === 'Resume not provided.' ||
        fetched.toLowerCase().includes('technical:') ||
        fetched.toLowerCase().includes("int' object") ||
        fetched.toLowerCase().includes('attributeerror') ||
        fetched.toLowerCase().includes('traceback');
      if (isBadResponse) {
        setError(true);
        setResumeText(null);
      } else {
        setResumeText(fetched);
      }
    } catch (err) {
      setError(true);
      setResumeText(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!resumeText) return;
    const blob = new Blob([resumeText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Resume_${user?.name || "User"}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ 
      backgroundColor: '#fdf7f0', borderRadius: '24px', padding: '24px', border: '1px solid #7a1520', 
      boxShadow: '0 10px 30px rgba(0,0,0,0.05)', textAlign: 'center' 
    }}>
      <h3 style={{ color: '#7a1520', fontFamily: '"Playfair Display", serif', marginBottom: '8px' }}>✨ {t('resumeBanao')}</h3>
      
      <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginBottom: '24px', fontSize: '14px' }}>
        <label><input type="radio" checked={langSelection === 'hi'} onChange={() => setLangSelection('hi')} style={{ accentColor: '#7a1520' }} /> {t('inHindi') || 'हिंदी में'}</label>
        <label><input type="radio" checked={langSelection === 'en'} onChange={() => setLangSelection('en')} style={{ accentColor: '#7a1520' }} /> English में</label>
      </div>

      <button
        onClick={handleGenerate}
        disabled={loading}
        style={{
          width: '100%', padding: '14px 24px', backgroundColor: '#8B1A1A', color: 'white', border: 'none', 
          borderRadius: '14px', fontWeight: '600', cursor: 'pointer', fontSize: '15px', transition: 'all 0.2s ease'
        }}
      >
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            <div className="spinner" style={{ width: '16px', height: '16px', border: '2px solid white', borderTop: '2px solid transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            {t('generating') || 'AI resume बना रहा है... (5-10 सेकंड)'}
          </div>
        ) : t('resumeBanao') || "Resume Generate Karo"}
      </button>


      {loading && !resumeText && (
        <div style={{
          backgroundColor: '#FAFAFA', borderRadius: '10px', border: '1.5px solid #D4A0A0',
          marginTop: '24px', padding: '16px', textAlign: 'center', animation: 'pulse 1.5s infinite'
        }}>
          <p style={{ color: '#8B1A1A', fontWeight: '600', margin: 0 }}>{t('resumeBeingGenerated') || 'आपका resume बन रहा है... ✨'}</p>
        </div>
      )}

      {error && !loading && (
        <div style={{
          backgroundColor: '#FFF5F5', borderRadius: '10px', border: '1.5px solid #D4A0A0',
          marginTop: '24px', padding: '16px', textAlign: 'center'
        }}>
          <p style={{ color: '#8B1A1A', fontWeight: '600', margin: 0 }}>
            {t('resumeError') || 'हम अभी आपका resume नहीं बना पाए। कृपया दोबारा कोशिश करें।'}
          </p>
        </div>
      )}

      {resumeText && !loading && (
        <div style={{ 
          backgroundColor: 'white', borderRadius: '16px', border: '1px solid #f0e8df', 
          marginTop: '24px', padding: '20px', textAlign: 'left', position: 'relative',
          fontFamily: '"DM Sans", sans-serif', fontSize: 14, lineHeight: 1.7, color: '#333'
        }}>
          <ReactMarkdown
            components={{
              h1: ({children}) => <h1 style={{color:'#7a1520', fontSize:20, marginBottom:8, borderBottom:'2px solid #7a1520', paddingBottom:8}}>{children}</h1>,
              h2: ({children}) => <h2 style={{color:'#7a1520', fontSize:16, marginTop:20, marginBottom:8}}>{children}</h2>,
              h3: ({children}) => <h3 style={{color:'#444', fontSize:14, marginTop:12}}>{children}</h3>,
              p: ({children}) => <p style={{marginBottom:10, color:'#444'}}>{children}</p>,
              li: ({children}) => <li style={{marginBottom:4, color:'#555'}}>{children}</li>,
              ul: ({children}) => <ul style={{paddingLeft:20, marginBottom:12}}>{children}</ul>,
              strong: ({children}) => <strong style={{color:'#222'}}>{children}</strong>,
              hr: () => <hr style={{border:'none', borderTop:'1px solid #f0e8df', margin:'16px 0'}} />,
            }}
          >
            {resumeText}
          </ReactMarkdown>
          
          <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
            <button 
              onClick={() => { navigator.clipboard.writeText(resumeText); alert("Copied to clipboard!"); }}
              style={{ flex: 1, padding: '14px', background: 'transparent', color: '#8B1A1A', border: '1px solid #8B1A1A', borderRadius: '10px', fontWeight: '600', fontSize: '14px', cursor: 'pointer' }}
            >
              📋 {t('copy') || 'Copy करो'}
            </button>
            <button 
              onClick={handleDownload}
              style={{ flex: 1, padding: '14px', background: '#8B1A1A', color: 'white', border: 'none', borderRadius: '10px', fontWeight: '600', fontSize: '14px', cursor: 'pointer' }}
            >
              ⬇ Download
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse { 0% { opacity: 0.5; } 50% { opacity: 1; } 100% { opacity: 0.5; } }
      `}</style>
    </div>
  );
};

export default ResumeGenerator;
