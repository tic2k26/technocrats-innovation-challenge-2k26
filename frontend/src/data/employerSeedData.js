export const employers = [
  {
    id: 'e1',
    companyName: 'Sharma Garment Factory',
    isVerified: true,
    trustScore: 87,
    city: 'Bhopal'
  },
  {
    id: 'e2',
    companyName: 'Meena Tiffin Service',
    isVerified: true,
    trustScore: 72,
    city: 'Jabalpur'
  },
  {
    id: 'e3',
    companyName: 'Raju Construction',
    isVerified: false,
    trustScore: 34,
    city: 'Bhopal'
  }
];

export const jobs = [
  {
    id: 'j1',
    employerId: 'e1',
    jobTitle: 'Silai Worker — Mahila',
    jobType: 'Daily Wage',
    salaryMin: 280,
    salaryMax: 350,
    salaryType: 'Per Day',
    numberOfOpenings: 5,
    requiredSkills: ['Silai', 'Packing'],
    status: 'active'
  },
  {
    id: 'j2',
    employerId: 'e1',
    jobTitle: 'Kitchen Helper',
    jobType: 'Daily Wage',
    salaryMin: 200,
    salaryMax: 250,
    salaryType: 'Per Day',
    numberOfOpenings: 3,
    requiredSkills: ['Khana banana', 'Safai'],
    status: 'active'
  },
  {
    id: 'j3',
    employerId: 'e2',
    jobTitle: 'Tiffin Delivery Helper',
    jobType: 'Daily Wage',
    salaryMin: 180,
    salaryMax: 220,
    salaryType: 'Per Day',
    numberOfOpenings: 2,
    requiredSkills: ['Khana banana'],
    status: 'active'
  },
  {
    id: 'j4',
    employerId: 'e3',
    jobTitle: 'Site Safai Worker',
    jobType: 'Daily Wage',
    salaryMin: 220,
    salaryMax: 300,
    salaryType: 'Per Day',
    numberOfOpenings: 8,
    requiredSkills: ['Safai'],
    status: 'active'
  }
];

export const applicants = [
  { id: 'a1', jobId: 'j1', name: 'Sunita Devi', status: 'Applied', matchScore: 91, applyMethod: 'whatsapp', skills: ['Silai', 'Packing'] },
  { id: 'a2', jobId: 'j1', name: 'Meena Kumari', status: 'Shortlisted', matchScore: 85, applyMethod: 'call', skills: ['Silai'] },
  { id: 'a3', jobId: 'j1', name: 'Rani Bai', status: 'Interview Scheduled', matchScore: 75, applyMethod: 'whatsapp', skills: ['Silai', 'Beauty Work'] },
  { id: 'a4', jobId: 'j2', name: 'Pushpa Sharma', status: 'Hired', matchScore: 88, applyMethod: 'whatsapp', skills: ['Khana banana', 'Safai'] },
  { id: 'a5', jobId: 'j2', name: 'Savitri Yadav', status: 'Shortlisted', matchScore: 70, applyMethod: 'call', skills: ['Khana banana'] },
  { id: 'a6', jobId: 'j3', name: 'Lakshmi Rajput', status: 'Applied', matchScore: 90, applyMethod: 'whatsapp', skills: ['Khana banana', 'Packing'] },
  { id: 'a7', jobId: 'j3', name: 'Kamla Bai', status: 'Applied', matchScore: 45, applyMethod: 'call', skills: ['Safai'] },
  { id: 'a8', jobId: 'j4', name: 'Rekha Yadav', status: 'Applied', matchScore: 82, applyMethod: 'whatsapp', skills: ['Safai'] },
  { id: 'a9', jobId: 'j4', name: 'Usha Devi', status: 'Shortlisted', matchScore: 78, applyMethod: 'call', skills: ['Safai', 'Khana banana'] },
  { id: 'a10', jobId: 'j4', name: 'Poonam Sharma', status: 'Interview Scheduled', matchScore: 85, applyMethod: 'whatsapp', skills: ['Safai', 'Silai'] },
  { id: 'a11', jobId: 'j4', name: 'Geeta Kumari', status: 'Applied', matchScore: 60, applyMethod: 'call', skills: ['Factory Work'] }
];
