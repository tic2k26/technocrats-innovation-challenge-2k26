import { useContext } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { EmployerAuthContext } from '../../context/EmployerAuthContext';

export default function EmployerNavbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { employer, logoutEmployer } = useContext(EmployerAuthContext);

  const links = [
    { to: '/employer/dashboard', label: 'Dashboard' },
    { to: '/employer/post-job', label: 'Post Job' },
    { to: '/employer/my-jobs', label: 'My Jobs' },
    { to: '/employer/profile', label: 'Profile' },
  ];

  const initials = employer?.companyName?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    || employer?.name?.slice(0, 2).toUpperCase() || 'RS';

  const handleLogout = () => { logoutEmployer(); navigate('/employer/login'); };

  return (
    <nav style={{
      position: 'sticky', top: 0, zIndex: 100,
      background: 'rgba(10,4,4,0.7)',
      backdropFilter: 'blur(24px)',
      WebkitBackdropFilter: 'blur(24px)',
      borderBottom: '1px solid rgba(220,38,38,0.2)',
      boxShadow: '0 4px 30px rgba(0,0,0,0.4)',
      height: 64,
      display: 'flex',
      alignItems: 'center',
      padding: '0 24px',
      fontFamily: "'Plus Jakarta Sans', sans-serif",
    }}>
      {/* Logo */}
      <Link to="/employer/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', marginRight: 'auto' }}>
        <div style={{ width: 34, height: 34, background: 'linear-gradient(135deg, #dc2626, #7f1d1d)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 12px rgba(220,38,38,0.5)' }}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="white"><rect x="2" y="5" width="20" height="14" rx="3"/><circle cx="12" cy="12" r="2.5" fill="rgba(255,255,255,0.8)"/></svg>
        </div>
        <span style={{ color: 'white', fontWeight: 800, fontSize: '1rem', letterSpacing: '-0.02em' }}>Rozgar Sathi</span>
        <span style={{ background: 'rgba(220,38,38,0.2)', border: '1px solid rgba(220,38,38,0.3)', color: '#fca5a5', fontSize: '0.65rem', fontWeight: 700, padding: '2px 8px', borderRadius: 100, letterSpacing: '0.05em' }}>EMPLOYER</span>
      </Link>

      {/* Nav links */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {links.map(l => {
          const active = location.pathname === l.to;
          return (
            <Link key={l.to} to={l.to} style={{
              padding: '8px 16px', borderRadius: 10,
              color: active ? 'white' : 'rgba(252,165,165,0.7)',
              fontWeight: active ? 700 : 500,
              fontSize: '0.9rem',
              background: active ? 'rgba(220,38,38,0.2)' : 'transparent',
              border: active ? '1px solid rgba(220,38,38,0.3)' : '1px solid transparent',
              textDecoration: 'none',
              transition: 'all 0.15s',
              letterSpacing: '-0.01em',
            }}>
              {l.label}
            </Link>
          );
        })}
      </div>

      {/* Right actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginLeft: 'auto' }}>
        <button onClick={() => navigate('/employer/post-job')}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 10, background: 'linear-gradient(135deg, #dc2626, #7f1d1d)', border: 'none', color: 'white', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', boxShadow: '0 2px 12px rgba(220,38,38,0.35)', fontFamily: 'inherit' }}>
          <span style={{ fontSize: '1rem' }}>+</span> Post Job
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, cursor: 'pointer' }}>
          <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg, #dc2626, #450a0a)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.7rem', letterSpacing: '-0.02em' }}>{initials}</div>
          <span style={{ color: 'white', fontWeight: 600, fontSize: '0.85rem', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {employer?.companyName || employer?.name || 'Employer'}
          </span>
        </div>

        <button onClick={handleLogout}
          style={{ padding: '8px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(252,165,165,0.8)', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s' }}>
          Logout
        </button>
      </div>
    </nav>
  );
}
