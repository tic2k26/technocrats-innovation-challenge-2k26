import { useState, useContext } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { EmployerAuthContext } from '../../context/EmployerAuthContext';

const NAV = [
  { to: '/employer/dashboard',  label: 'Dashboard',    icon: DashIcon },
  { to: '/employer/post',      label: 'Post a Job',   icon: PlusIcon },
  { to: '/employer/my-jobs',    label: 'My Jobs',      icon: BriefIcon },
  { to: '/employer/applicants', label: 'Applicants',   icon: PeopleIcon },
  { to: '/employer/profile',    label: 'Profile',      icon: UserIcon },
];

function DashIcon()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>; }
function PlusIcon()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="18" height="18"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>; }
function BriefIcon()  { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>; }
function PeopleIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>; }
function UserIcon()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>; }
function LogoutIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>; }

export default function Sidebar({ mobileOpen, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { employer, logoutEmployer } = useContext(EmployerAuthContext);

  const initials = employer?.companyName?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    || employer?.name?.slice(0, 2).toUpperCase() || 'RS';

  const handleLogout = () => { logoutEmployer(); navigate('/employer/login'); onClose?.(); };

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div onClick={onClose} style={{ display: 'none', position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 99 }} className="sidebar-overlay" />
      )}

      <aside className={`sidebar${mobileOpen ? ' open' : ''}`} style={{ fontFamily: "'DM Sans', sans-serif" }}>
        {/* Logo */}
        <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid var(--border-light)' }}>
          <Link to="/employer/dashboard" onClick={onClose} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 14px rgba(122,21,32,0.3)' }}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="white"><rect x="2" y="5" width="20" height="14" rx="2.5"/><circle cx="12" cy="12" r="2.5" fill="rgba(255,255,255,0.7)"/></svg>
            </div>
            <div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 800, fontSize: '1.05rem', color: 'var(--brand)', lineHeight: 1 }}>Rozgar Sathi</div>
              <div style={{ fontSize: '0.65rem', fontWeight: 600, color: 'var(--text-3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 3 }}>Employer Portal</div>
            </div>
          </Link>
        </div>

        {/* Nav links */}
        <nav style={{ padding: '16px 12px', flex: 1 }}>
          <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-3)', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '0 10px', marginBottom: 8 }}>Menu</div>
          <ul style={{ listStyle: 'none' }}>
            {NAV.map(({ to, label, icon: Icon }) => {
              const active = location.pathname === to;
              return (
                <li key={to} style={{ marginBottom: 2 }}>
                  <Link to={to} onClick={onClose} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '11px 14px', borderRadius: 14, textDecoration: 'none',
                    background: active ? 'var(--accent)' : 'transparent',
                    color: active ? 'var(--brand)' : 'var(--text-2)',
                    fontWeight: active ? 700 : 500, fontSize: '0.92rem',
                    transition: 'all 0.15s', position: 'relative',
                    borderLeft: active ? '3px solid var(--brand)' : '3px solid transparent',
                  }}
                  onMouseEnter={e => !active && (e.currentTarget.style.background = 'var(--accent-2)')}
                  onMouseLeave={e => !active && (e.currentTarget.style.background = 'transparent')}>
                    <Icon />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Bottom: User + Logout */}
        <div style={{ padding: '16px 12px', borderTop: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', background: 'var(--accent-2)', borderRadius: 14, marginBottom: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--brand)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.8rem', letterSpacing: '-0.02em', flexShrink: 0 }}>{initials}</div>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{employer?.companyName || employer?.name || 'My Company'}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-3)', marginTop: 1 }}>Employer</div>
            </div>
          </div>
          <button onClick={handleLogout} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            width: '100%', padding: '10px', borderRadius: 12,
            background: 'transparent', border: '1.5px solid var(--border)',
            color: 'var(--text-2)', fontWeight: 600, fontSize: '0.85rem',
            cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--error)'; e.currentTarget.style.color = 'var(--error)'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-2)'; }}>
            <LogoutIcon /> Logout
          </button>
        </div>
      </aside>
    </>
  );
}
