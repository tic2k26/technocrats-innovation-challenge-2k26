import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import { MOCK_SCHEMES } from '../../data/mockData';
import { useLanguage } from '../../hooks/useLanguage';
import SkillBadge from '../../components/user/SkillBadge';

const Schemes = () => {
  const { user } = useUser();
  const navigate = useNavigate();
  const [expandedId, setExpandedId] = useState(null);
  const { t, language: lang } = useLanguage();

  // Logic: Filter by user's skills
  // TODO: GET /api/schemes?skills=... from backend
  const userSkills = user?.skills?.map(s => s.toLowerCase()) || [];
  const matchedSchemes = MOCK_SCHEMES.filter(s => s.eligibleSkills.some(skill => userSkills.includes(skill.toLowerCase())));
  
  const displaySchemes = matchedSchemes.length > 0 ? matchedSchemes : MOCK_SCHEMES;

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#f2e8da',
      padding: '24px',
      fontFamily: '"DM Sans", sans-serif',
      paddingBottom: '80px'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
        <button onClick={() => navigate(-1)} style={{ background: '#fceee5', border: '1px solid #7a1520', color: '#7a1520', width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '18px' }}>←</button>
        <h2 style={{ color: '#7a1520', fontFamily: '"Playfair Display", serif', margin: '0 0 0 16px' }}>{t('schemesTitle')}</h2>
      </div>

      <p style={{ color: '#666', fontSize: '13px', marginBottom: '20px', fontWeight: 'bold' }}>
        {matchedSchemes.length > 0 ? t('basedOnSkills') : t('suggested')}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {displaySchemes.map((scheme) => (
          <div key={scheme.id} style={{ backgroundColor: 'white', borderRadius: '24px', padding: '24px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', border: '1px solid #eee' }}>
            <h3 style={{ margin: '0 0 4px 0', fontSize: '18px', color: '#7a1520' }}>{scheme.name}</h3>
            <p style={{ margin: '0 0 12px 0', fontSize: '12px', color: '#999', fontWeight: 'bold' }}>{scheme.ministry}</p>
            
            <p style={{ margin: '0 0 16px 0', fontSize: '14px', color: '#444', lineHeight: '1.4' }}>{scheme.benefit}</p>
            
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '16px' }}>
              {scheme.eligibleSkills.map(s => <SkillBadge key={s} skillId={s} />)}
            </div>

            {expandedId === scheme.id && (
              <div style={{ marginBottom: '16px', background: '#fdf7f0', padding: '12px', borderRadius: '12px', fontSize: '13px' }}>
                <p><strong>Eligibility:</strong> Women residing in India with verified Aadhaar card. Skill certificate may be required for specific loans.</p>
                <p><strong>Documents:</strong> ID proof, Address proof, Bank account details.</p>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={() => window.open(scheme.link, '_blank')}
                style={{ flex: 1, padding: '14px', backgroundColor: '#7a1520', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', fontSize: '14px' }}
              >
                Apply करें
              </button>
              <button 
                onClick={() => setExpandedId(expandedId === scheme.id ? null : scheme.id)}
                style={{ flex: 1, padding: '14px', backgroundColor: 'transparent', border: '1px solid #7a1520', color: '#7a1520', borderRadius: '12px', fontWeight: 'bold', fontSize: '14px' }}
              >
                {expandedId === scheme.id ? 'कम करें' : t('learnMore')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Schemes;
