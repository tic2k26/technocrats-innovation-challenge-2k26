import { createContext, useState, useEffect } from 'react';

export const EmployerAuthContext = createContext();

export const EmployerAuthProvider = ({ children }) => {
  const [employerToken, setEmployerToken] = useState(localStorage.getItem('employerToken') || null);
  const [employer, setEmployer] = useState(null);

  const loginEmployer = (token, data) => {
    localStorage.setItem('employerToken', token);
    setEmployerToken(token);
    setEmployer(data);
  };

  const logoutEmployer = () => {
    localStorage.removeItem('employerToken');
    setEmployerToken(null);
    setEmployer(null);
  };

  return (
    <EmployerAuthContext.Provider value={{ employer, employerToken, loginEmployer, logoutEmployer }}>
      {children}
    </EmployerAuthContext.Provider>
  );
};
