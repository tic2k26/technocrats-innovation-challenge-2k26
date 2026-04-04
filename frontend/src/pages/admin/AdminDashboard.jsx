import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [sosLogs, setSosLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check auth
    if (localStorage.getItem('isAdmin') !== 'true') {
      navigate('/admin/login');
      return;
    }

    const fetchData = async () => {
      try {
        const ML_URL = import.meta.env.VITE_ML_URL || 'http://localhost:8000';
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

        const [resJobs, resSos] = await Promise.all([
          fetch(`${ML_URL}/jobs`),
          fetch(`${API_URL}/api/sos_logs`)
        ]);

        const dataJobs = await resJobs.json();
        setJobs(dataJobs || []);

        const dataSos = await resSos.json();
        if (dataSos.success) setSosLogs(dataSos.logs || []);
      } catch (error) {
        console.error("Error fetching data for admin", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('isAdmin');
    navigate('/admin/login');
  };

  const totalJobs = jobs.length;
  // Calculate unique employers
  const uniqueEmployers = new Set(jobs.map(j => j.company || j.companyName)).size;

  return (
    <div style={{
      minHeight: '100vh', backgroundColor: '#f2e8da', 
      fontFamily: '"DM Sans", sans-serif', padding: '24px',
      paddingBottom: '80px', boxSizing: 'border-box'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ color: '#8B1A1A', fontFamily: '"Playfair Display", serif', margin: 0, fontSize: '24px' }}>Dashboard</h1>
        <button onClick={handleLogout} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #8B1A1A', background: 'transparent', color: '#8B1A1A', cursor: 'pointer', fontWeight: 'bold' }}>Logout</button>
      </div>

      {loading ? (
        <p style={{ textAlign: 'center', color: '#8B1A1A' }}>Loading data...</p>
      ) : (
        <>
          {/* STATS CARDS */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '32px' }}>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <button 
                onClick={() => navigate('/sos/voice')}
                style={{ width: '100%', padding: '12px', borderRadius: '12px', backgroundColor: '#7a1520', color: 'white', border: 'none', fontWeight: 'bold', cursor: 'pointer' }}
              >
                🎙️ Start Live Audio Monitoring
              </button>
            </div>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
              <h3 style={{ margin: '0 0 8px 0', color: '#666', fontSize: '13px' }}>Total Users</h3>
              <p style={{ margin: 0, fontSize: '28px', fontWeight: 'bold', color: '#333' }}>1,247</p>
            </div>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
              <h3 style={{ margin: '0 0 8px 0', color: '#666', fontSize: '13px' }}>Total Jobs</h3>
              <p style={{ margin: 0, fontSize: '28px', fontWeight: 'bold', color: '#333' }}>{totalJobs}</p>
            </div>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
              <h3 style={{ margin: '0 0 8px 0', color: '#666', fontSize: '13px' }}>Total Apps</h3>
              <p style={{ margin: 0, fontSize: '28px', fontWeight: 'bold', color: '#333' }}>342</p>
            </div>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
              <h3 style={{ margin: '0 0 8px 0', color: '#dc3545', fontSize: '13px' }}>SOS Alerts</h3>
              <p style={{ margin: 0, fontSize: '28px', fontWeight: 'bold', color: '#dc3545' }}>{sosLogs.length}</p>
            </div>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', gridColumn: 'span 2' }}>
              <h3 style={{ margin: '0 0 8px 0', color: '#666', fontSize: '13px' }}>Unique Employers</h3>
              <p style={{ margin: 0, fontSize: '28px', fontWeight: 'bold', color: '#333' }}>{uniqueEmployers}</p>
            </div>
          </div>

          {/* RECENT SOS ALERTS */}
          <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', overflow: 'hidden', marginBottom: '32px' }}>
            <h2 style={{ padding: '20px', margin: 0, borderBottom: '1px solid #eee', fontSize: '18px', color: '#dc3545' }}>⚠️ Live SOS Alerts</h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: '#fff5f5', color: '#dc3545' }}>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', fontSize: '13px' }}>User</th>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', fontSize: '13px' }}>Location</th>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', fontSize: '13px' }}>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {sosLogs.length > 0 ? sosLogs.map((log, idx) => (
                    <tr key={log._id || idx} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '12px 16px', fontSize: '13px', color: '#333', fontWeight: 'bold' }}>
                        <div>{log.name}</div>
                        <div style={{ fontSize: '11px', color: '#666' }}>{log.userPhone}</div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '13px', color: '#666' }}>
                        {log.lat ? (
                          <a href={`https://www.google.com/maps?q=${log.lat},${log.lng}`} target="_blank" rel="noreferrer" style={{ color: '#0066cc', textDecoration: 'none' }}>
                            📍 View on Map
                          </a>
                        ) : 'No GPS'}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '12px', color: '#999' }}>
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="3" style={{ padding: '20px', textAlign: 'center', color: '#999', fontSize: '14px' }}>No SOS alerts recorded.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* RECENT JOBS TABLE */}
          <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
            <h2 style={{ padding: '20px', margin: 0, borderBottom: '1px solid #eee', fontSize: '18px', color: '#8B1A1A' }}>Recent Jobs</h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: '#fdf7f0', color: '#8B1A1A' }}>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', fontSize: '13px' }}>Title</th>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', fontSize: '13px' }}>Employer</th>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', fontSize: '13px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job, idx) => (
                    <tr key={job.id || idx} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '12px 16px', fontSize: '13px', color: '#333', fontWeight: '500' }}>{job.title}</td>
                      <td style={{ padding: '12px 16px', fontSize: '13px', color: '#666' }}>
                        <div>{job.company || job.companyName || 'Unknown'}</div>
                        <div style={{ fontSize: '11px', color: '#aaa', marginTop: '2px' }}>{job.location || job.area || 'Bhopal'}</div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ 
                          padding: '4px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold',
                          backgroundColor: job.isVerified ? '#d4edda' : '#fff3cd',
                          color: job.isVerified ? '#155724' : '#856404'
                        }}>
                          {job.isVerified ? 'Active' : 'Pending'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {jobs.length === 0 && (
                    <tr>
                      <td colSpan="3" style={{ padding: '20px', textAlign: 'center', color: '#999', fontSize: '14px' }}>No jobs found in database.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
