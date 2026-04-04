import React from 'react';

const HELPLINES = [
  { name: "Women's Helpline", hi: "महिला हेल्पलाइन", number: "181", icon: "🚺" },
  { name: "Police", hi: "पुलिस", number: "100", icon: "👮" },
  { name: "Ambulance", hi: "एम्बुलेंस", number: "108", icon: "🚑" },
  { name: "Child Helpline", hi: "चाइल्ड हेल्पलाइन", number: "1098", icon: "👶" },
  { name: "Cyber Crime", hi: "साइबर अपराध", number: "1930", icon: "💻" },
  { name: "NCW Helpline", hi: "NCW हेल्पलाइन", number: "01126942369", icon: "♀" },
];

const HelplineModal = ({ isOpen, onClose, lang = 'hi' }) => {
  if (!isOpen) return null;

  return (
    <div 
      onClick={onClose}
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 10002,
        display: 'flex', alignItems: 'flex-end'
      }}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          backgroundColor: 'white',
          borderRadius: '24px 24px 0 0',
          padding: '32px 24px',
          maxHeight: '80vh',
          boxShadow: '0 -10px 40px rgba(0,0,0,0.2)',
          animation: 'slide-up 0.3s ease-out'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
          <div style={{ width: '40px', height: '4px', backgroundColor: '#eee', borderRadius: '4px' }} />
        </div>
        
        <h2 style={{ color: '#7a1520', fontFamily: '"Playfair Display", serif', marginBottom: '24px', textAlign: 'center' }}>
          Emergency Helpline Numbers
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto' }}>
          {HELPLINES.map((line) => (
            <a 
              key={line.number}
              href={`tel:${line.number}`}
              style={{
                display: 'flex', alignItems: 'center', gap: '16px', textDecoration: 'none',
                padding: '16px', borderRadius: '16px', border: '1px solid #eee', background: '#fdf7f0'
              }}
            >
              <div style={{ fontSize: '24px' }}>{line.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 'bold', color: '#7a1520', fontSize: '15px' }}>{lang === 'hi' ? line.hi : line.name}</div>
                <div style={{ fontSize: '14px', color: '#666' }}>{line.number}</div>
              </div>
              <div style={{ backgroundColor: '#28a745', color: 'white', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📞</div>
            </a>
          ))}
        </div>

        <button 
          onClick={onClose}
          style={{ width: '100%', marginTop: '24px', padding: '16px', background: '#eee', border: 'none', borderRadius: '16px', fontWeight: 'bold', color: '#666' }}
        >
          Cancel
        </button>
      </div>

      <style>{`
        @keyframes slide-up {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default HelplineModal;
