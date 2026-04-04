import React, { useState, useEffect } from 'react';
import '../styles/components.scss';

const JobMatchBadge = ({ currentUser, job }) => {
  const [matchData, setMatchData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    // Only runs per job instance dynamically fetching context
    const fetchMatch = async () => {
      try {
        const mlUrl = import.meta.env.VITE_ML_URL || 'http://localhost:8000';
        const res = await fetch(`${mlUrl}/job-match`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_skills: currentUser.skills || [],
            job_skills: job.skills || [],
            user_lat: currentUser.lat || 0,
            user_lng: currentUser.lng || 0,
            job_lat: job.lat || 0,
            job_lng: job.lng || 0
          })
        });
        if (!res.ok) throw new Error("API Offline");
        const data = await res.json();
        setMatchData(data);
      } catch (err) {
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    
    fetchMatch();
  }, [currentUser, job]);

  if (loading) {
    return (
      <div className="match-badge loading tooltip-container">
        —% Match <span className="info-icon">ℹ️</span>
        <div className="tooltip">Loading Match details...</div>
      </div>
    );
  }

  if (error || !matchData) {
    return (
      <div className="match-badge offline tooltip-container">
        —% Match <span className="info-icon">ℹ️</span>
        <div className="tooltip">Offline. Cannot calculate match.</div>
      </div>
    );
  }

  const score = matchData.matchScore || 0;
  let scoreClass = 'red';
  if (score >= 70) scoreClass = 'green';
  else if (score >= 50) scoreClass = 'orange';

  return (
    <div className={`match-badge tooltip-container ${scoreClass}`}>
      {score}% Match <span className="info-icon">ℹ️</span>
      <div className="tooltip">
        {matchData.reason || "Skills matched."}
      </div>
    </div>
  );
};

export default JobMatchBadge;
