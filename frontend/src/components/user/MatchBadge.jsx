import React from 'react';

const MatchBadge = ({ score, reason }) => {
  const getMatchColor = (s) => {
    if (s >= 70) return '#28a745'; // green
    if (s >= 40) return '#f1c40f'; // yellow
    return '#dc3545'; // red
  };

  const isMissing = score === null || score === undefined || isNaN(score);
  const color = isMissing ? '#aaaaaa' : getMatchColor(score);
  const displayScore = isMissing ? '—' : score;

  return (
    <div className="tooltip-container" style={{ position: 'relative', display: 'inline-block' }}>
      <span 
        style={{
          backgroundColor: color,
          color: 'white',
          padding: '4px 10px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 'bold',
          cursor: 'pointer'
        }}
      >
      {isMissing ? '?' : displayScore}% Match ℹ️
      </span>
      <div 
        className="tooltip" 
        style={{
          visibility: 'hidden',
          width: '160px',
          backgroundColor: '#333',
          color: '#fff',
          textAlign: 'center',
          borderRadius: '6px',
          padding: '8px',
          position: 'absolute',
          zIndex: 1,
          bottom: '125%',
          left: '50%',
          marginLeft: '-80px',
          fontSize: '11px',
          opacity: 0,
          transition: 'opacity 0.3s'
        }}
      >
        {reason}
      </div>
    </div>
  );
};

export default React.memo(MatchBadge);
