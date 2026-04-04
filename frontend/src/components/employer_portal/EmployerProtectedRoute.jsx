import { Navigate } from 'react-router-dom';

export default function EmployerProtectedRoute({ children }) {
  const token = localStorage.getItem('employerToken');

  if (!token) {
    return <Navigate to="/employer/login" replace />;
  }

  return children;
}
