import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import { useLanguage } from '../../hooks/useLanguage';
import * as api from '../../utils/api';
import JobCard from '../../components/user/JobCard';
import { motion, AnimatePresence } from 'framer-motion';

const containerVars = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } }
};

const itemVars = {
  hidden: { opacity: 0, y: 24, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

const calcMatchScore = (userSkills = [], jobSkills = []) => {
  if (!userSkills || !jobSkills || !userSkills.length || !jobSkills.length) return 0;
  try {
    const userSet = new Set(userSkills.filter(Boolean).map(s => s.toLowerCase().trim()));
    const jobSet = new Set(jobSkills.filter(Boolean).map(s => s.toLowerCase().trim()));
    let intersection = 0;
    jobSet.forEach(s => { if (userSet.has(s)) intersection++; });
    const union = new Set([...userSet, ...jobSet]).size;
    return union > 0 ? Math.round((intersection / union) * 100) : 0;
  } catch (e) {
    console.error("Match Score Error", e);
    return 0;
  }
};

// Royal Indian Color Palette styled skills
const skillVideos = [
  { title: 'Silai (Stitching)', icon: '🧵', url: 'https://www.youtube.com/playlist?list=PLB-0B6S8Zf_uLid92_8fA8f_467S00_9w', bg: 'linear-gradient(145deg, #DE7E95 0%, #B84764 100%)', color: '#FFF' },
  { title: 'Khana Banana', icon: '🍳', url: 'https://www.youtube.com/playlist?list=PLRbeK6Z9A3Z4A-B6vB687H6S3S3X-03Yh', bg: 'linear-gradient(145deg, #DDA432 0%, #B87B11 100%)', color: '#FFF' },
  { title: 'Safai & Packing', icon: '📦', url: 'https://www.youtube.com/watch?v=Xh0o9Y_3fI0', bg: 'linear-gradient(145deg, #2D7A94 0%, #154D61 100%)', color: '#FFF' },
  { title: 'Kheti (Farming)', icon: '🌾', url: 'https://www.youtube.com/playlist?list=PLo99vYV_N3U0_eH_4w72_DshI7v5fPj6_', bg: 'linear-gradient(145deg, #2B8A5A 0%, #145936 100%)', color: '#FFF' },
  { title: 'Data Entry', icon: '💻', url: 'https://www.youtube.com/watch?v=7uV8L8vHqas', bg: 'linear-gradient(145deg, #7C4A9E 0%, #4D2666 100%)', color: '#FFF' },
  { title: 'Nursing Help', icon: '🏥', url: 'https://www.youtube.com/playlist?list=PL8dPuuaLjXtN0GE77huSzW6X6A20L61o1', bg: 'linear-gradient(145deg, #4A8C9E 0%, #26596B 100%)', color: '#FFF' },
  { title: 'Beauty Parlour', icon: '💄', url: 'https://www.youtube.com/playlist?list=PLB-0B6S8Zf_uM_845l2j_2L9-fS991F1P', bg: 'linear-gradient(145deg, #D46678 0%, #9E3242 100%)', color: '#FFF' },
  { title: 'Teaching', icon: '📚', url: 'https://www.youtube.com/playlist?list=PL8dPuuaLjXtN0GE77huSzW6X6A20L61o1', bg: 'linear-gradient(145deg, #D17145 0%, #9C4119 100%)', color: '#FFF' },
];

const Home = () => {
  const { user } = useUser();
  const navigate = useNavigate();
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const { t } = useLanguage();

  useEffect(() => {
    // Just fetch 2 jobs for the dashboard
    api.getJobs()
      .then(data => {
        if (!data || !Array.isArray(data)) {
          setFeaturedJobs([]);
          return;
        }
        const userSkills = user?.skills || [];
        const updated = data.slice(0, 2).map(job => ({
          ...job,
          matchScore: calcMatchScore(userSkills, job.skills || [])
        }));
        setFeaturedJobs(updated);
      })
      .catch(e => {
        console.error("Home: Error fetching jobs", e);
        setFeaturedJobs([]); // Fallback to empty
      });
  }, [user]);

  const greetingName = user?.name ? user.name.split(' ')[0] : t('worker');
  const greetingText = user?.name ? `नमस्ते, ${greetingName}` : `नमस्ते, \nWelcome Back`;

  return (
    <motion.div 
      variants={containerVars}
      initial="hidden"
      animate="show"
      style={{
        minHeight: '100vh',
        backgroundColor: '#F9F6F0', // Ivory base
        backgroundImage: `
          url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Cpath d='M40 0 L45 35 L80 40 L45 45 L40 80 L35 45 L0 40 L35 35 Z' fill='%23C38D30' opacity='0.04'/%3E%3C/svg%3E"),
          radial-gradient(circle at 50% 0%, rgba(255,255,255,0.9) 0%, rgba(249,246,240,1) 50%)
        `,
        padding: '24px',
        fontFamily: '"DM Sans", sans-serif',
        paddingBottom: '90px',
        position: 'relative'
      }}>

      {/* Greeting */}
      <motion.div variants={itemVars} style={{ marginBottom: '28px', paddingTop: '12px' }}>
         <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: '28px', color: '#2C1E16', margin: '0 0 6px 0', fontWeight: '900', letterSpacing: '-0.2px' }}>
            {greetingText} 🙏
         </h1>
         <p style={{ margin: 0, color: '#A37B45', fontSize: '15px', fontWeight: '600', fontFamily: '"DM Sans", sans-serif' }}>
            Discover verified jobs matching your skills.
         </p>
      </motion.div>

      {/* Premium Hero Banner (Indian Crimson & Gold) */}
      <motion.div variants={itemVars}>
        <div 
          onClick={() => navigate('/jobs')}
          style={{
            background: 'linear-gradient(135deg, #7A1B22 0%, #A5212E 100%)',
            borderRadius: '24px', 
            padding: '32px 24px', 
            color: 'white',
            marginBottom: '36px', 
            cursor: 'pointer', 
            boxShadow: '0 24px 48px rgba(122,27,34,0.3), inset 0 2px 4px rgba(255,255,255,0.1), 0 0 0 1px rgba(212,175,55,0.4)',
            position: 'relative', 
            overflow: 'hidden'
          }}
        >
          {/* Subtle noise and mandala blend */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noise%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noise)%22 opacity=%220.06%22/%3E%3C/svg%3E")', mixBlendMode: 'overlay' }}></div>
          
          {/* Decorative Gold Rings overlay */}
          <div style={{ position: 'absolute', right: '-40px', top: '-40px', width: '150px', height: '150px', border: '2px solid rgba(212,175,55,0.2)', borderRadius: '50%', background: 'radial-gradient(circle, rgba(212,175,55,0.1) 0%, transparent 60%)' }}></div>
          <div style={{ position: 'absolute', right: '20px', bottom: '-60px', width: '200px', height: '200px', border: '1px solid rgba(212,175,55,0.15)', borderRadius: '50%' }}></div>

          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', backgroundColor: 'rgba(212,175,55,0.15)', backdropFilter: 'blur(10px)', padding: '6px 14px', borderRadius: '20px', fontSize: '11px', fontWeight: '800', color: '#F2D388', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '16px', border: '1px solid rgba(212,175,55,0.3)' }}>
              ✦ Royal Featured
            </div>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '30px', fontFamily: '"Playfair Display", serif', fontWeight: 900, textShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>{t('findNewJobs')}</h3>
            <p style={{ margin: '0 0 24px 0', fontSize: '15px', color: 'rgba(255,255,255,0.85)', lineHeight: 1.5, maxWidth: '240px' }}>
              {t('verifiedJobsAvailable')}
            </p>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: '#FDFBF7', color: '#7A1B22', padding: '14px 28px', borderRadius: '16px', fontWeight: '900', fontSize: '15px', boxShadow: '0 12px 24px rgba(0,0,0,0.15)' }}>
              {t('clickHere')} <span style={{ transition: 'transform 0.2s', display: 'inline-block' }}>✨</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Quick Access Menu - Glass & Gold */}
      <motion.div variants={itemVars} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '40px' }}>
        {[
          { path: '/tutorials', icon: '📖', label: t('learnGrow') },
          { path: '/applications', icon: '📝', label: t('myApps') },
          { path: '/profile', icon: '🪔', label: t('profile') }
        ].map((item, idx) => (
          <motion.button 
            key={idx}
            whileHover={{ y: -4, scale: 1.02, boxShadow: '0 16px 32px rgba(195,141,48,0.1)' }}
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate(item.path)} 
            style={{ 
              backgroundColor: 'rgba(255, 255, 255, 0.7)', backdropFilter: 'blur(20px)', 
              border: '1px solid rgba(195,141,48,0.2)', padding: '16px 12px', borderRadius: '24px 24px 12px 12px', 
              textAlign: 'center', boxShadow: '0 8px 24px rgba(0,0,0,0.04), inset 0 1px 1px rgba(255,255,255,1)', cursor: 'pointer',
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              boxSizing: 'border-box'
            }}>
            <div style={{ 
              fontSize: '32px', marginBottom: '12px', 
              background: 'linear-gradient(135deg, rgba(195,141,48,0.1) 0%, rgba(195,141,48,0.02) 100%)', 
              width: '64px', height: '64px', borderRadius: '20px', 
              display: 'flex', alignItems: 'center', justifyContent: 'center', 
              boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.8), 0 2px 8px rgba(0,0,0,0.03)',
              border: '1px solid rgba(195,141,48,0.1)'
            }}>{item.icon}</div>
            <div style={{ color: '#2C1E16', fontWeight: '800', fontSize: '13px', letterSpacing: '-0.2px' }}>{item.label}</div>
          </motion.button>
        ))}
      </motion.div>

      {/* Learn & Skill Section */}
      <motion.div variants={itemVars} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3 style={{ margin: 0, color: '#2C1E16', fontSize: '22px', fontFamily: '"Playfair Display", serif', fontWeight: 900 }}>Learn New Skills</h3>
      </motion.div>

      <motion.div variants={itemVars} style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '28px', marginBottom: '24px', marginRight: '-24px', paddingRight: '24px' }} className="no-scrollbar">
        {skillVideos.map((video, idx) => (
          <motion.a 
            key={idx}
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ y: -8, scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            style={{ 
              background: video.bg, flex: '0 0 auto', width: '144px', 
              borderRadius: '70px 70px 20px 20px', padding: '24px 16px', textDecoration: 'none',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 16px 32px rgba(0,0,0,0.08), inset 0 2px 4px rgba(255,255,255,0.4)', textAlign: 'center',
              position: 'relative', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.2)'
            }}
          >
            {/* Elegant Arch inner line mapping traditional architecture */}
            <div style={{ position: 'absolute', top: '8px', left: '8px', right: '8px', bottom: '8px', borderRadius: '62px 62px 12px 12px', border: '1px solid rgba(255,255,255,0.25)', pointerEvents: 'none' }}></div>

            <div style={{ fontSize: '48px', marginBottom: '16px', zIndex: 1, filter: 'drop-shadow(0 8px 12px rgba(0,0,0,0.15))' }}>{video.icon}</div>
            <div style={{ color: video.color, fontWeight: '900', fontSize: '15px', lineHeight: 1.2, zIndex: 1, textShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>{video.title}</div>
            <div style={{ 
              backgroundColor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(4px)', color: video.color, 
              padding: '6px 14px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.4)',
              fontSize: '11px', marginTop: '16px', fontWeight: '800', zIndex: 1, textShadow: '0 1px 2px rgba(0,0,0,0.2)'
            }}>Watch ▶</div>
          </motion.a>
        ))}
      </motion.div>

      {/* Featured Jobs */}
      <motion.div variants={itemVars} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h3 style={{ margin: 0, color: '#2C1E16', fontSize: '22px', fontFamily: '"Playfair Display", serif', fontWeight: 900 }}>{t('recentJobs')}</h3>
        <button onClick={() => navigate('/jobs')} style={{ background: 'rgba(195,141,48,0.15)', border: '1px solid rgba(195,141,48,0.2)', color: '#A37B45', fontWeight: '800', cursor: 'pointer', fontSize: '13px', padding: '8px 16px', borderRadius: '20px', transition: 'all 0.2s' }}>
          Explore
        </button>
      </motion.div>

      <motion.div variants={itemVars} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <AnimatePresence>
          {featuredJobs.length > 0 ? featuredJobs.map((job, i) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              key={job._id || job.id || i}
            >
              <JobCard job={job} />
            </motion.div>
          )) : (
             <div style={{ textAlign: 'center', padding: '30px', color: '#A37B45', background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(10px)', border: '1px dashed rgba(195,141,48,0.4)', borderRadius: '20px', fontWeight: '600' }}>
                No nearby jobs available right now.
             </div>
          )}
        </AnimatePresence>
      </motion.div>

    </motion.div>
  );
};

export default Home;
