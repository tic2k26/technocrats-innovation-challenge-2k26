import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import EmployerLayout from '../../components/employer_portal/EmployerLayout';
import { getMyJobs, markJobFilled, deleteJob } from '../../utils/employerApi';

const STATUS = {
  active:  { label: 'Active',  dot: '#28a745', bg: 'rgba(40,167,69,0.1)',  text: '#28a745' },
  filled:  { label: 'Filled',  dot: '#adb5bd', bg: 'rgba(173,181,189,0.2)', text: '#666' },
  expired: { label: 'Expired', dot: '#dc3545', bg: 'rgba(220,53,69,0.1)',  text: '#dc3545' },
};

export default function MyJobs() {
  const [jobs, setJobs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  useEffect(() => { 
    const fetchJobs = async () => {
      try {
        setLoading(true);
        const response = await getMyJobs();
        
        // Handle different response structures
        const jobsData = response.data?.data || response.data?.jobs || response.data || [];
        const jobsArray = Array.isArray(jobsData) ? jobsData : [];
        
        // Map backend fields to component expectations
        const mapped = jobsArray.map(j => ({
          ...j,
          id: j._id || j.id,
          jobTitle: j.title || j.jobTitle || 'Untitled Job',
          jobType: j.job_type || j.jobType || 'Daily Wage',
          salaryMin: j.price_min || j.salaryMin || 0,
          salaryMax: j.price_max || j.salaryMax || 0,
          salaryType: j.salary_type || j.salaryType || 'Per Day',
          numberOfOpenings: j.number_of_openings || j.numberOfOpenings || 1,
          requiredSkills: j.required_skills || j.requiredSkills || [],
          location: j.location || 'Not specified',
          status: j.status || 'active',
          applicantsCount: j.applicants_count || j.applicantsCount || 0,
        }));
        
        setJobs(mapped);
        setError(null);
      } catch (err) {
        console.error('❌ Error fetching jobs:', err);
        setError(err.message || 'Failed to load jobs');
        setJobs([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchJobs();
  }, []);

  const handleFill   = async (id) => { 
    try { 
      await markJobFilled(id); 
      setJobs(j => j.map(x => x.id === id ? { ...x, status: 'filled' } : x)); 
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => { 
    if (!window.confirm('Are you sure?')) return; 
    try { 
      await deleteJob(id); 
      setJobs(j => j.filter(x => x.id !== id)); 
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = filter === 'all' ? jobs : jobs?.filter(j => j.status === filter);
  const counts = { all: jobs?.length, active: jobs?.filter(j => j.status === 'active').length, filled: jobs?.filter(j => j.status === 'filled').length, expired: jobs?.filter(j => j.status === 'expired').length };

  return (
    <EmployerLayout title="My Jobs" subtitle="Manage all your posted job listings">
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {['all', 'active', 'filled', 'expired'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              style={{ padding: '8px 18px', borderRadius: 100, border: `1.5px solid ${filter === f ? 'var(--brand)' : 'var(--border)'}`, background: filter === f ? 'var(--brand)' : 'white', color: filter === f ? 'white' : 'var(--text-2)', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit', textTransform: 'capitalize' }}>
              {f} {counts[f] !== undefined ? `(${counts[f]})` : ''}
            </button>
          ))}
        </div>
        <button onClick={() => navigate('/employer/post')} className="btn-primary" style={{ padding: '10px 22px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          + Post New Job
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '40vh', flexDirection: 'column', gap: 16 }}>
          <div className="spinner"></div>
          <p style={{ color: 'var(--text-3)' }}>Loading jobs...</p>
        </div>
      ) : error ? (
        <div className="card" style={{ padding: '40px 24px', textAlign: 'center', background: '#ffe6e6', borderLeft: '4px solid var(--error)' }}>
          <p style={{ color: 'var(--error)', fontWeight: 600, marginBottom: 12 }}>❌ {error}</p>
          <button onClick={() => window.location.reload()} className="btn-primary" style={{ padding: '10px 20px' }}>Retry</button>
        </div>
      ) : filtered?.length === 0 ? (
        <div className="card" style={{ padding: '60px 24px', textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: 12 }}>📄</div>
          <p style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, color: 'var(--text-1)', fontSize: '1.2rem', marginBottom: 8 }}>No jobs found</p>
          <p style={{ color: 'var(--text-3)', fontSize: '0.9rem', marginBottom: 20 }}>Post your first job to get started</p>
          <button onClick={() => navigate('/employer/post')} className="btn-primary" style={{ padding: '12px 28px' }}>Post a Job →</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {filtered.map(job => {
            const st = STATUS[job.status] || STATUS.active;
            return (
              <div key={job.id} className="card" style={{ overflow: 'hidden' }}>
                <div style={{ height: 4, background: job.status === 'active' ? 'linear-gradient(90deg,#28a745,#1dd1a1)' : job.status === 'filled' ? '#dee2e6' : 'linear-gradient(90deg,#dc3545,#ff6b6b)' }}></div>
                <div style={{ padding: '20px 24px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 14 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                        <h3 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 800, fontSize: '1.075rem', color: 'var(--text-1)', margin: 0 }}>{job.jobTitle}</h3>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 100, background: st.bg, color: st.text, fontSize: '0.72rem', fontWeight: 700 }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot }}></span>{st.label}
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-3)' }}>🏷️ {job.jobType}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-3)' }}>📍 {job.location}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-3)' }}>👥 {job.numberOfOpenings} openings</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 900, fontSize: '1.2rem', color: 'var(--brand)' }}>
                        ₹{job.salaryMin || job.salaryAmount}{job.salaryMax ? ` - ₹${job.salaryMax}` : ''}
                      </div>
                      <div style={{ color: 'var(--text-3)', fontSize: '0.75rem' }}>{job.salaryType}</div>
                    </div>
                  </div>

                  {job.requiredSkills?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                      {job.requiredSkills.map(s => <span key={s} style={{ padding: '4px 12px', borderRadius: 100, background: 'var(--accent)', color: 'var(--brand)', fontSize: '0.75rem', fontWeight: 700 }}>{s}</span>)}
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 14, borderTop: '1px solid var(--border-light)' }}>
                    <button onClick={() => navigate(`/employer/applicants`)} className="btn-primary" style={{ padding: '8px 18px', fontSize: '0.85rem' }}>
                      👥 {job.applicantsCount} Applicants
                    </button>
                    {job.status !== 'filled' && (
                      <button onClick={() => handleFill(job.id)} className="btn-secondary" style={{ padding: '8px 16px', fontSize: '0.85rem' }}>Mark Filled</button>
                    )}
                    <button onClick={() => handleDelete(job.id)}
                      style={{ padding: '8px 14px', fontSize: '0.85rem', borderRadius: 'var(--r-btn)', border: '1.5px solid rgba(220,53,69,0.3)', color: 'var(--error)', background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, marginLeft: 'auto' }}>
                      🗑 Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </EmployerLayout>
  );
}
