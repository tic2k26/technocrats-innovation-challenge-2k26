import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import EmployerLayout from '../../components/employer_portal/EmployerLayout';
import { getApplicants, getAllApplications, updateApplicantStatus, getMyJobs } from '../../utils/employerApi';

const MOCK_APPS = [
  { id: 1, jobId: 1, jobTitle: 'Silai Worker', applicantName: 'Sunita Devi', phone: '98765XXXXX', skills: ['Silai', 'Packing'], matchScore: 92, trustScore: 85, status: 'pending',   appliedAt: '2025-04-02', city: 'Surat' },
  { id: 2, jobId: 1, jobTitle: 'Silai Worker', applicantName: 'Rani Bai',   phone: '87654XXXXX', skills: ['Silai'],          matchScore: 78, trustScore: 70, status: 'shortlisted', appliedAt: '2025-04-01', city: 'Surat' },
  { id: 3, jobId: 2, jobTitle: 'Factory Helper', applicantName: 'Priya Sharma', phone: '76543XXXXX', skills: ['Factory Work', 'Packing'], matchScore: 85, trustScore: 90, status: 'pending', appliedAt: '2025-04-02', city: 'Bhopal' },
  { id: 4, jobId: 2, jobTitle: 'Factory Helper', applicantName: 'Mohan Kumar', phone: '65432XXXXX', skills: ['Kheti', 'Factory Work'], matchScore: 60, trustScore: 55, status: 'rejected', appliedAt: '2025-03-31', city: 'Indore' },
  { id: 5, jobId: 1, jobTitle: 'Silai Worker', applicantName: 'Kavita Devi', phone: '54321XXXXX', skills: ['Silai', 'Beauty Work'], matchScore: 88, trustScore: 80, status: 'pending', appliedAt: '2025-04-03', city: 'Surat' },
];

const STATUS_CFG = {
  pending:     { label: 'Pending',     cls: 'badge badge-warning' },
  shortlisted: { label: 'Shortlisted', cls: 'badge badge-success' },
  rejected:    { label: 'Rejected',    cls: 'badge badge-error' },
  hired:       { label: 'Hired',       cls: 'badge badge-brand' },
};

function ScoreBadge({ score }) {
  const color = score >= 80 ? '#28a745' : score >= 60 ? '#ff9f43' : '#dc3545';
  const bg    = score >= 80 ? 'rgba(40,167,69,0.1)' : score >= 60 ? 'rgba(255,159,67,0.15)' : 'rgba(220,53,69,0.1)';
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 36, height: 36, borderRadius: '50%', background: bg, border: `2px solid ${color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem', color, fontFamily: "'DM Sans', sans-serif" }}>
        {score}
      </div>
    </div>
  );
}

export default function ViewApplicants() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [apps, setApps] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(jobId || 'all');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    getMyJobs().then(r => {
        const jobsData = r.data?.data || r.data?.jobs || r.data || [];
        const mapped = jobsData.map(j => ({ id: j._id || j.id, jobTitle: j.title || j.jobTitle }));
        setJobs(mapped);
    }).catch(() => setJobs([{ id: 1, jobTitle: 'Silai Worker' }, { id: 2, jobTitle: 'Factory Helper' }]));
    fetchApps();
  }, [selectedJob]);

  const fetchApps = () => {
    const call = selectedJob !== 'all' ? getApplicants(selectedJob) : getAllApplications();
    call.then(r => setApps(r.data || [])).catch(() => setApps(MOCK_APPS));
  };

  const handleStatus = async (appId, status) => {
    try { await updateApplicantStatus(appId, status); } catch {}
    setApps(prev => prev.map(a => (a._id === appId || a.id === appId) ? { ...a, status } : a));
  };

  const filtered = apps?.filter(a => statusFilter === 'all' || a.status === statusFilter) || [];

  return (
    <EmployerLayout title="Applicants" subtitle="Review and manage all job applications">
      {/* Filters bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', flex: '0 0 auto' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-3)' }}>Job:</span>
          <select value={selectedJob} onChange={e => setSelectedJob(e.target.value)}
            style={{ border: 'none', outline: 'none', fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: '0.88rem', color: 'var(--brand)', background: 'transparent', cursor: 'pointer' }}>
            <option value="all">All Jobs</option>
            {jobs.map(j => <option key={j.id} value={j.id}>{j.jobTitle}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {['all', 'pending', 'shortlisted', 'rejected', 'hired'].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              style={{ padding: '8px 16px', borderRadius: 100, border: `1.5px solid ${statusFilter === s ? 'var(--brand)' : 'var(--border)'}`, background: statusFilter === s ? 'var(--brand)' : 'white', color: statusFilter === s ? 'white' : 'var(--text-2)', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit', textTransform: 'capitalize' }}>
              {s === 'all' ? 'All' : s}
            </button>
          ))}
        </div>

        <div style={{ marginLeft: 'auto', padding: '8px 16px', background: 'var(--accent)', borderRadius: 100, fontSize: '0.82rem', fontWeight: 700, color: 'var(--brand)' }}>
          {filtered.length} Applicant{filtered.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          {!apps ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '60px 24px', flexDirection: 'column' }}>
              <div className="spinner"></div>
              <p style={{ color: 'var(--text-3)' }}>Loading applicants...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 24px' }}>
              <div style={{ fontSize: '3rem', marginBottom: 12 }}>📭</div>
              <p style={{ fontWeight: 700, color: 'var(--text-1)', marginBottom: 6 }}>No applicants found</p>
              <p style={{ color: 'var(--text-3)', fontSize: '0.88rem' }}>Try changing the filter above</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Location</th>
                  <th>Skills</th>
                  <th>Match Score</th>
                  <th>Trust Score</th>
                  <th>Applied</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(app => {
                  const sc = STATUS_CFG[app.status] || STATUS_CFG.pending;
                  const appId = app._id || app.id;
                  return (
                    <tr key={appId}>
                      {/* Applicant */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--brand)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.78rem', flexShrink: 0 }}>
                            {app.applicantName?.split(' ').map(w => w[0]).join('').slice(0, 2)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--text-1)', fontSize: '0.9rem' }}>{app.applicantName}</div>
                            <div style={{ color: 'var(--text-3)', fontSize: '0.75rem', marginTop: 2 }}>{app.phone}</div>
                          </div>
                        </div>
                      </td>
                      {/* Location */}
                      <td style={{ color: 'var(--text-2)', fontSize: '0.88rem' }}>📍 {app.city || 'Bhopal'}</td>
                      {/* Skills */}
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {(app.skills || []).slice(0, 2).map(s => (
                            <span key={s} style={{ padding: '3px 10px', borderRadius: 100, background: 'var(--accent)', color: 'var(--brand)', fontSize: '0.72rem', fontWeight: 700, border: '1px solid rgba(122,21,32,0.15)' }}>{s}</span>
                          ))}
                          {(app.skills || []).length > 2 && <span style={{ color: 'var(--text-3)', fontSize: '0.75rem', alignSelf: 'center' }}>+{app.skills.length - 2}</span>}
                        </div>
                      </td>
                      {/* Match Score */}
                      <td><ScoreBadge score={app.matchScore || 85} /></td>
                      {/* Trust Score */}
                      <td><ScoreBadge score={app.trustScore || 90} /></td>
                      {/* Date */}
                      <td style={{ color: 'var(--text-3)', fontSize: '0.82rem' }}>{app.appliedAt || 'Today'}</td>
                      {/* Status */}
                      <td><span className={sc.cls}>{sc.label}</span></td>
                      {/* Actions */}
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          {app.status === 'pending' && <>
                            <button onClick={() => handleStatus(appId, 'shortlisted')} className="btn-primary" style={{ padding: '6px 14px', fontSize: '0.78rem' }}>✓ Shortlist</button>
                            <button onClick={() => handleStatus(appId, 'rejected')} className="btn-secondary" style={{ padding: '6px 14px', fontSize: '0.78rem', borderColor: 'var(--error)', color: 'var(--error)' }}>✕ Reject</button>
                          </>}
                          {app.status === 'shortlisted' && (
                            <button onClick={() => handleStatus(appId, 'hired')} className="btn-primary" style={{ padding: '6px 14px', fontSize: '0.78rem', background: 'var(--success)', borderColor: 'var(--success)' }}>Mark Hired</button>
                          )}
                          <a href={`tel:+91${app.phone?.replace(/X/g, '0')}`}
                            style={{ padding: '6px 12px', borderRadius: 10, background: '#e8f5e9', color: '#28a745', textDecoration: 'none', fontWeight: 700, fontSize: '0.78rem' }}>📞</a>
                          <a href={`https://wa.me/91${app.phone?.replace(/X/g, '0')}`} target="_blank" rel="noreferrer"
                            style={{ padding: '6px 12px', borderRadius: 10, background: '#e8f5e9', color: '#25d366', textDecoration: 'none', fontWeight: 700, fontSize: '0.78rem' }}>💬</a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </EmployerLayout>
  );
}
