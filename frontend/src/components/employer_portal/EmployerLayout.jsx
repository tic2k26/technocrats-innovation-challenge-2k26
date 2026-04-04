import { useState } from 'react';
import Sidebar from './Sidebar';

export default function EmployerLayout({ children, title, subtitle }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)', fontFamily: "'DM Sans', sans-serif" }}>
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* Main content area */}
      <div className="main-content" style={{ flex: 1, marginLeft: 'var(--sidebar-w)', display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>

        {/* Top bar (mobile hamburger + desktop page header) */}
        <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(242,232,218,0.9)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--border-light)', padding: '0 32px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          {/* Mobile hamburger */}
          <button onClick={() => setMobileOpen(o => !o)} aria-label="Menu"
            style={{ display: 'none', flexDirection: 'column', gap: 5, background: 'none', border: 'none', cursor: 'pointer', padding: 8 }}
            className="hamburger">
            {[0,1,2].map(i => <span key={i} style={{ display: 'block', width: 22, height: 2, background: 'var(--brand)', borderRadius: 2 }}></span>)}
          </button>

          {/* Page title */}
          <div>
            {title && <h1 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 800, fontSize: '1.4rem', color: 'var(--brand)', letterSpacing: '-0.02em', margin: 0 }}>{title}</h1>}
            {subtitle && <p style={{ color: 'var(--text-3)', fontSize: '0.8rem', margin: 0, marginTop: 2 }}>{subtitle}</p>}
          </div>

          {/* Right: live indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 8, height: 8, background: 'var(--success)', borderRadius: '50%', boxShadow: '0 0 0 3px rgba(40,167,69,0.2)' }}></span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-3)', fontWeight: 500 }}>Live</span>
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, padding: '32px' }}>
          {children}
        </main>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .hamburger { display: flex !important; }
        }
      `}</style>
    </div>
  );
}
