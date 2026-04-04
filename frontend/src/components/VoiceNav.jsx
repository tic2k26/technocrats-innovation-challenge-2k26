import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const COMMANDS = [
  { words: ['home', 'होम', 'होम पेज', 'नौकरी', 'jobs', 'जॉब्स'], path: '/home' },
  { words: ['profile', 'प्रोफाइल', 'प्रोफाइल देखो'], path: '/profile' },
  { words: ['resume', 'रिज्यूमे', 'resume banao'], path: '/resume' },
  { words: ['apply', 'आवेदन', 'applications', 'tracker'], path: '/applications' },
  { words: ['schemes', 'योजना', 'government', 'सरकारी'], path: '/schemes' },
  { words: ['tutorials', 'tutorial', 'सीखो', 'learn'], path: '/tutorials' },
];

const VoiceNav = () => {
  const [listening, setListening] = useState(false);
  const [toast, setToast] = useState('');
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const SpeechRecognition = 
      window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;
    // Try Hindi first, fallback handled by alternatives
    recognition.lang = 'hi-IN';

    recognition.onstart = () => {
      setListening(true);
      showToast('🎤 बोलिए... / Speak now...');
    };

    recognition.onresult = (event) => {
      // Check all alternatives
      const results = [];
      for (let i = 0; i < event.results[0].length; i++) {
        results.push(
          event.results[0][i].transcript.toLowerCase().trim()
        );
      }
      
      console.log('Voice heard:', results);
      handleCommand(results);
    };

    recognition.onerror = (event) => {
      console.error('Speech error:', event.error);
      setListening(false);
      if (event.error === 'not-allowed') {
        showToast('❌ Mic permission denied');
      } else if (event.error === 'no-speech') {
        showToast('कुछ सुनाई नहीं दिया। फिर कोशिश करें।');
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
  }, []);

  const handleCommand = (transcripts) => {
    for (const text of transcripts) {
      for (const cmd of COMMANDS) {
        for (const word of cmd.words) {
          if (text.includes(word.toLowerCase())) {
            showToast(`✅ "${text}" → navigating...`);
            setTimeout(() => navigate(cmd.path), 500);
            return;
          }
        }
      }
    }
    showToast(`❓ "${transcripts[0]}" — पहचाना नहीं`);
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    if (listening) {
      recognitionRef.current.stop();
    } else {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error('Recognition start error:', e);
        // Reset and try again
        const SpeechRecognition = 
          window.SpeechRecognition || window.webkitSpeechRecognition;
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.start();
      }
    }
  };

  if (!supported) return null;

  return (
    <>
      {/* Toast notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: '170px',
          left: '10px',
          backgroundColor: 'rgba(0,0,0,0.8)',
          color: 'white',
          padding: '8px 14px',
          borderRadius: '20px',
          fontSize: '13px',
          zIndex: 10000,
          maxWidth: '220px',
          wordBreak: 'break-word'
        }}>
          {toast}
        </div>
      )}

      {/* Mic Button */}
      <button
        onClick={toggleListening}
        title="Voice Navigation — बोलकर navigate करें"
        style={{
          position: 'fixed',
          bottom: '96px',
          left: '20px',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          backgroundColor: listening ? '#dc3545' : '#444',
          color: 'white',
          border: '3px solid white',
          fontSize: '22px',
          cursor: 'pointer',
          zIndex: 9998,
          boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
          animation: listening ? 'pulse-mic 1.2s infinite' : 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {listening ? '🔴' : '🎤'}
      </button>

      <style>{`
        @keyframes pulse-mic {
          0%   { transform: scale(1);    box-shadow: 0 0 0 0 rgba(220,53,69,0.7); }
          50%  { transform: scale(1.1);  box-shadow: 0 0 0 12px rgba(220,53,69,0); }
          100% { transform: scale(1);    box-shadow: 0 0 0 0 rgba(220,53,69,0); }
        }
      `}</style>
    </>
  );
};

export default VoiceNav;
