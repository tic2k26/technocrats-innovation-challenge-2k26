import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import EmployerLayout from '../../components/employer_portal/EmployerLayout';
import { EmployerAuthContext } from '../../context/EmployerAuthContext';
import { postJob } from '../../utils/employerApi';
import { motion, AnimatePresence } from 'framer-motion';

const containerVars = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVars = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

const SKILLS = [
  { label: 'Silai (Stitching)', emoji: '🧵' }, { label: 'Khana banana', emoji: '🍳' },
  { label: 'Safai (Cleaning)', emoji: '🧹' },  { label: 'Packing', emoji: '📦' },
  { label: 'Kheti (Farming)', emoji: '🌾' },   { label: 'Data Entry', emoji: '💻' },
  { label: 'Factory Work', emoji: '🏭' },       { label: 'Nursing Help', emoji: '🏥' },
  { label: 'Beauty Work', emoji: '💄' },        { label: 'Teaching', emoji: '📚' },
];
const JOB_TYPES = ['Daily Wage', 'Part-time', 'Full-time', 'Contract'];

const Label = ({ children }) => (
  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.83rem', color: 'var(--text-2)', marginBottom: 8 }}>{children}</label>
);

const Section = ({ n, title, children }) => (
  <motion.div variants={itemVars} className="card" style={{ padding: '28px', marginBottom: 20, position: 'relative', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: 4, background: 'var(--brand)' }}></div>
    <div style={{ paddingLeft: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div style={{ width: 30, height: 30, borderRadius: 10, background: 'var(--brand)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem', flexShrink: 0 }}>{n}</div>
        <h3 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-1)', margin: 0 }}>{title}</h3>
      </div>
      {children}
    </div>
  </motion.div>
);

export default function PostJob() {
  const { employer } = useContext(EmployerAuthContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({
    jobTitle: '', jobType: 'Daily Wage', salaryMin: '', salaryMax: '', salaryType: 'Per Day',
    workingHours: '', numberOfOpenings: 1, requiredSkills: [], description: '',
    location: '', country: 'India', contactNumber: employer?.phone || '', companyName: employer?.companyName || '',
    jobImage: null, jobImageFile: null
  });
  const [gps, setGps] = useState('idle');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [draftPrompt, setDraftPrompt] = useState(false);
  const [toast, setToast] = useState('');
  const [toastType, setToastType] = useState('success');

  useEffect(() => { if (localStorage.getItem('jobDraft')) setDraftPrompt(true); }, []);
  useEffect(() => {
    const t = setInterval(() => { if (form.jobTitle) localStorage.setItem('jobDraft', JSON.stringify(form)); }, 30000);
    return () => clearInterval(t);
  }, [form]);

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    if (v && errors[k]) setErrors(e => ({ ...e, [k]: false }));
  };
  const toggleSkill = (s) => set('requiredSkills', form.requiredSkills.includes(s) ? form.requiredSkills.filter(x => x !== s) : [...form.requiredSkills, s]);

  const detectGps = () => {
    console.log('🔍 Checking geolocation support...');
    console.log('📡 Current URL:', window.location.href);
    console.log('🔒 Is HTTPS:', window.location.protocol === 'https:');
    
    // Check if running on localhost (allowed for HTTP)
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const isSecure = window.location.protocol === 'https:';
    
    if (!isLocalhost && !isSecure) {
      console.error('❌ Geolocation requires HTTPS (except localhost)');
      setGps('error');
      setToast('🔒 Geolocation requires HTTPS. Use localhost or secure connection.');
      setToastType('error');
      return;
    }
    
    if (!navigator || !navigator.geolocation) {
      console.error('❌ Geolocation not available on this browser');
      setGps('error');
      setToast('❌ Geolocation not supported on this browser. Please enter location manually.');
      setToastType('error');
      return;
    }
    
    setGps('loading');
    console.log('📍 Requesting GPS location...');
    
    const successCallback = (position) => {
      try {
        const { latitude, longitude, accuracy } = position.coords;
        const locationStr = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
        console.log('✅ GPS Location detected:', locationStr, 'Accuracy:', accuracy.toFixed(0) + 'm');
        set('location', locationStr);
        setGps('done');
        setErrors(e => ({ ...e, location: false }));
        setToast('✅ Location detected successfully! 📍');
        setToastType('success');
      } catch (err) {
        console.error('❌ Error processing location:', err);
        setGps('error');
        setToast('❌ Error processing location. Please try again.');
        setToastType('error');
      }
    };

    const errorCallback = (error) => {
      console.error('❌ GPS Error Code:', error.code, 'Message:', error.message);
      setGps('error');
      let errorMsg = '❌ Could not detect location';
      
      if (error.code === 1) { // PERMISSION_DENIED
        errorMsg = '📍 Location permission denied. Enable location in browser settings → Site Settings → Location';
      } else if (error.code === 2) { // POSITION_UNAVAILABLE
        errorMsg = '📍 Location unavailable. Try enabling WiFi or try again later.';
      } else if (error.code === 3) { // TIMEOUT
        errorMsg = '📍 Location detection timed out (15s). Please enter location manually.';
      }
      
      setToast(errorMsg);
      setToastType('error');
    };

    const options = {
      enableHighAccuracy: true,
      timeout: 15000, // 15 seconds
      maximumAge: 0 // Don't use cached positions
    };

    try {
      navigator.geolocation.getCurrentPosition(successCallback, errorCallback, options);
    } catch (err) {
      console.error('❌ Exception calling getCurrentPosition:', err);
      setGps('error');
      setToast('❌ An unexpected error occurred. Please enter location manually.');
      setToastType('error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.jobTitle) errs.jobTitle = true;
    if (!form.salaryMin) errs.salaryMin = true;
    if (!form.location) errs.location = true;
    
    setErrors(errs); 
    
    if (Object.keys(errs).length) { 
      setToast('Please fill in all required fields');
      setToastType('error');
      return; 
    }
    
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', form.jobTitle);
      formData.append('job_type', form.jobType);
      formData.append('price_min', form.salaryMin);
      if (form.salaryMax) formData.append('price_max', form.salaryMax);
      formData.append('salary_type', form.salaryType);
      formData.append('working_hours', form.workingHours);
      formData.append('number_of_openings', form.numberOfOpenings);
      formData.append('description', form.description);
      formData.append('location', form.location);
      formData.append('country', form.country);
      formData.append('company_name', form.companyName);
      formData.append('contact_number', form.contactNumber);
      
      form.requiredSkills.forEach(skill => {
        formData.append('required_skills', skill);
      });
      
      if (form.jobImageFile) {
        formData.append('image', form.jobImageFile);
      }

      console.log('📤 Submitting job with form data:');
      for (let [key, value] of formData.entries()) {
        console.log(`  ${key}: ${value instanceof File ? `File(${value.name})` : value}`);
      }

      const response = await postJob(formData);
      console.log('✅ Job posted successfully:', response.data);
      
      localStorage.removeItem('jobDraft');
      setToast('Job posted successfully! 🎉');
      setToastType('success');
      setTimeout(() => navigate('/employer/my-jobs'), 2000);
    } catch (err) {
      console.error('❌ Error posting job:', err);
      const errorMsg = err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to post job. Please try again.';
      setToast(errorMsg);
      setToastType('error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <EmployerLayout title="Post a Job" subtitle="Fill in the details to reach the right workers">
      {/* Toast */}
      {toast && (
        <div style={{ position: 'fixed', top: 80, right: 28, zIndex: 300, background: toastType === 'error' ? '#dc3545' : '#28a745', color: 'white', padding: '14px 22px', borderRadius: 14, fontWeight: 700, boxShadow: '0 8px 28px rgba(0,0,0,0.15)', fontSize: '0.9rem' }}>
          {toastType === 'error' ? '❌' : '✅'} {toast}
        </div>
      )}

      {/* Draft banner */}
      {draftPrompt && (
        <div style={{ background: '#fff8ee', border: '1px solid #ffe0b2', borderRadius: 14, padding: '14px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ color: '#c47800', fontWeight: 600, fontSize: '0.9rem', flex: 1 }}>💾 A saved draft was found.</span>
          <button onClick={() => { setForm(JSON.parse(localStorage.getItem('jobDraft'))); setDraftPrompt(false); }} style={{ padding: '8px 16px', fontFamily: 'inherit', cursor: 'pointer', fontWeight: 700, background: '#ff9f43', color: 'white', border: 'none', borderRadius: 10, fontSize: '0.82rem' }}>Continue</button>
          <button onClick={() => { localStorage.removeItem('jobDraft'); setDraftPrompt(false); }} style={{ fontFamily: 'inherit', cursor: 'pointer', fontWeight: 600, color: 'var(--text-3)', background: 'none', border: 'none', fontSize: '0.82rem' }}>Discard</button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, alignItems: 'start' }}>
        <form onSubmit={handleSubmit}>
          <motion.div variants={containerVars} initial="hidden" animate="show">

          <Section n="1" title="Basic Job Details">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <Label>Job Title *</Label>
                <input className="input" value={form.jobTitle} onChange={e => set('jobTitle', e.target.value)} placeholder="e.g. Silai Worker Chahiye"
                  style={{ borderColor: errors.jobTitle ? 'var(--error)' : '' }} />
                {errors.jobTitle && <p style={{ color: 'var(--error)', fontSize: '0.75rem', marginTop: 6 }}>Job title is required</p>}
              </div>
              <div>
                <Label>Job Type</Label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {JOB_TYPES.map(jt => (
                    <button key={jt} type="button" onClick={() => set('jobType', jt)}
                      style={{ padding: '10px', borderRadius: 12, border: `1.5px solid ${form.jobType === jt ? 'var(--brand)' : 'var(--border)'}`, background: form.jobType === jt ? 'var(--accent)' : 'white', color: form.jobType === jt ? 'var(--brand)' : 'var(--text-2)', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                      {jt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </Section>

          <Section n="2" title="Salary & Hours">
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr auto 1.5fr', gap: 12, alignItems: 'end', marginBottom: 16 }}>
              <div>
                <Label>Min (₹) *</Label>
                <input className="input" type="number" value={form.salaryMin} onChange={e => set('salaryMin', e.target.value)} placeholder="e.g. 500"
                  style={{ borderColor: errors.salaryMin ? 'var(--error)' : '' }} />
              </div>
              <div>
                <Label>Max (₹)</Label>
                <input className="input" type="number" value={form.salaryMax} onChange={e => set('salaryMax', e.target.value)} placeholder="e.g. 800" />
              </div>
              <div style={{ paddingBottom: 14, color: 'var(--text-3)', fontWeight: 600, textAlign: 'center' }}>per</div>
              <div>
                <Label>Cycle</Label>
                <div style={{ display: 'flex', borderRadius: 12, border: '1.5px solid var(--border)', overflow: 'hidden' }}>
                  {['Per Day', 'Per Month'].map(t => (
                    <button key={t} type="button" onClick={() => set('salaryType', t)}
                      style={{ flex: 1, padding: '12px', border: 'none', background: form.salaryType === t ? 'var(--brand)' : 'white', color: form.salaryType === t ? 'white' : 'var(--text-2)', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <Label>Working Hours</Label>
                <input className="input" value={form.workingHours} onChange={e => set('workingHours', e.target.value)} placeholder="e.g. 9 AM – 5 PM" />
              </div>
              <div>
                <Label>Number of Openings</Label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <button type="button" onClick={() => set('numberOfOpenings', Math.max(1, form.numberOfOpenings - 1))} style={{ width: 42, height: 44, borderRadius: 10, border: '1.5px solid var(--border)', background: 'white', color: 'var(--text-1)', fontWeight: 700, fontSize: '1.2rem', cursor: 'pointer' }}>−</button>
                  <div style={{ flex: 1, textAlign: 'center', fontFamily: "'Playfair Display', serif", fontWeight: 900, fontSize: '1.5rem', color: 'var(--brand)' }}>{form.numberOfOpenings}</div>
                  <button type="button" onClick={() => set('numberOfOpenings', form.numberOfOpenings + 1)} style={{ width: 42, height: 44, borderRadius: 10, border: 'none', background: 'var(--brand)', color: 'white', fontWeight: 700, fontSize: '1.2rem', cursor: 'pointer' }}>+</button>
                </div>
              </div>
            </div>
          </Section>

          <Section n="3" title="Required Skills">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {SKILLS.map(s => {
                const sel = form.requiredSkills.includes(s.label);
                return (
                  <button key={s.label} type="button" onClick={() => toggleSkill(s.label)}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', borderRadius: 12, border: `1.5px solid ${sel ? 'var(--brand)' : 'var(--border)'}`, background: sel ? 'var(--accent)' : 'white', cursor: 'pointer', fontFamily: 'inherit' }}>
                    <span>{s.emoji}</span>
                    <span style={{ fontWeight: 600, fontSize: '0.83rem', color: sel ? 'var(--brand)' : 'var(--text-2)', flex: 1, textAlign: 'left' }}>{s.label}</span>
                    {sel && <span style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--brand)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', fontWeight: 800 }}>✓</span>}
                  </button>
                );
              })}
            </div>
          </Section>

          <Section n="4" title="Description">
            <Label>Job Description ({form.description.length}/500)</Label>
            <textarea className="input" rows={4} maxLength={500} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Describe the job, requirements, and what you offer..." style={{ resize: 'vertical', minHeight: 110, lineHeight: 1.6 }} />
          </Section>

          <Section n="5" title="Location">
            <button type="button" onClick={detectGps} disabled={gps === 'loading'}
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderRadius: 14, border: `1.5px solid ${gps === 'done' ? '#28a745' : gps === 'error' ? '#dc3545' : 'var(--border)'}`, background: gps === 'done' ? '#edfaf1' : gps === 'error' ? '#ffe6e6' : 'var(--accent-2)', cursor: gps === 'loading' ? 'not-allowed' : 'pointer', fontFamily: 'inherit', width: '100%', marginBottom: 12, opacity: gps === 'loading' ? 0.7 : 1 }}>
              <span style={{ fontSize: '1.1rem', animation: gps === 'loading' ? 'spin 1s linear infinite' : 'none' }}>
                {gps === 'done' ? '✅' : gps === 'loading' ? '⏳' : gps === 'error' ? '❌' : '📍'}
              </span>
              <span style={{ fontWeight: 600, fontSize: '0.88rem', color: gps === 'done' ? '#28a745' : gps === 'error' ? '#dc3545' : 'var(--text-1)' }}>
                {gps === 'idle' ? 'Detect GPS Location' : gps === 'loading' ? 'Detecting... (Please wait)' : gps === 'done' ? `✓ Location: ${form.location}` : 'Location detection failed'}
              </span>
            </button>
            <Label>Or enter manually *</Label>
            <input className="input" value={form.location} onChange={e => set('location', e.target.value)} placeholder="e.g. Surat, Gujarat"
              style={{ borderColor: errors.location ? 'var(--error)' : '' }} />
            {errors.location && <p style={{ color: 'var(--error)', fontSize: '0.75rem', marginTop: 6 }}>📍 Location is required - either use GPS or enter manually</p>}
          </Section>

          <Section n="6" title="Job Image">
            <div style={{ border: '2px dashed var(--border)', borderRadius: 16, padding: '30px', textAlign: 'center', background: 'var(--accent-2)', transition: 'all 0.3s' }}>
              {!form.jobImage ? (
                <div style={{ cursor: 'pointer' }} onClick={() => document.getElementById('job-img-input').click()}>
                  <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🖼️</div>
                  <div style={{ fontWeight: 700, color: 'var(--text-1)', fontSize: '0.9rem', marginBottom: 4 }}>Add a Photo of the Job</div>
                  <div style={{ color: 'var(--text-3)', fontSize: '0.78rem' }}>Click to upload (JPG, PNG)</div>
                  <input id="job-img-input" type="file" accept="image/*" hidden onChange={e => {
                    const file = e.target.files[0];
                    if (file) {
                       set('jobImage', URL.createObjectURL(file));
                       set('jobImageFile', file);
                    }
                  }} />
                </div>
              ) : (
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <img src={form.jobImage} alt="Job" style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                  <button type="button" onClick={() => set('jobImage', null)}
                    style={{ position: 'absolute', top: -10, right: -10, width: 28, height: 28, borderRadius: '50%', background: 'var(--error)', color: 'white', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}>
                    ×
                  </button>
                </div>
              )}
            </div>
          </Section>

          <motion.button variants={itemVars} type="submit" disabled={submitting} className="btn-primary" style={{ width: '100%', padding: '16px', fontSize: '1rem', marginTop: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            {submitting ? <><span style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }}></span> Posting...</> : 'Post Job'}
          </motion.button>
          </motion.div>
        </form>

        {/* Live Preview */}
        <motion.div variants={itemVars} initial="hidden" animate="show" style={{ position: 'sticky', top: 80 }}>
          <div className="card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px', background: 'var(--brand)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 8px rgba(34,197,94,0.8)' }}></span>
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '0.78rem', fontWeight: 700, color: 'rgba(255,255,255,0.8)', letterSpacing: '0.05em' }}>LIVE PREVIEW</span>
            </div>
            <div style={{ padding: 20 }}>
              {form.jobImage && (
                <div style={{ width: '100%', height: 140, borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
                  <img src={form.jobImage} alt="Job Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
              <div style={{ height: 3, background: 'linear-gradient(90deg, var(--brand), #a01e2d)', borderRadius: 2, marginBottom: 16 }}></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 800, fontSize: '1.05rem', color: form.jobTitle ? 'var(--text-1)' : '#d1d5db' }}>{form.jobTitle || 'Your Job Title'}</div>
                  <div style={{ color: 'var(--text-3)', fontSize: '0.8rem', marginTop: 2 }}>{form.companyName || 'Company Name'}</div>
                </div>
                {form.salaryMin && <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 900, fontSize: '1.1rem', color: 'var(--brand)' }}>
                    ₹{form.salaryMin}{form.salaryMax ? ` - ₹${form.salaryMax}` : ''}
                  </div>
                  <div style={{ color: 'var(--text-3)', fontSize: '0.72rem' }}>{form.salaryType}</div>
                </div>}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                <span style={{ padding: '3px 10px', borderRadius: 100, background: 'var(--accent)', color: 'var(--brand)', fontSize: '0.72rem', fontWeight: 700 }}>{form.jobType}</span>
                {form.numberOfOpenings > 0 && <span style={{ padding: '3px 10px', borderRadius: 100, background: '#f0f4ff', color: '#2563eb', fontSize: '0.72rem', fontWeight: 700 }}>{form.numberOfOpenings} Openings</span>}
                {form.location && <span style={{ padding: '3px 10px', borderRadius: 100, background: 'var(--accent-2)', color: 'var(--text-2)', fontSize: '0.72rem', fontWeight: 600 }}>📍 {form.location.slice(0, 18)}</span>}
              </div>
              {form.requiredSkills.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 12 }}>
                  {form.requiredSkills.map(s => <span key={s} style={{ padding: '3px 9px', borderRadius: 100, background: '#fef2f2', color: 'var(--brand)', fontSize: '0.7rem', fontWeight: 700, border: '1px solid rgba(122,21,32,0.15)' }}>{s}</span>)}
                </div>
              )}
              {form.description && <p style={{ color: 'var(--text-2)', fontSize: '0.82rem', lineHeight: 1.6, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{form.description}</p>}
              <button disabled className="btn-primary" style={{ width: '100%', padding: '10px', marginTop: 12, opacity: 0.7, cursor: 'default', fontSize: '0.85rem' }}>Apply Karein</button>
            </div>
          </div>

          {/* Tips */}
          <div className="card" style={{ padding: 20, marginTop: 16 }}>
            <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, color: 'var(--text-1)', fontSize: '0.95rem', marginBottom: 12 }}>💡 Tips for Better Results</div>
            {['Clear title = more applicants', 'Always mention salary', 'Add skills for AI matching'].map((tip, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'flex-start' }}>
                <span style={{ width: 20, height: 20, borderRadius: '50%', background: 'var(--accent)', color: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 800, flexShrink: 0, marginTop: 1 }}>{i + 1}</span>
                <span style={{ color: 'var(--text-2)', fontSize: '0.82rem', lineHeight: 1.5 }}>{tip}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </EmployerLayout>
  );
}
