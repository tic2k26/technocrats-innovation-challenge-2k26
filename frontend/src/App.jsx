import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { UserProvider, useUser } from './context/UserContext';
import { LanguageProvider } from './context/LanguageContext';
import { EmployerAuthProvider, EmployerAuthContext } from './context/EmployerAuthContext';
import { useContext } from 'react';

// Global Components
import SOSButton from './components/user/SOSButton';
import TopNavbar from './components/user/TopNavbar';
import VoiceNav from './components/VoiceNav';
import BottomNav from './components/user/BottomNav';
import NotificationManager from './components/user/NotificationManager';
import EmployerProtectedRoute from './components/employer_portal/EmployerProtectedRoute';

// Lazy Loaded Pages
const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));

// User Pages
const Onboarding = lazy(() => import('./pages/user/Onboarding'));
const Home = lazy(() => import('./pages/user/Home'));
const Jobs = lazy(() => import('./pages/user/Jobs'));
const JobDetail = lazy(() => import('./pages/user/JobDetail'));
const Profile = lazy(() => import('./pages/user/Profile'));
const ApplicationTracker = lazy(() => import('./pages/user/ApplicationTracker'));
const Schemes = lazy(() => import('./pages/user/Schemes'));
const Tutorials = lazy(() => import('./pages/user/Tutorials'));
const VoiceSOS = lazy(() => import('./pages/VoiceSOS'));

// Employer Pages
const EmployerDashboard = lazy(() => import('./pages/employer_portal/EmployerDashboard'));
const PostJob = lazy(() => import('./pages/employer_portal/PostJob'));
const MyJobs = lazy(() => import('./pages/employer_portal/MyJobs'));
const ViewApplicants = lazy(() => import('./pages/employer_portal/ViewApplicants'));
const EmployerProfile = lazy(() => import('./pages/employer_portal/EmployerProfile'));

// Admin Pages
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));



const MobileShell = ({ children }) => {
  const { user } = useUser();
  const { employer } = useContext(EmployerAuthContext);
  const isActive = !!(user || employer);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#e8ddd0', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', fontFamily: '"DM Sans", sans-serif' }}>
      <div style={{ width: '100%', maxWidth: '420px', minHeight: '100vh', backgroundColor: '#f2e8da', position: 'relative', boxShadow: '0 0 60px rgba(0,0,0,0.15)', display: 'flex', flexDirection: 'column' }}>
        <TopNavbar />
        <div className="main-content" style={{ flex: 1, paddingBottom: '72px' }}>
          {children}
        </div>
        {isActive && (
          <>
            <NotificationManager />
            <VoiceNav />
            <SOSButton />
            <BottomNav />
          </>
        )}
      </div>
    </div>
  );
};

const DesktopShell = ({ children }) => (
  <div style={{ minHeight: '100vh', backgroundColor: '#f5f5f5', fontFamily: '"DM Sans", sans-serif', position: 'relative' }}>
    {children}
    <SOSButton />
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { user } = useUser();
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const GlobalStyles = () => (
  <style>{`
    :root {
      --brand:        #7a1520;
      --brand-dark:   #5c0f18;
      --brand-light:  #a01e2d;
      --bg:           #f2e8da;
      --card:         #ffffff;
      --accent:       #fceee5;
      --accent-2:     #fdf7f0;
      --text-1:       #333333;
      --text-2:       #666666;
      --text-3:       #999999;
      --success:      #28a745;
      --warning:      #ff9f43;
      --error:        #dc3545;
      --border:       #e8ddd4;
      --border-light: #f0e8df;
      --shadow-card:  0 10px 30px rgba(0,0,0,0.05);
      --shadow-hover: 0 20px 50px rgba(0,0,0,0.10);
      --r-card:       20px;
      --r-btn:        16px;
    }

    body { margin: 0; padding: 0; word-break: break-word; background: var(--bg); color: var(--text-1); }
    ::-webkit-scrollbar { width: 0px; } 
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    
    input, select, textarea {
      border-radius: 12px;
      padding: 12px 14px;
      font-size: 15px;
      border: 1.5px solid #D4A0A0;
      font-family: inherit;
    }
    input:focus, select:focus, textarea:focus {
      border-color: #8B1A1A;
      outline: none;
    }

    .card {
      background: var(--card);
      border-radius: var(--r-card);
      box-shadow: var(--shadow-card);
      border: 1px solid var(--border-light);
    }
    
    .btn-primary {
      background: var(--brand);
      color: white;
      border: none;
      border-radius: var(--r-btn);
      font-family: 'DM Sans', sans-serif;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn-primary:hover {
      background: var(--brand-dark);
      transform: translateY(-1px);
    }

    .btn-secondary {
      background: transparent;
      color: var(--brand);
      border: 1.5px solid var(--brand);
      border-radius: var(--r-btn);
      font-family: 'DM Sans', sans-serif;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn-secondary:hover { background: var(--accent); }

    .badge { display: inline-flex; align-items: center; gap: 5px; padding: 4px 12px; border-radius: 100px; font-size: 0.75rem; font-weight: 700; }
    .badge-success { background: rgba(40,167,69,0.12); color: #28a745; }
    .badge-warning { background: rgba(255,159,67,0.15); color: #e08c2a; }
    .badge-error   { background: rgba(220,53,69,0.12);  color: #dc3545; }
    .badge-brand   { background: rgba(122,21,32,0.1);   color: var(--brand); }

    .data-table { width: 100%; border-collapse: collapse; }
    .data-table th {
      padding: 14px 16px;
      text-align: left;
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--text-3);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      background: var(--accent-2);
      border-bottom: 1.5px solid var(--border);
    }
    .data-table td {
      padding: 16px;
      font-size: 0.9rem;
      color: var(--text-1);
      border-bottom: 1px solid var(--border-light);
    }

    .spinner {
      width: 36px; height: 36px;
      border: 3px solid var(--border);
      border-top-color: var(--brand);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `}</style>
);

const App = () => {
  return (
    <LanguageProvider>
      <UserProvider>
        <EmployerAuthProvider>
          <GlobalStyles />
            {/* Suspense wrapper for lazy loading optimizations */}
            <Suspense fallback={
               <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', backgroundColor: '#F9F6F0' }}>
                 <div className="spinner" style={{ borderTopColor: '#7a1520', width: '48px', height: '48px', borderWidth: '4px' }}></div>
                 <p style={{ marginTop: '20px', color: '#7a1520', fontWeight: 'bold', fontFamily: '"DM Sans", sans-serif', letterSpacing: '1px' }}>Loading ✨...</p>
               </div>
            }>
              <Routes>
                {/* Public Routes - Full Width */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/signup/worker" element={<SignupPage />} />
                <Route path="/signup/employer" element={<SignupPage />} />
                <Route path="/onboarding" element={<MobileShell><Onboarding /></MobileShell>} />

                {/* User Portal Protected Routes - Mobile shell */}
                <Route path="/home" element={<ProtectedRoute><MobileShell><Home /></MobileShell></ProtectedRoute>} />
                <Route path="/jobs" element={<ProtectedRoute><MobileShell><Jobs /></MobileShell></ProtectedRoute>} />
                <Route path="/job/:id" element={<ProtectedRoute><MobileShell><JobDetail /></MobileShell></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><MobileShell><Profile /></MobileShell></ProtectedRoute>} />
                <Route path="/applications" element={<ProtectedRoute><MobileShell><ApplicationTracker /></MobileShell></ProtectedRoute>} />
                <Route path="/schemes" element={<ProtectedRoute><MobileShell><Schemes /></MobileShell></ProtectedRoute>} />
                <Route path="/tutorials" element={<ProtectedRoute><MobileShell><Tutorials /></MobileShell></ProtectedRoute>} />
                <Route path="/sos/voice" element={<MobileShell><VoiceSOS /></MobileShell>} />

                {/* Employer Portal Routes - Desktop shell */}
                <Route path="/employer/dashboard" element={<EmployerProtectedRoute><DesktopShell><EmployerDashboard /></DesktopShell></EmployerProtectedRoute>} />
                <Route path="/employer/post"      element={<EmployerProtectedRoute><DesktopShell><PostJob /></DesktopShell></EmployerProtectedRoute>} />
                <Route path="/employer/my-jobs"   element={<EmployerProtectedRoute><DesktopShell><MyJobs /></DesktopShell></EmployerProtectedRoute>} />
                <Route path="/employer/applicants" element={<EmployerProtectedRoute><DesktopShell><ViewApplicants /></DesktopShell></EmployerProtectedRoute>} />
                <Route path="/employer/jobs/:jobId/applicants" element={<EmployerProtectedRoute><DesktopShell><ViewApplicants /></DesktopShell></EmployerProtectedRoute>} />
                <Route path="/employer/profile"    element={<EmployerProtectedRoute><DesktopShell><EmployerProfile /></DesktopShell></EmployerProtectedRoute>} />

                {/* Admin Portal Routes - Desktop shell */}
                <Route path="/admin/login" element={<DesktopShell><AdminLogin /></DesktopShell>} />
                <Route path="/admin/dashboard" element={<DesktopShell><AdminDashboard /></DesktopShell>} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
        </EmployerAuthProvider>
      </UserProvider>
    </LanguageProvider>
  );
}

export default App;