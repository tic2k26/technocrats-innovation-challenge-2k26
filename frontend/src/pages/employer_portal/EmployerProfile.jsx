import { useState, useEffect } from 'react';
import EmployerLayout from '../../components/employer_portal/EmployerLayout';
import TrustScoreRing from '../../components/employer_portal/TrustScoreBadge';
import { getProfile, updateProfile } from '../../utils/employerApi';

const MOCK = {
  companyName: 'Sharma Garment Factory', contactPerson: 'Ramesh Sharma', phone: '9876543210',
  businessType: 'Factory', address: 'Plot 45, Phase 2 Industrial Area', city: 'Bhopal', pincode: '462001',
  isVerified: true, memberSince: '12 Jan 2024', trustScore: 87,
  trustScoreBreakdown: { avgRating: 4.5, totalHired: 12, complaints: 0, accountAgeDays: 120 }
};

const BTYPE = {
  Factory: '#1d4ed8', Shop: '#7e22ce', Farm: '#15803d', Hospital: '#991b1b', Other: '#374151',
};

const Field = ({ label, value, editing, name, onChange }) => (
  <div style={{ marginBottom: 20 }}>
    <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>{label}</label>
    {editing && name ? (
      <input className="input" name={name} defaultValue={value} onChange={onChange} style={{ padding: '10px 14px' }} />
    ) : (
      <div style={{ fontWeight: 600, color: 'var(--text-1)', fontSize: '0.95rem' }}>{value || '—'}</div>
    )}
  </div>
);

export default function EmployerProfile() {
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { getProfile().then(r => { setProfile(r.data); setDraft(r.data); }).catch(() => { setProfile(MOCK); setDraft(MOCK); }); }, []);

  const handleChange = e => setDraft(d => ({ ...d, [e.target.name]: e.target.value }));
  const handleSave = async () => { setSaving(true); try { await updateProfile(draft); } catch {} setProfile({ ...profile, ...draft }); setEditing(false); setSaving(false); };

  if (!profile) return <EmployerLayout title="Profile"><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh', flexDirection: 'column', gap: 16 }}><div className="spinner"></div><p style={{ color: 'var(--text-3)' }}>Loading profile...</p></div></EmployerLayout>;

  const brk = profile.trustScoreBreakdown || { avgRating: 0, totalHired: 0, complaints: 0, accountAgeDays: 0 };
  const vPts = profile.isVerified ? 40 : 0;
  const rPts = Math.round((brk.avgRating || 0) * 8);
  const hPts = Math.min((brk.totalHired || 0) * 2, 20);
  const aPts = Math.min(Math.floor((brk.accountAgeDays || 0) / 30), 10);
  const cPts = (brk.complaints || 0) * 15;
  const initials = profile.companyName?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'CO';

  return (
    <EmployerLayout title="My Profile" subtitle="Manage your company information and view trust score">

      {/* Company Hero Card */}
      <div className="card" style={{ marginBottom: 20, overflow: 'hidden' }}>
        <div style={{ padding: '32px 32px 28px', background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-2) 100%)', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ width: 72, height: 72, borderRadius: 20, background: 'var(--brand)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Playfair Display', serif", fontWeight: 900, fontSize: '1.6rem', flexShrink: 0, boxShadow: '0 8px 24px rgba(122,21,32,0.25)' }}>
            {initials}
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 900, fontSize: '1.5rem', color: 'var(--brand)', margin: 0, marginBottom: 8 }}>{profile.companyName}</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <span style={{ padding: '4px 12px', borderRadius: 100, background: 'rgba(122,21,32,0.1)', color: 'var(--brand)', fontSize: '0.78rem', fontWeight: 700 }}>🏭 {profile.businessType}</span>
              <span style={{ color: 'var(--text-3)', fontSize: '0.82rem' }}>📅 Member since {profile.memberSince}</span>
              <span style={{ color: 'var(--text-3)', fontSize: '0.82rem' }}>📍 {profile.city}</span>
              {profile.isVerified ? (
                <span style={{ padding: '4px 12px', borderRadius: 100, background: 'rgba(40,167,69,0.1)', color: '#28a745', fontSize: '0.78rem', fontWeight: 700 }}>✓ Verified Employer</span>
              ) : (
                <span style={{ padding: '4px 12px', borderRadius: 100, background: 'rgba(255,159,67,0.15)', color: '#c47800', fontSize: '0.78rem', fontWeight: 700 }}>⏳ Pending Verification</span>
              )}
            </div>
          </div>
          {!editing ? (
            <button onClick={() => setEditing(true)} className="btn-secondary" style={{ padding: '10px 20px', flexShrink: 0 }}>✎ Edit Profile</button>
          ) : (
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <button onClick={handleSave} disabled={saving} className="btn-primary" style={{ padding: '10px 20px' }}>{saving ? 'Saving...' : '✓ Save'}</button>
              <button onClick={() => { setEditing(false); setDraft(profile); }} className="btn-secondary" style={{ padding: '10px 16px' }}>Cancel</button>
            </div>
          )}
        </div>

        {/* Stats strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', background: 'var(--accent-2)' }}>
          {[{ icon: '💼', val: '12', label: 'Jobs Posted' }, { icon: '👥', val: `${brk.totalHired}`, label: 'Workers Hired' }, { icon: '⭐', val: `${brk.avgRating}/5`, label: 'Avg Rating' }].map((s, i) => (
            <div key={i} style={{ padding: '18px', textAlign: 'center', borderRight: i < 2 ? '1px solid var(--border)' : 'none' }}>
              <div style={{ fontSize: '1.3rem', marginBottom: 4 }}>{s.icon}</div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 900, fontSize: '1.2rem', color: 'var(--text-1)' }}>{s.val}</div>
              <div style={{ color: 'var(--text-3)', fontSize: '0.75rem', fontWeight: 600 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20 }}>
        {/* Left: Info fields */}
        <div className="card" style={{ padding: '28px 32px' }}>
          <h3 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '1rem', color: 'var(--text-1)', marginBottom: 24, paddingBottom: 16, borderBottom: '1px solid var(--border-light)' }}>Company Details</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
            <Field label="Contact Person" value={profile.contactPerson} editing={editing} name="contactPerson" onChange={handleChange} />
            <Field label="Phone Number" value={`+91 ${profile.phone}`} editing={false} />
            <div style={{ gridColumn: '1/-1' }}><Field label="Address" value={profile.address} editing={editing} name="address" onChange={handleChange} /></div>
            <Field label="City" value={profile.city} editing={editing} name="city" onChange={handleChange} />
            <Field label="Pincode" value={profile.pincode} editing={editing} name="pincode" onChange={handleChange} />
          </div>
          <div style={{ marginTop: 8 }}>
            <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>Business Type</label>
            <span style={{ padding: '6px 16px', borderRadius: 100, background: `${BTYPE[profile.businessType] || '#374151'}15`, color: BTYPE[profile.businessType] || '#374151', fontSize: '0.85rem', fontWeight: 700 }}>
              🏭 {profile.businessType}
            </span>
          </div>
        </div>

        {/* Right: Trust Score */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ padding: 28 }}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '1rem', color: 'var(--text-1)', marginBottom: 24 }}>Trust Score</h3>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
              <TrustScoreRing score={profile.trustScore} size={160} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Verification', pct: profile.isVerified ? 100 : 0, color: '#28a745', pts: `+${vPts}` },
                { label: 'Rating',       pct: (brk.avgRating / 5) * 100,   color: '#3b82f6',  pts: `+${rPts}` },
                { label: 'Hirings',      pct: Math.min((brk.totalHired / 10) * 100, 100), color: '#7c3aed', pts: `+${hPts}` },
                { label: 'Acct Age',     pct: Math.min((brk.accountAgeDays / 300) * 100, 100), color: '#ff9f43', pts: `+${aPts}` },
                { label: 'Complaints',   pct: Math.min((brk.complaints / 3) * 100, 100), color: '#dc3545', pts: cPts ? `-${cPts}` : '0' },
              ].map(b => (
                <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ minWidth: 72, fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-3)' }}>{b.label}</div>
                  <div style={{ flex: 1, height: 6, background: 'var(--border)', borderRadius: 10, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${b.pct}%`, background: b.color, borderRadius: 10, transition: 'width 1.2s ease' }}></div>
                  </div>
                  <div style={{ minWidth: 32, fontSize: '0.75rem', fontWeight: 800, color: b.pts?.toString().startsWith('-') ? '#dc3545' : '#28a745', textAlign: 'right' }}>{b.pts}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-1)', marginBottom: 14 }}>Score Breakdown</h3>
            {[
              { label: 'Verified', val: profile.isVerified ? 'Yes ✓' : 'No', pts: `+${vPts}`, c: vPts > 0 ? '#28a745' : '#aaa' },
              { label: 'Rating',   val: `${brk.avgRating}/5 ⭐`, pts: `+${rPts}`, c: '#3b82f6' },
              { label: 'Hired',    val: `${brk.totalHired}`,     pts: `+${hPts}`, c: '#7c3aed' },
              { label: 'Age',      val: `${brk.accountAgeDays}d`, pts: `+${aPts}`, c: '#ff9f43' },
              { label: 'Complaints', val: `${brk.complaints}`,  pts: cPts ? `-${cPts}` : '0', c: cPts > 0 ? '#dc3545' : '#aaa' },
            ].map(r => (
              <div key={r.label} style={{ display: 'flex', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-light)' }}>
                <span style={{ flex: '0 0 90px', fontSize: '0.78rem', color: 'var(--text-3)', fontWeight: 600 }}>{r.label}</span>
                <span style={{ flex: 1, fontSize: '0.82rem', color: 'var(--text-1)', fontWeight: 600 }}>{r.val}</span>
                <span style={{ fontWeight: 800, fontSize: '0.85rem', padding: '3px 10px', borderRadius: 8, background: `${r.c}18`, color: r.c }}>{r.pts}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTop: '2px solid var(--border)' }}>
              <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 800, color: 'var(--text-1)' }}>TOTAL</span>
              <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 900, fontSize: '1.2rem', color: 'var(--brand)' }}>{profile.trustScore}/100</span>
            </div>
          </div>
        </div>
      </div>
    </EmployerLayout>
  );
}
