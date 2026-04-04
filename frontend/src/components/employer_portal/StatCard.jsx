export default function StatCard({ label, value, icon, color = 'brand', trend }) {
  const themes = {
    brand:  { from: '#7a1520', to: '#a01e2d', glow: 'rgba(122,21,32,0.18)', accent: '#fceee5', text: '#7a1520' },
    green:  { from: '#1a6b35', to: '#28a745', glow: 'rgba(40,167,69,0.18)',  accent: '#edfaf1', text: '#1a6b35' },
    amber:  { from: '#c47800', to: '#ff9f43', glow: 'rgba(255,159,67,0.2)',  accent: '#fff8ee', text: '#c47800' },
    blue:   { from: '#1a5fa0', to: '#3b82f6', glow: 'rgba(59,130,246,0.18)', accent: '#eff6ff', text: '#1a5fa0' },
  };
  const t = themes[color] || themes.brand;

  return (
    <div className="card" style={{ padding: '24px', position: 'relative', overflow: 'hidden', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'default' }}
         onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = 'var(--shadow-hover)'; }}
         onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-card)'; }}>
      {/* Decorative circle */}
      <div style={{ position: 'absolute', bottom: -20, right: -20, width: 100, height: 100, borderRadius: '50%', background: t.accent, zIndex: 0 }}></div>

      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: `linear-gradient(135deg, ${t.from}, ${t.to})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem', boxShadow: `0 6px 18px ${t.glow}` }}>
            {icon}
          </div>
          {trend !== undefined && (
            <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '4px 10px', borderRadius: 100, background: trend >= 0 ? 'rgba(40,167,69,0.1)' : 'rgba(220,53,69,0.1)', color: trend >= 0 ? '#28a745' : '#dc3545' }}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
            </span>
          )}
        </div>
        <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 900, fontSize: '2.4rem', color: 'var(--text-1)', lineHeight: 1, letterSpacing: '-0.04em', marginBottom: 6 }}>{value}</div>
        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-3)' }}>{label}</div>
      </div>

      {/* Bottom gradient accent */}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 4, background: `linear-gradient(90deg, ${t.from}, ${t.to})` }}></div>
    </div>
  );
}
