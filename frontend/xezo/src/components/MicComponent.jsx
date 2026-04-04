import React, { useState, useEffect } from 'react';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import '../styles/MicComponent.css';

/**
 * MicComponent - Large, accessible circular mic button for rural women
 * Audio-only, no video
 * Easily toggleable and accessible for low-literacy users
 */
export default function MicComponent({ onMicToggle, isMicOn = false, disabled = false }) {
  const [micActive, setMicActive] = useState(isMicOn);

  useEffect(() => {
    setMicActive(isMicOn);
  }, [isMicOn]);

  const handleMicToggle = () => {
    if (!disabled) {
      const newState = !micActive;
      setMicActive(newState);
      if (onMicToggle) {
        onMicToggle(newState);
      }
    }
  };

  // Keyboard accessibility (spacebar or Enter)
  const handleKeyDown = (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !disabled) {
      e.preventDefault();
      handleMicToggle();
    }
  };

  return (
    <div className="mic-component-container">
      <button
        className={`mic-circle ${micActive ? 'on' : 'off'} ${disabled ? 'disabled' : ''}`}
        onClick={handleMicToggle}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        aria-label={micActive ? 'Microphone is on. Press to turn off' : 'Microphone is off. Press to turn on'}
        title={micActive ? 'Microphone ON - बंद करने के लिए दबाएं' : 'Microphone OFF - चालू करने के लिए दबाएं'}
      >
        {micActive ? (
          <MicIcon sx={{ fontSize: '80px', color: 'white' }} />
        ) : (
          <MicOffIcon sx={{ fontSize: '80px', color: 'white' }} />
        )}
      </button>
      
      {/* Status indicator text */}
      <div className="mic-status-text">
        <p className={`status ${micActive ? 'active' : 'inactive'}`}>
          {micActive ? '🔴 Mic ON' : '⭕ Mic OFF'}
        </p>
        <p className="mic-hindi-text">
          {micActive ? '🔴 माइक चालू है' : '⭕ माइक बंद है'}
        </p>
      </div>
    </div>
  );
}
