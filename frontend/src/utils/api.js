const BASE_ML_URL = import.meta.env.VITE_ML_URL || 'http://localhost:8000';

// --- Helper ---
const safeJson = async (res) => {
  if (!res.ok) {
    const text = await res.text().catch(() => 'Unknown error');
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return res.json();
};

// --- ML Services ---
export const generateResume = async (profile) => {
  const res = await fetch(`${BASE_ML_URL}/generate-resume`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile)
  });
  return safeJson(res);
};

export const getJobMatch = async (matchData) => {
  const res = await fetch(`${BASE_ML_URL}/job-match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(matchData)
  });
  return safeJson(res);
};

export const getTrustScore = async (employerData) => {
  const res = await fetch(`${BASE_ML_URL}/trust-score`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(employerData)
  });
  return safeJson(res);
};

export const triggerSOS = async (sosData) => {
  const res = await fetch(`${BASE_ML_URL}/sos/trigger`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sosData)
  });
  return safeJson(res);
};

// --- MongoDB Atlas Data Services ---

export const getJobs = async () => {
  const res = await fetch(`${BASE_ML_URL}/jobs`);
  const data = await res.json().catch(() => []);
  return Array.isArray(data) ? data : [];
};

export const getJobById = async (jobId) => {
  const res = await fetch(`${BASE_ML_URL}/jobs/${jobId}`);
  if (!res.ok) throw new Error('Job not found');
  return res.json();
};

export const getUser = async (phone) => {
  const res = await fetch(`${BASE_ML_URL}/user/${phone}`);
  if (!res.ok) throw new Error('User not found');
  return res.json();
};

export const updateProfile = async (profileData) => {
  const res = await fetch(`${BASE_ML_URL}/user/profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profileData)
  });
  return safeJson(res);
};

export const applyToJob = async (appData) => {
  const res = await fetch(`${BASE_ML_URL}/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(appData)
  });
  return safeJson(res);
};

export const getUserApplications = async (phone) => {
  try {
    const res = await fetch(`${BASE_ML_URL}/applications/${phone}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};
