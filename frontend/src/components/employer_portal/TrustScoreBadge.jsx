import { useEffect, useState } from 'react';

export default function TrustScoreRing({ score = 0, size = 160 }) {
  const [animated, setAnimated] = useState(0);
  const r = 54;
  const circumference = 2 * Math.PI * r; // ~339.3

  useEffect(() => {
    const t = setTimeout(() => setAnimated(score), 400);
    return () => clearTimeout(t);
  }, [score]);

  const offset = circumference - (animated / 100) * circumference;
  const color = animated >= 80 ? { from: '#15803d', to: '#22c55e', glow: 'rgba(34,197,94,0.4)' }
              : animated >= 60 ? { from: '#b45309', to: '#f59e0b', glow: 'rgba(245,158,11,0.4)' }
              : { from: '#991b1b', to: '#ef4444', glow: 'rgba(239,68,68,0.4)' };

  const label = animated >= 80 ? 'Highly Trusted' : animated >= 60 ? 'Trusted' : animated >= 40 ? 'Moderate' : 'New Employer';
  const labelColor = animated >= 80 ? '#15803d' : animated >= 60 ? '#b45309' : animated >= 40 ? '#6b7280' : '#9ca3af';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div style={{ position: 'relative', filter: `drop-shadow(0 0 16px ${color.glow})` }}>
        <svg viewBox="0 0 120 120" width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <defs>
            <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={color.from} />
              <stop offset="100%" stopColor={color.to} />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
              <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>
          {/* Track */}
          <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth="10"/>
          {/* Progress */}
          <circle cx="60" cy="60" r={r} fill="none" stroke="url(#ringGrad)" strokeWidth="10"
            strokeDasharray={circumference} strokeDashoffset={offset}
            strokeLinecap="round" filter="url(#glow)"
            style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)' }}/>
        </svg>
        {/* Center */}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontWeight: 900, fontSize: size > 130 ? '2rem' : '1.4rem', color: '#111', lineHeight: 1, letterSpacing: '-0.04em', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{animated}</span>
          <span style={{ color: '#9ca3af', fontSize: '0.72rem', fontWeight: 700 }}>/100</span>
        </div>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontWeight: 800, fontSize: '1rem', color: labelColor, letterSpacing: '-0.01em' }}>{label}</div>
      </div>
    </div>
  );
}
