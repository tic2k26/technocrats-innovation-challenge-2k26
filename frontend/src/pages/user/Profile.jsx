import React, { useState } from 'react';
import { useUser } from '../../context/UserContext';
import { useLanguage } from '../../hooks/useLanguage';
import SkillBadge from '../../components/user/SkillBadge';
import ResumeGenerator from '../../components/user/ResumeGenerator';

const Profile = () => {
  const { user, setUser } = useUser();
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(user?.name || "Sunita Devi");
  const [isEditingSkills, setIsEditingSkills] = useState(false);
  const [editedSkills, setEditedSkills] = useState(user?.skills?.join(', ') || "");
  const [showResume, setShowResume] = useState(false);
  
  const { t, language: lang } = useLanguage();

  const getLevel = () => {
    const skillsCount = user?.skills?.length || 0;
    if (skillsCount >= 6) return t('expert');
    if (skillsCount >= 3) return t('skilled');
    return t('beginner');
  };

  const getInitials = (name) => {
    if (!name) return "SD";
    const parts = name.split(' ');
    if (parts.length > 1) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return parts[0][0].toUpperCase();
  };

  const handleSave = async () => {
    const updatedUser = { 
      ...user, 
      name: editedName,
      skills: user?.skills || [],
      area: user?.area || user?.city || 'Bhopal, MP',
      language: user?.language || 'hi',
      lat: user?.lat || 23.25,
      lng: user?.lng || 77.41,
      phone: user?.phone || '9999999999'
    };
    
    try {
      const ML_URL = import.meta.env.VITE_ML_URL || 'http://localhost:8000';
      const response = await fetch(`${ML_URL}/user/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedUser),
      });
      if (response.ok) {
        setUser(updatedUser);
        setIsEditing(false);
        alert("Profile updated!");
      }
    } catch (err) {
      alert("Error reaching server.");
    }
  };

  const handleSaveSkills = async () => {
    const newSkillsArray = editedSkills.split(',').map(s => s.trim()).filter(s => s);
    const updatedUser = { 
      ...user, 
      skills: newSkillsArray,
      area: user?.area || user?.city || 'Bhopal, MP',
      language: user?.language || 'hi',
      lat: user?.lat || 23.25,
      lng: user?.lng || 77.41,
      phone: user?.phone || '9999999999',
      name: user?.name || 'Sunita Devi'
    };
    
    try {
      const ML_URL = import.meta.env.VITE_ML_URL || 'http://localhost:8000';
      const response = await fetch(`${ML_URL}/user/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedUser),
      });

      if (response.ok) {
        setUser(updatedUser);
        setIsEditingSkills(false);
        alert("Skills updated successfully!"); 
      }
    } catch (err) {
      alert("Error reaching server.");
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
      <h2 style={{ color: '#8B1A1A', fontFamily: '"Playfair Display", serif', fontSize: '22px', fontWeight: '700', marginBottom: '24px' }}>My Profile</h2>

      <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '16px 18px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', border: '0.5px solid rgba(139,26,26,0.1)', textAlign: 'center' }}>
        
        {/* Avatar */}
        <div style={{
          width: '88px',
          height: '88px',
          borderRadius: '50%',
          backgroundColor: '#8B1A1A',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '32px',
          fontWeight: 'bold',
          margin: '0 auto 16px auto',
          outline: '3px solid #8B1A1A',
          outlineOffset: '3px'
        }}>
          {getInitials(user?.name)}
        </div>

        {isEditing ? (
          <input 
            value={editedName} 
            onChange={(e) => setEditedName(e.target.value)} 
            style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ddd', marginBottom: '12px', textAlign: 'center', fontSize: '18px', fontWeight: 'bold' }}
          />
        ) : (
          <h3 style={{ margin: '0 0 4px 0', fontSize: '24px', color: '#7a1520' }}>{user?.name}</h3>
        )}
        
        <p style={{ margin: '0 0 16px 0', color: '#666', fontSize: '14px' }}>📞 {user?.phone} | 📍 {user?.city || "Bhopal, MP"}</p>

        <div style={{ 
          backgroundColor: '#FFF8EE', 
          color: '#633806', 
          border: '1px solid #EF9F27',
          padding: '5px 14px', 
          borderRadius: '20px', 
          display: 'inline-block', 
          fontSize: '13px', 
          fontWeight: 'bold',
          marginBottom: '24px' 
        }}>
          {getLevel()}
        </div>

        {/* Skills */}
        <div style={{ marginBottom: '32px' }}>
          {isEditingSkills ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <input 
                value={editedSkills} 
                onChange={(e) => setEditedSkills(e.target.value)} 
                placeholder="Comma separated skills (e.g. Silai, Cooking)"
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ddd', marginBottom: '8px', fontSize: '14px', textAlign: 'center' }}
              />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={handleSaveSkills} style={{ padding: '8px 16px', background: '#28a745', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Save</button>
                <button onClick={() => setIsEditingSkills(false)} style={{ padding: '8px 16px', background: 'transparent', color: '#666', border: '1px solid #ddd', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
              </div>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '8px' }}>
                {user?.skills?.map(s => <SkillBadge key={s} skillId={s} />)}
              </div>
              <button 
                onClick={() => setIsEditingSkills(true)} 
                style={{ background: 'none', border: 'none', color: '#8B1A1A', fontSize: '13px', textDecoration: 'underline', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Edit Skills
              </button>
            </>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '32px' }}>
          {isEditing ? (
            <button onClick={handleSave} style={{ flex: 1, padding: '14px 24px', minHeight: '44px', backgroundColor: '#8B1A1A', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '600', fontSize: '15px', transition: 'all 0.2s ease' }}>Save Updates</button>
          ) : (
            <button onClick={() => setIsEditing(true)} style={{ flex: 1, padding: '14px 24px', minHeight: '44px', backgroundColor: 'transparent', border: '1px solid #8B1A1A', color: '#8B1A1A', borderRadius: '12px', fontWeight: '600', fontSize: '15px', transition: 'all 0.2s ease' }}>{t('editProfile')}</button>
          )}
          <button onClick={() => setShowResume(true)} style={{ flex: 1, padding: '14px 24px', minHeight: '44px', backgroundColor: '#8B1A1A', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '600', fontSize: '15px', transition: 'all 0.2s ease' }}>{t('resumeBanao')}</button>
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <div style={{ flex: 1, backgroundColor: '#F9F5F5', padding: '12px 8px', borderRadius: '10px' }}>
            <div style={{ fontSize: '22px', fontWeight: '700', color: '#8B1A1A' }}>{user?.appliedJobs?.length || 0}</div>
            <div style={{ fontSize: '12px', color: '#888' }}>Applied</div>
          </div>
          <div style={{ flex: 1, backgroundColor: '#F9F5F5', padding: '12px 8px', borderRadius: '10px' }}>
            <div style={{ fontSize: '22px', fontWeight: '700', color: '#8B1A1A' }}>1</div>
            <div style={{ fontSize: '12px', color: '#888' }}>Shortlisted</div>
          </div>
          <div style={{ flex: 1, backgroundColor: '#F9F5F5', padding: '12px 8px', borderRadius: '10px' }}>
            <div style={{ fontSize: '22px', fontWeight: '700', color: '#8B1A1A' }}>0</div>
            <div style={{ fontSize: '12px', color: '#888' }}>Hired</div>
          </div>
        </div>

      </div>

      {showResume && (
        <div style={{ marginTop: '24px' }}>
           <ResumeGenerator user={user} />
        </div>
      )}
    </div>
  );
};

export default Profile;
