import { useEffect, useState, useContext } from 'react';
import EmployerLayout from '../../components/employer_portal/EmployerLayout';
import StatCard from '../../components/employer_portal/StatCard';
import TrustScoreRing from '../../components/employer_portal/TrustScoreBadge';
import { getMyJobs } from '../../utils/employerApi';
import { EmployerAuthContext } from '../../context/EmployerAuthContext';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const containerVars = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVars = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

const MOCK_JOBS = [
  { id: 1, jobTitle: 'Silai Worker', status: 'active' }, { id: 2, jobTitle: 'Factory Helper', status: 'filled' },
  { id: 3, jobTitle: 'Cook', status: 'active' }, { id: 4, jobTitle: 'Packing Work', status: 'expired' },
];
const MOCK_ACTIVITY = [
  { id: 1, text: 'Sunita Devi ne apply kiya — Silai Worker', time: '2 hr ago', initials: 'SD', bg: '#be185d' },
  { id: 2, text: 'Rani Bai ne apply kiya — Factory Work',   time: '5 hr ago', initials: 'RB', bg: '#7c3aed' },
  { id: 3, text: 'Mohan Kumar ne apply kiya — Kheti',       time: '1 day ago', initials: 'MK', bg: '#059669' },
  { id: 4, text: 'Job "Silai Worker" expires tomorrow',     time: '2 days ago', initials: '!', bg: '#d97706' },
  { id: 5, text: 'Rakesh Sharma ne apply kiya — Packing',  time: '3 days ago', initials: 'RS', bg: '#2563eb' },
];

export default function EmployerDashboard() {
  const [jobs, setJobs] = useState(null);
  const [trustScore, setTrustScore] = useState(null);
  const { employer } = useContext(EmployerAuthContext);
  const navigate = useNavigate();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const response = await getMyJobs();
        const jobsData = response.data?.data || response.data?.jobs || response.data || [];
        const jobsArray = Array.isArray(jobsData) ? jobsData : [];
        const mapped = jobsArray.map(j => ({
          ...j,
          id: j._id || j.id,
          jobTitle: j.title || j.jobTitle || 'Untitled Job',
          status: j.status || 'active',
        }));
        setJobs(mapped);
      } catch (err) {
        setJobs(MOCK_JOBS);
      }
    };
    
    fetchJobs();
  }, []);

  useEffect(() => {
    const fetchTrustScore = async () => {
      try {
        const ML_URL = import.meta.env.VITE_ML_URL || 'http://localhost:8000';
        const res = await fetch(`${ML_URL}/trust-score`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            isVerified: employer?.isVerified || false,
            avgRating: employer?.avgRating || 0,
            totalJobsPosted: employer?.totalJobsPosted || 0,
            totalHired: employer?.totalHired || 0,
            complaints: employer?.complaints || 0,
            accountAgeDays: employer?.accountAgeDays || 0
          })
        });
        const data = await res.json();
        setTrustScore(data.score || 0);
      } catch (err) {
        setTrustScore(0);
      }
    };
    fetchTrustScore();
  }, [employer]);

  const totalJobs = jobs?.length || 0;
  const activeJobs = jobs?.filter(j => j.status === 'active').length || 0;
  const filledJobs = jobs?.filter(j => j.status === 'filled').length || 0;

  if (!jobs) return (
    <EmployerLayout title="Dashboard">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh', gap: 16, flexDirection: 'column' }}>
        <div style={{ width: 40, height: 40, border: '3px solid #f3f3f3', borderTop: '3px solid #7a1520', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}></div>
        <p style={{ color: 'var(--text-3)' }}>Loading dashboard...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </EmployerLayout>
  );

  return (
    <EmployerLayout title={greeting + ' 👋'} subtitle="Here's what's happening on your portal today">
      <motion.div variants={containerVars} initial="hidden" animate="show">
        {/* ── Stats Grid ── */}
        <motion.div variants={itemVars} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 28 }}>
          <StatCard label="Total Jobs Posted" value={totalJobs} icon="💼" color="brand" trend={8} />
          <StatCard label="Active Jobs"       value={activeJobs} icon="✅" color="green" trend={12} />
          <StatCard label="Total Applicants"  value={48} icon="👥" color="blue" trend={24} />
          <StatCard label="Jobs Filled"       value={filledJobs} icon="🎯" color="amber" trend={-2} />
        </motion.div>

        {/* ── Content Grid ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>

        {/* Activity Feed */}
        <motion.div variants={itemVars} className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-1)', margin: 0 }}>Recent Activity</h2>
              <p style={{ color: 'var(--text-3)', fontSize: '0.78rem', margin: '4px 0 0' }}>Live updates from your portal</p>
            </div>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, background: 'var(--success)', borderRadius: '50%', boxShadow: '0 0 0 3px rgba(40,167,69,0.2)' }}></span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-3)', fontWeight: 600 }}>Live</span>
            </span>
          </div>
          {MOCK_ACTIVITY.map((a, i) => (
            <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 24px', borderBottom: i < MOCK_ACTIVITY.length - 1 ? '1px solid var(--border-light)' : 'none', transition: 'background 0.15s', cursor: 'default' }}
                 onMouseEnter={e => e.currentTarget.style.background = 'var(--accent-2)'}
                 onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: a.bg, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.78rem', flexShrink: 0 }}>{a.initials}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, color: 'var(--text-1)', fontSize: '0.88rem' }}>{a.text}</div>
                <div style={{ color: 'var(--text-3)', fontSize: '0.75rem', marginTop: 3 }}>{a.time}</div>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Right Column */}
        <motion.div variants={itemVars} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Trust Score */}
          <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '1rem', color: 'var(--text-1)', marginBottom: 16, width: '100%' }}>Employer Trust Score</h3>
            {trustScore === null ? (
              <p style={{ color: 'var(--text-3)' }}>Calculating...</p>
            ) : (
              <TrustScoreRing score={trustScore} size={140} />
            )}
          </div>

          {/* Quick Actions */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '1rem', color: 'var(--text-1)', marginBottom: 16 }}>Quick Actions</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { label: 'Post a New Job',  icon: '📝', to: '/employer/post' },
                { label: 'View My Jobs',    icon: '📋', to: '/employer/my-jobs' },
                { label: 'View Applicants', icon: '👥', to: '/employer/applicants' },
                { label: 'Update Profile',  icon: '🏢', to: '/employer/profile' },
              ].map((a) => (
                <button key={a.to} onClick={() => navigate(a.to)}
                  style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 14, border: '1.5px solid var(--border)', background: 'var(--accent-2)', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', width: '100%', transition: 'all 0.15s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--accent)'; e.currentTarget.style.borderColor = 'var(--brand)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'var(--accent-2)'; e.currentTarget.style.borderColor = 'var(--border)'; }}>
                  <span style={{ fontSize: '1.1rem' }}>{a.icon}</span>
                  <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-1)', flex: 1 }}>{a.label}</span>
                  <span style={{ color: 'var(--text-3)' }}>›</span>
                </button>
              ))}
            </div>
          </div>

          {/* Jobs Status */}
          <div className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '1rem', color: 'var(--text-1)', margin: 0 }}>Jobs Overview</h3>
              <button onClick={() => navigate('/employer/my-jobs')} style={{ color: 'var(--brand)', fontWeight: 700, fontSize: '0.8rem', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>View all →</button>
            </div>
            {[
              { label: 'Active', count: activeJobs, total: totalJobs, color: 'var(--success)' },
              { label: 'Filled', count: filledJobs, total: totalJobs, color: 'var(--brand)' },
              { label: 'Expired', count: jobs.filter(j => j.status === 'expired').length, total: totalJobs, color: 'var(--text-3)' },
            ].map(s => (
              <div key={s.label} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-2)' }}>{s.label}</span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-1)' }}>{s.count}</span>
                </div>
                <div style={{ height: 7, background: 'var(--border)', borderRadius: 10, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: totalJobs ? `${(s.count / totalJobs) * 100}%` : '0%', background: s.color, borderRadius: 10, transition: 'width 1s ease' }}></div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
      </motion.div>
    </EmployerLayout>
  );
}
