import React, { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import { motion } from 'framer-motion';
import { useUser } from '../context/UserContext';
import { useLanguage } from '../hooks/useLanguage';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const peerConfig = {
  iceServers: [{ urls: 'stun:stun.i.google.com:19302' }]
};

export default function VoiceSOS() {
  const { user } = useUser();
  const { t } = useLanguage();
  const navigate = useNavigate();
  
  const socketRef = useRef();
  const connections = useRef({});
  const localStream = useRef();
  
  const [isMicOn, setIsMicOn] = useState(true);
  const [remoteStreams, setRemoteStreams] = useState([]);
  const [status, setStatus] = useState('Connecting...');

  useEffect(() => {
    startVoiceCall();
    return () => {
      if (localStream.current) {
        localStream.current.getTracks().forEach(t => t.stop());
      }
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  const startVoiceCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStream.current = stream;
      
      socketRef.current = io(BACKEND_URL);
      
      socketRef.current.on('connect', () => {
        setStatus('Live Connection');
        socketRef.current.emit('join-call', 'emergency-room-global');
      });

      socketRef.current.on('signal', (fromId, message) => {
        const signal = JSON.parse(message);
        if (signal.sdp) {
          connections.current[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(() => {
            if (signal.sdp.type === 'offer') {
              connections.current[fromId].createAnswer().then((desc) => {
                connections.current[fromId].setLocalDescription(desc).then(() => {
                  socketRef.current.emit('signal', fromId, JSON.stringify({ sdp: connections.current[fromId].localDescription }));
                });
              });
            }
          });
        }
        if (signal.ice) {
          connections.current[fromId].addIceCandidate(new RTCIceCandidate(signal.ice));
        }
      });

      socketRef.current.on('user-joined', (id, allUsers) => {
        allUsers.forEach(userId => {
          if (userId === socketRef.current.id) return;
          if (connections.current[userId]) return;

          const pc = new RTCPeerConnection(peerConfig);
          connections.current[userId] = pc;

          pc.onicecandidate = (event) => {
            if (event.candidate) {
              socketRef.current.emit('signal', userId, JSON.stringify({ ice: event.candidate }));
            }
          };

          pc.ontrack = (event) => {
            setRemoteStreams(prev => [...prev.filter(s => s.id !== userId), { id: userId, stream: event.streams[0] }]);
          };

          stream.getTracks().forEach(track => pc.addTrack(track, stream));

          pc.createOffer().then(desc => {
            pc.setLocalDescription(desc).then(() => {
              socketRef.current.emit('signal', userId, JSON.stringify({ sdp: pc.localDescription }));
            });
          });
        });
      });

      socketRef.current.on('user-left', (id) => {
        if (connections.current[id]) connections.current[id].close();
        delete connections.current[id];
        setRemoteStreams(prev => prev.filter(s => s.id !== id));
      });

    } catch (err) {
      console.error(err);
      setStatus('Mic Error: ' + err.message);
    }
  };

  const toggleMic = () => {
    if (localStream.current) {
      localStream.current.getAudioTracks()[0].enabled = !isMicOn;
      setIsMicOn(!isMicOn);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#7a1520', color: 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', textAlign: 'center', fontFamily: '"DM Sans", sans-serif' }}>
      
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <h1 style={{ fontFamily: '"Playfair Display", serif', fontSize: '32px', marginBottom: '8px' }}>आवाज़ साथी (Voice SOS)</h1>
        <p style={{ opacity: 0.8, marginBottom: '40px' }}>{status}</p>

        {/* Pulsing Mic Circle */}
        <div style={{ position: 'relative', width: '200px', height: '200px', margin: '0 auto 60px' }}>
          <motion.div 
            animate={{ scale: isMicOn ? [1, 1.2, 1] : 1 }}
            transition={{ repeat: Infinity, duration: 2 }}
            style={{ position: 'absolute', inset: 0, borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.1)' }}
          />
          <div 
            onClick={toggleMic}
            style={{ position: 'absolute', top: '20px', left: '20px', width: '160px', height: '160px', borderRadius: '50%', backgroundColor: 'white', color: '#7a1520', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '64px', cursor: 'pointer', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}
          >
            {isMicOn ? '🎤' : '🔇'}
          </div>
        </div>

        <p style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '40px' }}>
          {isMicOn ? 'हम आपकी आवाज़ सुन रहे हैं...' : 'माइक बंद है'}
        </p>

        <button 
          onClick={() => navigate(-1)}
          style={{ padding: '16px 40px', borderRadius: '100px', backgroundColor: 'white', color: '#7a1520', border: 'none', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer' }}
        >
          कॉल समाप्त करें (End Call)
        </button>
      </motion.div>

      {/* Hidden Remote Audio Elements */}
      {remoteStreams.map(s => <RemoteAudio key={s.id} stream={s.stream} />)}
    </div>
  );
}

function RemoteAudio({ stream }) {
  const ref = useRef();
  useEffect(() => { if (ref.current) ref.current.srcObject = stream; }, [stream]);
  return <audio autoPlay ref={ref} />;
}
