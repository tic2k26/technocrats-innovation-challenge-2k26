import React, { useState, useEffect } from 'react';
import '../styles/dashboard.scss';
import '../styles/components.scss';

const SKILLS_LIST = [
  "Silai", "Cooking", "Cleaning", "Packing", "Farming",
  "Teaching", "Nursing Help", "Data Entry", "Beauty Work", "Factory Work"
];

const MLTestPanel = () => {
  const [baseUrl, setBaseUrl] = useState(import.meta.env.VITE_ML_URL || 'http://localhost:8000');
  const [mlStatus, setMlStatus] = useState(null);

  // Keep track of all results
  const [results, setResults] = useState({
    trust: null,
    resume: null,
    sos: null,
    match: null
  });

  const updateResult = (key, data, error = false, timeMs = 0) => {
    setResults(prev => ({
      ...prev,
      [key]: { data, error, timeMs, timestamp: new Date().toLocaleTimeString() }
    }));
  };

  // Section 1: Trust Score
  const [trustForm, setTrustForm] = useState({
    isVerified: true,
    avgRating: 4.2,
    totalHired: 12,
    complaints: 0,
    accountAgeDays: 90,
    totalJobsPosted: 4
  });

  const testTrustScore = async () => {
    const start = performance.now();
    try {
      const res = await fetch(`${baseUrl}/trust-score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trustForm)
      });
      const data = await res.json();
      updateResult('trust', data, !res.ok, performance.now() - start);
    } catch (err) {
      updateResult('trust', err.toString(), true, performance.now() - start);
    }
  };

  // Section 2: Resume Generator
  const [resumeForm, setResumeForm] = useState({
    name: "Sunita Devi",
    phone: "9876543210",
    skills: ["Silai", "Cooking"],
    area: "Bhopal, MP",
    experience: 3,
    language: "hindi"
  });

  const toggleSkill = (formKey, skill) => {
    if (formKey === 'resume') {
      const newSkills = resumeForm.skills.includes(skill) 
        ? resumeForm.skills.filter(s => s !== skill) 
        : [...resumeForm.skills, skill];
      setResumeForm({ ...resumeForm, skills: newSkills });
    } else if (formKey === 'userMatch') {
      const newSkills = matchForm.userSkills.includes(skill)
        ? matchForm.userSkills.filter(s => s !== skill)
        : [...matchForm.userSkills, skill];
      setMatchForm({ ...matchForm, userSkills: newSkills });
    } else if (formKey === 'jobMatch') {
      const newSkills = matchForm.jobSkills.includes(skill)
        ? matchForm.jobSkills.filter(s => s !== skill)
        : [...matchForm.jobSkills, skill];
      setMatchForm({ ...matchForm, jobSkills: newSkills });
    }
  };

  const testResumeGenerator = async () => {
    const start = performance.now();
    setResults(prev => ({ ...prev, resume: { loading: true } }));
    try {
      const res = await fetch(`${baseUrl}/generate-resume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resumeForm)
      });
      const data = await res.json();
      updateResult('resume', data, !res.ok, performance.now() - start);
    } catch (err) {
      updateResult('resume', err.toString(), true, performance.now() - start);
    }
  };

  // Section 3: SOS Trigger
  const [sosForm, setSosForm] = useState({
    user_name: "Test User",
    lat: 23.2599,
    lng: 77.4126,
    emergency_contact: "",
    userId: "test_user_001"
  });

  const testSosTrigger = async () => {
    const start = performance.now();
    try {
      const res = await fetch(`${baseUrl}/sos/trigger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sosForm)
      });
      const data = await res.json();
      updateResult('sos', data, !res.ok, performance.now() - start);
    } catch (err) {
      updateResult('sos', err.toString(), true, performance.now() - start);
    }
  };

  // Section 4: Job Match Score
  const [matchForm, setMatchForm] = useState({
    userSkills: ["Silai", "Cooking"],
    userLat: 23.2599,
    userLng: 77.4126,
    jobSkills: ["Silai", "Packing"],
    jobLat: 23.27,
    jobLng: 77.40
  });

  const testMatchScore = async () => {
    const start = performance.now();
    try {
      const payload = {
        user_skills: matchForm.userSkills,
        job_skills: matchForm.jobSkills,
        user_lat: matchForm.userLat,
        user_lng: matchForm.userLng,
        job_lat: matchForm.jobLat,
        job_lng: matchForm.jobLng
      };
      const res = await fetch(`${baseUrl}/job-match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      updateResult('match', data, !res.ok, performance.now() - start);
    } catch (err) {
      updateResult('match', err.toString(), true, performance.now() - start);
    }
  };

  // Run all tests
  const runAllTests = () => {
    testTrustScore();
    testResumeGenerator();
    testMatchScore();
    if (sosForm.emergency_contact) testSosTrigger();
  };

  // Status check ping
  useEffect(() => {
    const pingStatus = async () => {
      try {
        const res = await fetch(`${baseUrl}/`);
        setMlStatus(res.ok);
      } catch (err) {
        setMlStatus(false);
      }
    };
    
    pingStatus();
    const interval = setInterval(pingStatus, 5000);
    return () => clearInterval(interval);
  }, [baseUrl]);

  // Utility to render result card output
  const renderResult = (key) => {
    const res = results[key];
    if (!res) return <div style={{padding:'16px', color:'#777'}}>No test run yet.</div>;
    if (res.loading) return <div style={{padding:'16px', color:'#f39c12', fontWeight:'bold'}}>⏳ AI Action Processing (Might take 5-10s)...</div>;

    return (
      <div style={{ background: '#2d2d2d', color: '#eee', borderRadius: '8px', padding: '16px', marginTop: '16px', overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{color: res.error ? '#ff4757' : '#2ed573', fontWeight: 'bold'}}>
            {res.error ? 'ERROR' : '200 OK'}
          </span>
          <span style={{color: '#aaa', fontSize: '12px'}}>
            ⏱️ {Math.round(res.timeMs)}ms | 🕒 {res.timestamp}
          </span>
        </div>
        <pre style={{ margin:0, fontSize: '13px', whiteSpace: 'pre-wrap' }}>
          {typeof res.data === 'object' ? JSON.stringify(res.data, null, 2) : res.data}
        </pre>
      </div>
    );
  };

  return (
    <div style={{ background: '#f4f6F8', minHeight: '100vh', padding: '24px', fontFamily: '"DM Sans", sans-serif' }}>
      
      {/* Top Header & Global Status */}
      <div className="content-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ margin: 0, color: '#7a1520', fontFamily: '"Playfair Display", serif' }}>ML Developer Test Panel</h1>
          <p style={{ margin: '4px 0 0 0', color: '#666' }}>Internal Debug Interface for Python Endpoints</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', color: '#555', fontWeight: 'bold' }}>Server URL:</span>
            <input 
              value={baseUrl} 
              onChange={e => setBaseUrl(e.target.value)}
              style={{ padding: '8px', borderRadius: '8px', border: '1px solid #ccc' }}
            />
          </div>
          <div style={{
            background: mlStatus === null ? '#eee' : mlStatus ? '#e6f4ea' : '#fce8e6',
            color: mlStatus === null ? '#666' : mlStatus ? '#1e8e3e' : '#d93025',
            padding: '8px 16px', borderRadius: '20px', fontWeight: 'bold', fontSize: '14px'
          }}>
            {mlStatus === null ? 'Pinging...' : mlStatus ? 'ML Service Online' : 'ML Service Offline'}
          </div>
          <button className="btn btn-primary" onClick={runAllTests}>Run All Tests 🚀</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))', gap: '24px' }}>

        {/* 1. TRUST SCORE CARD */}
        <div className="content-card">
          <div className="card-header">
            <h3>POST /trust-score</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <label style={{display:'flex', alignItems:'center', gap:'8px', fontWeight:'bold', fontSize:'14px'}}>
              <input type="checkbox" checked={trustForm.isVerified} onChange={e => setTrustForm({...trustForm, isVerified: e.target.checked})} style={{accentColor:'#7a1520'}} />
              isVerified
            </label>
            <div>
              <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block', marginBottom:'4px'}}>avgRating: {trustForm.avgRating}</label>
              <input type="range" min="0" max="5" step="0.1" value={trustForm.avgRating} onChange={e => setTrustForm({...trustForm, avgRating: parseFloat(e.target.value)})} style={{width:'100%', accentColor:'#7a1520'}} />
            </div>
            <div style={{display:'flex', gap:'12px'}}>
              <div style={{flex:1}}>
                <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block'}}>totalHired</label>
                <input type="number" value={trustForm.totalHired} onChange={e => setTrustForm({...trustForm, totalHired: parseInt(e.target.value)||0})} style={{width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid #ccc'}} />
              </div>
              <div style={{flex:1}}>
                <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block'}}>complaints</label>
                <input type="number" value={trustForm.complaints} onChange={e => setTrustForm({...trustForm, complaints: parseInt(e.target.value)||0})} style={{width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid #ccc'}} />
              </div>
            </div>
            <div style={{display:'flex', gap:'12px'}}>
              <div style={{flex:1}}>
                <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block'}}>accountAgeDays</label>
                <input type="number" value={trustForm.accountAgeDays} onChange={e => setTrustForm({...trustForm, accountAgeDays: parseInt(e.target.value)||0})} style={{width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid #ccc'}} />
              </div>
              <div style={{flex:1}}>
                <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block'}}>totalJobsPosted</label>
                <input type="number" value={trustForm.totalJobsPosted} onChange={e => setTrustForm({...trustForm, totalJobsPosted: parseInt(e.target.value)||0})} style={{width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid #ccc'}} />
              </div>
            </div>
            <button className="btn btn-outline" style={{marginTop:'8px', width:'100%', borderColor:'#7a1520', color:'#7a1520'}} onClick={testTrustScore}>Test /trust-score</button>
          </div>
          {renderResult('trust')}
          {results.trust?.data?.score !== undefined && (
            <div style={{marginTop:'16px', background:'#fdf7f0', padding:'16px', borderRadius:'8px', border:'1px solid #eee', textAlign:'center'}}>
              <div style={{fontSize:'32px', fontWeight:'bold', color: results.trust.data.color || '#333'}}>{results.trust.data.score}</div>
              <div style={{fontSize:'16px', fontWeight:'bold'}}>{results.trust.data.label}</div>
              <div style={{width:'100%', height:'8px', background:'#ddd', borderRadius:'4px', marginTop:'8px'}}>
                <div style={{width:`${results.trust.data.score}%`, height:'100%', background:results.trust.data.color, borderRadius:'4px'}}></div>
              </div>
            </div>
          )}
        </div>

        {/* 2. RESUME GENERATOR CARD */}
        <div className="content-card">
          <div className="card-header">
            <h3>POST /generate-resume</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{display:'flex', gap:'12px'}}>
              <div style={{flex:1}}>
                <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block'}}>name</label>
                <input type="text" value={resumeForm.name} onChange={e => setResumeForm({...resumeForm, name: e.target.value})} style={{width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid #ccc'}} />
              </div>
              <div style={{flex:1}}>
                <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block'}}>phone</label>
                <input type="text" value={resumeForm.phone} onChange={e => setResumeForm({...resumeForm, phone: e.target.value})} style={{width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid #ccc'}} />
              </div>
            </div>
            <div>
              <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block', marginBottom:'4px'}}>skills</label>
              <div style={{display:'flex', flexWrap:'wrap', gap:'6px'}}>
                {SKILLS_LIST.map(skill => (
                  <button 
                    key={skill} 
                    onClick={() => toggleSkill('resume', skill)}
                    style={{
                      padding:'4px 8px', borderRadius:'12px', fontSize:'11px', border:'1px solid #7a1520', cursor:'pointer',
                      background: resumeForm.skills.includes(skill) ? '#7a1520' : '#fff',
                      color: resumeForm.skills.includes(skill) ? '#fff' : '#7a1520'
                    }}
                  >{skill}</button>
                ))}
              </div>
            </div>
            <div style={{display:'flex', gap:'12px'}}>
              <div style={{flex:2}}>
                <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block'}}>area</label>
                <input type="text" value={resumeForm.area} onChange={e => setResumeForm({...resumeForm, area: e.target.value})} style={{width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid #ccc'}} />
              </div>
              <div style={{flex:1}}>
                <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block'}}>exp (yrs)</label>
                <input type="number" value={resumeForm.experience} onChange={e => setResumeForm({...resumeForm, experience: parseInt(e.target.value)||0})} style={{width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid #ccc'}} />
              </div>
            </div>
            <div style={{display:'flex', gap:'16px', alignItems:'center'}}>
              <span style={{fontSize:'13px', fontWeight:'bold', color:'#555'}}>language:</span>
              <label><input type="radio" value="hindi" checked={resumeForm.language==='hindi'} onChange={() => setResumeForm({...resumeForm, language:'hindi'})} style={{accentColor:'#7a1520'}} /> Hindi</label>
              <label><input type="radio" value="english" checked={resumeForm.language==='english'} onChange={() => setResumeForm({...resumeForm, language:'english'})} style={{accentColor:'#7a1520'}} /> English</label>
            </div>
            <button className="btn btn-outline" style={{marginTop:'8px', width:'100%', borderColor:'#7a1520', color:'#7a1520'}} onClick={testResumeGenerator}>Test /generate-resume</button>
          </div>
          {renderResult('resume')}
          {results.resume?.data?.resume && (
            <div style={{marginTop:'16px', background:'#fff', padding:'24px', borderRadius:'4px', border:'1px solid #ddd', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', position:'relative'}}>
              <pre style={{margin:0, whiteSpace:'pre-wrap', fontFamily:'"DM Sans", sans-serif', fontSize:'13px'}}>{results.resume.data.resume}</pre>
              <button className="btn btn-primary btn-sm" onClick={() => navigator.clipboard.writeText(results.resume.data.resume)} style={{position:'absolute', top:'10px', right:'10px'}}>Copy</button>
            </div>
          )}
        </div>

        {/* 3. SOS TRIGGER CARD */}
        <div className="content-card">
          <div className="card-header">
            <h3>POST /sos/trigger</h3>
          </div>
          <div style={{ background: '#fce8e6', border: '1px solid #dc3545', padding: '12px', borderRadius: '8px', color: '#dc3545', fontWeight: 'bold', fontSize: '13px', marginBottom: '16px' }}>
            ⚠️ WARNING: THIS WILL MAKE A REAL PHONE CALL. Only use with your own test number or leave blank to test failure.
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{display:'flex', gap:'12px'}}>
              <div style={{flex:1}}>
                <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block'}}>userName</label>
                <input type="text" value={sosForm.user_name} onChange={e => setSosForm({...sosForm, user_name: e.target.value})} style={{width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid #ccc'}} />
              </div>
              <div style={{flex:1}}>
                <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block'}}>emergencyContact</label>
                <input type="text" placeholder="+91..." value={sosForm.emergency_contact} onChange={e => setSosForm({...sosForm, emergency_contact: e.target.value})} style={{width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid #ccc'}} />
              </div>
            </div>
            <div style={{display:'flex', gap:'12px'}}>
              <div style={{flex:1}}>
                <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block'}}>lat</label>
                <input type="number" step="0.0001" value={sosForm.lat} onChange={e => setSosForm({...sosForm, lat: parseFloat(e.target.value)||0})} style={{width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid #ccc'}} />
              </div>
              <div style={{flex:1}}>
                <label style={{fontSize:'13px', fontWeight:'bold', color:'#555', display:'block'}}>lng</label>
                <input type="number" step="0.0001" value={sosForm.lng} onChange={e => setSosForm({...sosForm, lng: parseFloat(e.target.value)||0})} style={{width:'100%', padding:'8px', borderRadius:'6px', border:'1px solid #ccc'}} />
              </div>
            </div>
            <button className="btn btn-primary" style={{marginTop:'8px', width:'100%', background:'#dc3545'}} onClick={testSosTrigger}>Trigger Test SOS Call 🚨</button>
          </div>
          {renderResult('sos')}
        </div>

        {/* 4. JOB MATCH SCORE CARD */}
        <div className="content-card">
          <div className="card-header">
            <h3>POST /job-match</h3>
          </div>
          <div style={{ display: 'flex', gap: '20px' }}>
            
            {/* User Column */}
            <div style={{ flex: 1, background: '#f8f9fa', padding: '16px', borderRadius: '12px', border: '1px solid #eee' }}>
              <h4 style={{margin:'0 0 12px 0', color:'#7a1520'}}>User Data</h4>
              <div>
                <label style={{fontSize:'12px', fontWeight:'bold', color:'#555', display:'block', marginBottom:'4px'}}>userSkills</label>
                <div style={{display:'flex', flexWrap:'wrap', gap:'4px', marginBottom:'12px'}}>
                  {SKILLS_LIST.map(skill => (
                    <button key={`u-${skill}`} onClick={() => toggleSkill('userMatch', skill)}
                      style={{ padding:'2px 6px', borderRadius:'6px', fontSize:'10px', border:'1px solid #7a1520', cursor:'pointer',
                        background: matchForm.userSkills.includes(skill) ? '#7a1520' : '#fff',
                        color: matchForm.userSkills.includes(skill) ? '#fff' : '#7a1520'
                      }}>{skill}</button>
                  ))}
                </div>
              </div>
              <div style={{display:'flex', gap:'8px'}}>
                <div style={{flex:1}}>
                  <label style={{fontSize:'12px', fontWeight:'bold', color:'#555'}}>userLat</label>
                  <input type="number" step="0.01" value={matchForm.userLat} onChange={e => setMatchForm({...matchForm, userLat: parseFloat(e.target.value)||0})} style={{width:'100%', padding:'6px', fontSize:'12px'}} />
                </div>
                <div style={{flex:1}}>
                  <label style={{fontSize:'12px', fontWeight:'bold', color:'#555'}}>userLng</label>
                  <input type="number" step="0.01" value={matchForm.userLng} onChange={e => setMatchForm({...matchForm, userLng: parseFloat(e.target.value)||0})} style={{width:'100%', padding:'6px', fontSize:'12px'}} />
                </div>
              </div>
            </div>

            {/* Job Column */}
            <div style={{ flex: 1, background: '#fdf7f0', padding: '16px', borderRadius: '12px', border: '1px solid #e0d0c0' }}>
              <h4 style={{margin:'0 0 12px 0', color:'#c8643c'}}>Job Data</h4>
              <div>
                <label style={{fontSize:'12px', fontWeight:'bold', color:'#555', display:'block', marginBottom:'4px'}}>jobSkills</label>
                <div style={{display:'flex', flexWrap:'wrap', gap:'4px', marginBottom:'12px'}}>
                  {SKILLS_LIST.map(skill => (
                    <button key={`j-${skill}`} onClick={() => toggleSkill('jobMatch', skill)}
                      style={{ padding:'2px 6px', borderRadius:'6px', fontSize:'10px', border:'1px solid #c8643c', cursor:'pointer',
                        background: matchForm.jobSkills.includes(skill) ? '#c8643c' : '#fff',
                        color: matchForm.jobSkills.includes(skill) ? '#fff' : '#c8643c'
                      }}>{skill}</button>
                  ))}
                </div>
              </div>
              <div style={{display:'flex', gap:'8px'}}>
                <div style={{flex:1}}>
                  <label style={{fontSize:'12px', fontWeight:'bold', color:'#555'}}>jobLat</label>
                  <input type="number" step="0.01" value={matchForm.jobLat} onChange={e => setMatchForm({...matchForm, jobLat: parseFloat(e.target.value)||0})} style={{width:'100%', padding:'6px', fontSize:'12px'}} />
                </div>
                <div style={{flex:1}}>
                  <label style={{fontSize:'12px', fontWeight:'bold', color:'#555'}}>jobLng</label>
                  <input type="number" step="0.01" value={matchForm.jobLng} onChange={e => setMatchForm({...matchForm, jobLng: parseFloat(e.target.value)||0})} style={{width:'100%', padding:'6px', fontSize:'12px'}} />
                </div>
              </div>
            </div>

          </div>
          <button className="btn btn-outline" style={{marginTop:'16px', width:'100%', borderColor:'#7a1520', color:'#7a1520'}} onClick={testMatchScore}>Test /job-match</button>
          
          {renderResult('match')}
          {results.match?.data?.matchScore !== undefined && (
            <div style={{marginTop:'16px', background:'#fff', padding:'16px', borderRadius:'12px', border:'1px solid #eee', display:'flex', alignItems:'center', gap:'16px'}}>
              <div style={{
                width:'60px', height:'60px', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'20px', fontWeight:'bold', color:'#fff',
                background: results.match.data.matchScore >= 70 ? '#28a745' : results.match.data.matchScore >= 50 ? '#f39c12' : '#dc3545'
              }}>
                {results.match.data.matchScore}%
              </div>
              <div style={{flex:1, fontSize:'14px', color:'#444', fontStyle:'italic'}}>
                "{results.match.data.reason}"
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default MLTestPanel;
