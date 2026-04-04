import React, { useState, useEffect } from 'react';
import { useUser } from '../../context/UserContext';
import { useLanguage } from '../../hooks/useLanguage';
import * as api from '../../utils/api';
import JobCard from '../../components/user/JobCard';

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2-lat1) * Math.PI/180;
  const dLon = (lon2-lon1) * Math.PI/180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) *
            Math.cos(lat2*Math.PI/180) * Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

const calcMatchScore = (userSkills = [], jobSkills = []) => {
  if (!userSkills.length || !jobSkills.length) return 0;
  const userSet = new Set(userSkills.map(s => s.toLowerCase().trim()));
  const jobSet = new Set(jobSkills.map(s => s.toLowerCase().trim()));
  let intersection = 0;
  jobSet.forEach(s => { if (userSet.has(s)) intersection++; });
  const union = new Set([...userSet, ...jobSet]).size;
  return Math.round((intersection / union) * 100);
};

const Jobs = () => {
  const { user } = useUser();
  const { t, language: lang } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [jobs, setJobs] = useState([]);
  const [maxDistance, setMaxDistance] = useState(50);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const data = await api.getJobs();
        const jobList = Array.isArray(data) ? data : [];

        const processJobs = (userLat, userLng) => {
          const sorted = [...jobList].sort((a, b) =>
            haversine(userLat, userLng, a.lat || 0, a.lng || 0) -
            haversine(userLat, userLng, b.lat || 0, b.lng || 0)
          );
          const userSkills = user?.skills || [];
          const jobsWithScores = sorted.map(job => {
            const distance = haversine(userLat, userLng, job.lat || 0, job.lng || 0);
            const score = calcMatchScore(userSkills, job.skills || []);
            return { ...job, distance, matchScore: score, matchReason: `Matched ${score}% of your skills` };
          });
          setJobs(jobsWithScores);
          setLoading(false);
        };

        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            pos => processJobs(pos.coords.latitude, pos.coords.longitude),
            () => processJobs(23.2599, 77.4126)
          );
        } else {
          processJobs(23.2599, 77.4126);
        }
      } catch (err) {
        console.error("Job fetch failed", err);
        setLoading(false);
      }
    };
    fetchJobs();
  }, [user]);

  const handleRefresh = () => {
    setLoading(true);
    setJobs(prev => [...prev].sort(() => Math.random() - 0.5));
    setTimeout(() => setLoading(false), 800);
  };

  const filteredJobs = jobs.filter(job => {
    if (job.distance !== undefined && job.distance > maxDistance) return false;
    if (filter === 'verified') return job.isVerified;
    // Bug fix: job.skills may be undefined
    if (filter === 'skill') return (job.skills || []).some(s => user?.skills?.includes(s.toLowerCase()));
    return true;
  });

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f2e8da', padding: '24px', fontFamily: '"DM Sans", sans-serif', paddingBottom: '80px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          {/* Bug fix: safe optional chaining on name */}
          <h2 style={{ color: '#8B1A1A', fontFamily: '"Playfair Display", serif', margin: 0, fontSize: '22px', fontWeight: '700' }}>
            {t('greeting')}, {user?.name?.split(' ')?.[0] || 'Guest'}! 👋
          </h2>
          <p style={{ color: '#666', fontSize: '13px', margin: '4px 0', whiteSpace: 'nowrap' }}>
            <span style={{ marginRight: '4px' }}>📍</span>{user?.city || "Bhopal, MP"}
          </p>
        </div>
        <button onClick={handleRefresh} style={{ background: '#fceee5', border: '1px solid #8B1A1A', color: '#8B1A1A', borderRadius: '50%', width: '36px', height: '36px', cursor: 'pointer', fontSize: '18px' }}>🔄</button>
      </div>

      {/* Filter Bar */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '16px', marginBottom: '16px' }}>
        {[
          { id: 'all',      label: t('all') },
          { id: 'verified', label: t('verified') },
          { id: 'skill',    label: t('skillMatch') },
        ].map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)}
            style={{ padding: '8px 18px', borderRadius: '20px', backgroundColor: filter === f.id ? '#8B1A1A' : 'white', color: filter === f.id ? 'white' : '#666', border: filter === f.id ? 'none' : '1px solid #ddd', fontWeight: 'bold', whiteSpace: 'nowrap', cursor: 'pointer' }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Distance Slider */}
      <div style={{ marginBottom: '24px', backgroundColor: 'white', padding: '16px', borderRadius: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', border: '1px solid #eee' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
          <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#666' }}>{t('maxDistance')}</span>
          <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#8B1A1A' }}>{maxDistance} {t('km')}</span>
        </div>
        <input type="range" min="1" max="200" value={maxDistance}
          onChange={e => setMaxDistance(Number(e.target.value))}
          style={{ width: '100%', accentColor: '#8B1A1A' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '12px', color: '#aaa', fontWeight: '500' }}>
          <span>1 {t('km')}</span><span>200 {t('km')}</span>
        </div>
      </div>

      {/* Jobs List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {loading ? (
          [1,2,3].map(i => (
            <div key={i} style={{ height: '190px', borderRadius: '16px', background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
          ))
        ) : filteredJobs.length > 0 ? (
          filteredJobs.map(job => (
            <JobCard key={job._id || job.id} job={job} />
          ))
        ) : (
          <div style={{ textAlign: 'center', marginTop: '40px' }}>
            <div style={{ fontSize: '64px' }}>🏜️</div>
            <h3 style={{ color: '#7a1520' }}>{t('noJobs')}</h3>
            <button onClick={() => setFilter('all')} style={{ background: 'none', border: 'none', color: '#7a1520', textDecoration: 'underline', fontWeight: 'bold', cursor: 'pointer' }}>{t('seeAllJobs')}</button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
      `}</style>
    </div>
  );
};

export default Jobs;
