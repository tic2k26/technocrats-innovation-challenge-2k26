import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const AdminLogin = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    if (username === 'admin' && password === 'rozgar2024') {
      localStorage.setItem('isAdmin', 'true');
      navigate('/admin/dashboard');
    } else {
      setError('Invalid username or password');
    }
  };

  return (
    <div style={{
      height: '100vh', width: '100%', 
      display: 'flex', flexDirection: 'column', 
      justifyContent: 'center', alignItems: 'center',
      backgroundColor: '#f2e8da', padding: '24px', 
      fontFamily: '"DM Sans", sans-serif',
      boxSizing: 'border-box'
    }}>
      <div style={{
        backgroundColor: 'white', borderRadius: '24px', 
        padding: '32px 24px', width: '100%', maxWidth: '400px', 
        textAlign: 'center', boxShadow: '0 20px 50px rgba(0,0,0,0.1)'
      }}>
        <div style={{ fontSize: '40px', marginBottom: '8px' }}>🛡️</div>
        <h2 style={{ color: '#8B1A1A', fontFamily: '"Playfair Display", serif', marginBottom: '24px' }}>Admin Login</h2>
        
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <input 
            type="text" 
            placeholder="Username" 
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={{ padding: '14px', borderRadius: '12px', border: '1px solid #ddd', fontSize: '15px' }}
          />
          <input 
            type="password" 
            placeholder="Password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ padding: '14px', borderRadius: '12px', border: '1px solid #ddd', fontSize: '15px' }}
          />
          {error && <p style={{ color: '#dc3545', fontSize: '13px', margin: 0, fontWeight: 'bold' }}>{error}</p>}
          <button 
            type="submit" 
            style={{ 
              padding: '16px', backgroundColor: '#8B1A1A', color: 'white', 
              border: 'none', borderRadius: '12px', fontWeight: 'bold', 
              fontSize: '16px', cursor: 'pointer', marginTop: '8px'
            }}
          >
            Access Dashboard
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
