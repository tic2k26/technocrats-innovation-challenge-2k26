import React from 'react';

const TrustBar = ({ score }) => {
  const getTrustColor = (s) => {
    if (s >= 80) return '#28a745'; // green
    if (s >= 60) return '#f39c12'; // orange
    return '#dc3545'; // red
  };

  const isMissing = !score || score === 0 || isNaN(score);
  const color = isMissing ? '#aaaaaa' : getTrustColor(score);
  const displayScore = isMissing ? 'नया नियोक्ता' : `${score}%`;
  const widthVal = isMissing ? 30 : Math.min(100, Math.max(0, score));

  return (
    <div style={{ width: '100%', marginTop: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px', fontWeight: 'bold' }}>
        <span>Trust Score</span>
        <span>{displayScore}</span>
      </div>
      <div style={{ height: '4px', backgroundColor: '#eee', borderRadius: '4px', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${widthVal}%`, backgroundColor: color, borderRadius: '4px' }} />
      </div>
    </div>
  );
};

export default React.memo(TrustBar);
