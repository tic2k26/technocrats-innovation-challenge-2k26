import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

console.log('🔌 Employer API URL:', API_URL);

const employerApi = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// Auto-attach JWT token on every request
employerApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('employerToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  console.log('📤 Request:', config.method.toUpperCase(), config.url);
  return config;
}, (err) => Promise.reject(err));

// Log responses
employerApi.interceptors.response.use(
  (response) => {
    console.log('✅ Response:', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error('❌ Error:', error.response?.status, error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// ── E-01 Auth ──────────────────────────────────────────────
export const sendOtp        = (phone)       => employerApi.post('/auth/employer/send-otp',    { phone });
export const verifyOtp      = (phone, otp)  => employerApi.post('/auth/employer/verify-otp',  { phone, otp });
export const registerEmployer = (data)      => employerApi.post('/auth/employer/register',    data);

// ── E-02 Jobs (Python ML backend /jobs) ────────────────────
export const postJob        = (data)        => employerApi.post('/jobs', data, { headers: { 'Content-Type': 'multipart/form-data' }});
export const getMyJobs      = ()            => employerApi.get('/jobs');              // GET /jobs
export const updateJob      = (id, data)    => employerApi.put(`/jobs/${id}`,                 data);
export const markJobFilled  = (id)          => employerApi.patch(`/jobs/${id}/status`,        { status: 'filled' });
export const deleteJob      = (id)          => employerApi.delete(`/jobs/${id}`);

// ── E-03 Dashboard ─────────────────────────────────────────
// Aggregated: fetch jobs + applications from Python ML backend
export const getDashboardStats = ()       => employerApi.get('/jobs');  // Processed client-side from /jobs

// ── E-04 Applicants (Python ML backend /applications) ──────
export const getApplicants        = (jobId)         => employerApi.get('/applications', { params: { job_id: jobId } });
export const getAllApplications    = ()              => employerApi.get('/applications');
export const updateApplicantStatus = (appId, status) => employerApi.patch(`/applications/${appId}`, { status });
export const getUserResume         = (userId)        => employerApi.get(`/users/${userId}/resume`);

// ── E-05 Profile ───────────────────────────────────────────
export const getProfile     = ()            => employerApi.get('/employer/profile');
export const updateProfile  = (data)        => employerApi.put('/employer/profile',           data);

export default employerApi;
