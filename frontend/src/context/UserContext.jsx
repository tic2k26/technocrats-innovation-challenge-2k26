// Safe user persistence in localStorage
import React, { createContext, useContext, useState } from 'react';

const UserContext = createContext();

const STORAGE_KEY = 'rozgar_user';

const loadUser = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const saveUser = (user) => {
  try {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {}
};

export const UserProvider = ({ children }) => {
  const [user, setUserState] = useState(loadUser);

  const setUser = (userData) => {
    saveUser(userData);
    setUserState(userData);
  };

  const login = (userData) => {
    saveUser(userData);
    setUserState(userData);
  };

  const logout = () => {
    saveUser(null);
    setUserState(null);
    localStorage.removeItem('rozgar_lang');
  };

  const applyToJob = (jobId) => {
    setUser(prev => ({
      ...prev,
      appliedJobs: [...(prev?.appliedJobs || []), jobId]
    }));
  };

  return (
    <UserContext.Provider value={{ user, setUser, login, logout, applyToJob }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) throw new Error("useUser must be used within a UserProvider");
  return context;
};
