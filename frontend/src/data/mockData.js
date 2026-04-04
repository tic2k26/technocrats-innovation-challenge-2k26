// frontend/src/data/mockData.js
// ALL fake data for Rozgar Sathi user portal
// Replace with real API calls once backend is ready

export const MOCK_USER = {
  id: 'user_001',
  name: 'Sunita Devi',
  phone: '9876543210',
  area: 'Bhopal, MP',
  lat: 23.2599,
  lng: 77.4126,
  skills: ['Silai', 'Cooking', 'Cleaning'],
  preferredLanguage: 'hi',
  experience: 3,
  emergencyContact: '+919876543211',
  appliedJobs: [],
  generatedResume: null
}

export const MOCK_JOBS = [
  {
    id: 'job_001',
    title: 'Silai Worker',
    titleHi: 'सिलाई वर्कर',
    company: 'Sharma Garments',
    description: 'Kapdon ki silai ka kaam. Anubhav zaruri. Sewing machine provided.',
    descriptionHi: 'कपड़ों की सिलाई का काम। अनुभव ज़रूरी। सिलाई मशीन दी जाएगी।',
    skills: ['Silai', 'Packing'],
    salary: 350,
    hours: 8,
    location: 'Arera Colony, Bhopal',
    lat: 23.2700,
    lng: 77.4000,
    phone: '9876541001',
    isVerified: true,
    trustScore: 90,
    trustLabel: 'Highly Trusted',
    datePosted: '2 Apr 2025',
    applicants: 12
  },
  {
    id: 'job_002',
    title: 'Data Entry Operator',
    titleHi: 'डेटा एंट्री ऑपरेटर',
    company: 'TechHelp Solutions',
    description: 'Computer data entry work. Basic typing required. 6 hours/day.',
    descriptionHi: 'कंप्यूटर डेटा एंट्री काम। बेसिक टाइपिंग आवश्यक। 6 घंटे/दिन।',
    skills: ['Data Entry'],
    salary: 420,
    hours: 6,
    location: 'MP Nagar, Bhopal',
    lat: 23.2350,
    lng: 77.4300,
    phone: '9876541002',
    isVerified: true,
    trustScore: 75,
    trustLabel: 'Trusted',
    datePosted: '3 Apr 2025',
    applicants: 7
  },
  {
    id: 'job_003',
    title: 'Kitchen Helper',
    titleHi: 'रसोई सहायक',
    company: 'Naya Roshni NGO',
    description: 'Khana pakane mein help karna. NGO canteen. Dal-roti banana.',
    descriptionHi: 'खाना पकाने में मदद करना। NGO कैंटीन। दाल-रोटी बनाना।',
    skills: ['Cooking', 'Cleaning'],
    salary: 300,
    hours: 7,
    location: 'Shahpura, Bhopal',
    lat: 23.2480,
    lng: 77.4200,
    phone: '9876541003',
    isVerified: false,
    trustScore: 68,
    trustLabel: 'Trusted',
    datePosted: '1 Apr 2025',
    applicants: 19
  },
  {
    id: 'job_004',
    title: 'Hospital Cleaning Staff',
    titleHi: 'अस्पताल सफाई कर्मी',
    company: 'Bhopal Civil Hospital',
    description: 'Ward cleaning and sanitization. Morning shift 7am-2pm.',
    descriptionHi: 'वार्ड सफाई और सैनिटाइजेशन। मॉर्निंग शिफ्ट सुबह 7-2 बजे।',
    skills: ['Cleaning', 'Nursing Help'],
    salary: 320,
    hours: 7,
    location: 'Sultania Road, Bhopal',
    lat: 23.2650,
    lng: 77.4180,
    phone: '9876541004',
    isVerified: true,
    trustScore: 88,
    trustLabel: 'Highly Trusted',
    datePosted: '4 Apr 2025',
    applicants: 25
  },
  {
    id: 'job_005',
    title: 'Beauty Parlour Assistant',
    titleHi: 'ब्यूटी पार्लर असिस्टेंट',
    company: 'Priya Beauty Studio',
    description: 'Assist in beauty treatments. No experience needed. Training given.',
    descriptionHi: 'ब्यूटी ट्रीटमेंट में सहायता। अनुभव नहीं चाहिए। Training दी जाएगी।',
    skills: ['Beauty Work'],
    salary: 280,
    hours: 6,
    location: 'New Market, Bhopal',
    lat: 23.2530,
    lng: 77.4010,
    phone: '9876541005',
    isVerified: false,
    trustScore: 52,
    trustLabel: 'Moderate',
    datePosted: '2 Apr 2025',
    applicants: 4
  },
  {
    id: 'job_006',
    title: 'Packing Worker',
    titleHi: 'पैकिंग वर्कर',
    company: 'Bhopal Packagers Pvt Ltd',
    description: 'Product packing in factory. Sitting work. Good light and ventilation.',
    descriptionHi: 'फैक्ट्री में उत्पाद पैकिंग। बैठकर काम। अच्छी रोशनी और हवा।',
    skills: ['Packing', 'Factory Work'],
    salary: 310,
    hours: 8,
    location: 'Mandideep Industrial Area',
    lat: 23.1050,
    lng: 77.5200,
    phone: '9876541006',
    isVerified: true,
    trustScore: 71,
    trustLabel: 'Trusted',
    datePosted: '3 Apr 2025',
    applicants: 31
  }
]

export const MOCK_APPLICATIONS = [
  { id: 'app_001', jobId: 'job_001', jobTitle: 'Silai Worker', company: 'Sharma Garments', appliedDate: '2 Apr 2025', status: 'Shortlisted', method: 'whatsapp' },
  { id: 'app_002', jobId: 'job_003', jobTitle: 'Kitchen Helper', company: 'Naya Roshni NGO', appliedDate: '1 Apr 2025', status: 'Applied', method: 'call' },
  { id: 'app_003', jobId: 'job_004', jobTitle: 'Hospital Cleaning', company: 'Bhopal Civil Hospital', appliedDate: '4 Apr 2025', status: 'Hired', method: 'whatsapp' }
]

export const MOCK_SCHEMES = [
  { id: 'sch_001', name: 'PM Vishwakarma Yojana', nameHi: 'पीएम विश्वकर्मा योजना', ministry: 'Ministry of MSME', benefit: 'Free skill training + ₹15,000 toolkit allowance for artisans', benefitHi: 'मुफ्त कौशल प्रशिक्षण + ₹15,000 टूलकिट भत्ता', eligibleSkills: ['Silai', 'Beauty Work'], link: 'https://pmvishwakarma.gov.in' },
  { id: 'sch_002', name: 'Pradhan Mantri Kaushal Vikas Yojana', nameHi: 'प्रधानमंत्री कौशल विकास योजना', ministry: 'Ministry of Skill Development', benefit: 'Free vocational training with government certification', benefitHi: 'सरकारी प्रमाणपत्र के साथ मुफ्त व्यावसायिक प्रशिक्षण', eligibleSkills: ['Data Entry', 'Factory Work', 'Packing'], link: 'https://pmkvyofficial.org' },
  { id: 'sch_003', name: 'National Nutrition Mission', nameHi: 'राष्ट्रीय पोषण मिशन', ministry: 'Ministry of Women & Child Development', benefit: 'Jobs for women in Anganwadi centers — ₹12,000/month', benefitHi: 'आंगनवाड़ी केंद्रों में नौकरी — ₹12,000/माह', eligibleSkills: ['Cooking', 'Nursing Help', 'Shiksha'], link: 'https://wcd.nic.in' },
  { id: 'sch_004', name: 'MNREGA Scheme', nameHi: 'मनरेगा योजना', ministry: 'Ministry of Rural Development', benefit: 'Guaranteed 100 days of employment per year', benefitHi: 'वर्ष में 100 दिन का रोजगार की गारंटी', eligibleSkills: ['Kheti', 'Factory Work'], link: 'https://nrega.nic.in' }
]

export const MOCK_VIDEOS = [
  { id: 'vid_001', title: 'Phone se job kaise dhundhe', titleHi: 'फोन से नौकरी कैसे ढूंढें', youtubeId: 'dQw4w9WgXcQ', duration: '4:32', language: 'hi', category: 'jobs', thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg' },
  { id: 'vid_002', title: 'Resume kaise banaye', titleHi: 'रेज्यूमे कैसे बनाएं', youtubeId: 'dQw4w9WgXcQ', duration: '6:15', language: 'hi', category: 'resume', thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg' },
  { id: 'vid_003', title: 'Mahilaon ki safety tips', titleHi: 'महिलाओं की सुरक्षा टिप्स', youtubeId: 'dQw4w9WgXcQ', duration: '5:20', language: 'hi', category: 'safety', thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg' },
  { id: 'vid_004', title: 'How to use Rozgar Sathi app', youtubeId: 'dQw4w9WgXcQ', duration: '3:45', language: 'en', category: 'jobs', thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg' }
]

export const MOCK_NOTIFICATIONS = [
  { id: 'notif_001', message: 'आपके पास 3 नई नौकरियां हैं!', messageEn: '3 new jobs near you!', time: '10 minutes ago', read: false },
  { id: 'notif_002', message: 'Sharma Garments ने आपको shortlist किया', messageEn: 'Sharma Garments shortlisted you!', time: '2 hours ago', read: false },
  { id: 'notif_003', message: 'आपका resume ready है', messageEn: 'Your AI resume is ready', time: '1 day ago', read: true }
]

export const MOCK_RESUME = `SUNITA DEVI
फोन: 9876543210 | Bhopal, MP

OBJECTIVE / उद्देश्य:
एक मेहनती और अनुभवी महिला जो सिलाई, खाना बनाने और सफाई में 3 साल का अनुभव रखती हैं।
A hardworking woman with 3 years of experience in stitching, cooking and cleaning work.

SKILLS / कौशल:
• Silai (stitching) - 3 years / सिलाई - 3 वर्ष
• Khana Banana (cooking) / खाना बनाना
• Safai (cleaning) / सफाई

LANGUAGES / भाषाएं:
Hindi (fluent), English (basic) / हिंदी (प्रवाह), अंग्रेजी (बेसिक)

CONTACT / संपर्क:
Phone: 9876543210
Area: Bhopal, Madhya Pradesh`

export const SKILLS_CONFIG = [
  { id: "Silai", hi: "सिलाई", en: "Silai", color: "#ff85a2" },
  { id: "Cooking", hi: "खाना बनाना", en: "Cooking", color: "#ff9f43" },
  { id: "Cleaning", hi: "सफाई", en: "Cleaning", color: "#54a0ff" },
  { id: "Packing", hi: "पैकिंग", en: "Packing", color: "#a29bfe" },
  { id: "Farming", hi: "खेती", en: "Farming", color: "#1dd1a1" },
  { id: "Teaching", hi: "शिक्षा", en: "Teaching", color: "#48dbfb" },
  { id: "Nursing Help", hi: "नर्सिंग हेल्प", en: "Nursing Help", color: "#ff6b6b" },
  { id: "Data Entry", hi: "डाटा एंट्री", en: "Data Entry", color: "#8395a7" },
  { id: "Beauty Work", hi: "ब्यूटी वर्क", en: "Beauty Work", color: "#ff9ff3" },
  { id: "Factory Work", hi: "फैक्ट्री वर्क", en: "Factory Work", color: "#5f27cd" }
];

export const TRANSLATIONS = {
  login: { hi: "लॉगिन", en: "Login" },
  welcome: { hi: "स्वागत है", en: "Welcome" },
  phonePlaceholder: { hi: "अपना मोबाइल नंबर डालें", en: "Enter your mobile number" },
  sendOtp: { hi: "OTP भेजो", en: "Send OTP" },
  otpSent: { hi: "OTP भेजा गया", en: "OTP Sent to" },
  verify: { hi: "Verify करो", en: "Verify" },
  resend: { hi: "OTP फिर से भेजें", en: "Resend OTP" },
  chooseLang: { hi: "अपनी भाषा चुनें", en: "Choose your language" },
  next: { hi: "आगे बढ़ो", en: "Next" },
  giveLocation: { hi: "अपनी location दो", en: "Give Location" },
  locationFound: { hi: "Location मिली ✓", en: "Location Found ✓" },
  whatWork: { hi: "आप क्या काम करती हैं?", en: "What work do you do?" },
  createProfile: { hi: "Profile बनाओ", en: "Create Profile" },
  greeting: { hi: "नमस्ते", en: "Namaste" },
  all: { hi: "सब", en: "All" },
  verified: { hi: "Verified", en: "Verified" },
  skillMatch: { hi: "Skill Match", en: "Skill Match" },
  noJobs: { hi: "कोई नौकरी नहीं मिली", en: "No jobs found" },
  away: { hi: "दूर", en: "away" },
  apply: { hi: "Apply करो", en: "Apply" },
  day: { hi: "दिन", en: "day" },
  hours: { hi: "घंटे", en: "hours" },
  call: { hi: "अभी Call करो", en: "Call Now" },
  whatsapp: { hi: "WhatsApp पर Apply करो", en: "Apply via WhatsApp" },
  listen: { hi: "Job सुनो", en: "Listen to Job" },
  stop: { hi: "⏹ रोको", en: "⏹ Stop" },
  resumeBanao: { hi: "Resume Banao", en: "Generate Resume" },
  editProfile: { hi: "Edit Profile", en: "Edit Profile" },
  myApps: { hi: "मेरी Applications", en: "My Applications" },
  noApps: { hi: "अभी तक कोई application नहीं। नौकरी ढूंढो!", en: "No applications yet. Find a job!" },
  beginner: { hi: "Beginner ⭐", en: "Beginner ⭐" },
  skilled: { hi: "Skilled Worker ⭐⭐⭐", en: "Skilled Worker ⭐⭐⭐" },
  expert: { hi: "Expert ⭐⭐⭐⭐⭐", en: "Expert ⭐⭐⭐⭐⭐" },
  schemesTitle: { hi: "सरकारी योजनाएं", en: "Government Schemes" },
  basedOnSkills: { hi: "आपकी skills के आधार पर", en: "Based on your skills" },
  suggested: { hi: "आपके लिए suggested", en: "Suggested for you" },
  learnMore: { hi: "और जानें", en: "Learn More" },
  learnGrow: { hi: "सीखो और बढ़ो", en: "Learn & Grow" }
};

