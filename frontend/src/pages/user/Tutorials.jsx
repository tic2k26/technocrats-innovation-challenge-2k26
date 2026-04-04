import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import { useLanguage } from '../../hooks/useLanguage';

const CATEGORIES = [
  {
    title: '🧵 Silai (Stitching)',
    titleHi: 'सिलाई (Stitching)',
    videos: [
      { id: 'v1', title: 'Online Stitching Classes', thumbnail: 'https://img.youtube.com/vi/aLIfT_M8Bns/mqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLB-0B6S8Zf_uLid92_8fA8f_467S00_9w' },
      { id: 'v2', title: 'Silai Course by Fari Ideas', thumbnail: 'https://img.youtube.com/vi/bQcdW3B6I8Y/mqdefault.jpg', url: 'https://www.youtube.com/@fariideas/playlists' }
    ]
  },
  {
    title: '🍳 Khana Banana (Cooking)',
    titleHi: 'खाना बनाना (Cooking)',
    videos: [
      { id: 'v3', title: '30 Days Cooking Classes', thumbnail: 'https://img.youtube.com/vi/t8b1o8k74B0/mqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLRbeK6Z9A3Z4A-B6vB687H6S3S3X-03Yh' },
      { id: 'v4', title: 'Sanjeev Kapoor Beginners', thumbnail: 'https://img.youtube.com/vi/Z7hY3v9K5Gk/mqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLXvAn_0Fv-S-q-89VpUfM9Oey8p66t7jG' }
    ]
  },
  {
    title: '🧹 Safai & 📦 Packing (Cleaning & Logistics)',
    titleHi: 'सफाई और पैकिंग',
    videos: [
      { id: 'v5', title: 'Clean My Space', thumbnail: 'https://img.youtube.com/vi/uEIf14S-BUI/mqdefault.jpg', url: 'https://www.youtube.com/@cleanmyspace' },
      { id: 'v6', title: 'Warehouse Packing Guide', thumbnail: 'https://img.youtube.com/vi/Xh0o9Y_3fI0/mqdefault.jpg', url: 'https://www.youtube.com/watch?v=Xh0o9Y_3fI0' }
    ]
  },
  {
    title: '🌾 Kheti (Farming)',
    titleHi: 'खेती (Farming)',
    videos: [
      { id: 'v7', title: 'Organic Farming Training', thumbnail: 'https://img.youtube.com/vi/A5f0i7_A4P0/mqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLo99vYV_N3U0_eH_4w72_DshI7v5fPj6_' },
      { id: 'v8', title: 'Soil Management Series', thumbnail: 'https://img.youtube.com/vi/y3V3V8t1T3w/mqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLXmNf6S2S-q2N3Xg8G0f27lBv9rXvD4K9' }
    ]
  },
  {
    title: '💻 Data Entry',
    titleHi: 'डेटा एंट्री',
    videos: [
      { id: 'v9', title: 'Data Entry Course', thumbnail: 'https://img.youtube.com/vi/7uV8L8vHqas/mqdefault.jpg', url: 'https://www.youtube.com/watch?v=7uV8L8vHqas' },
      { id: 'v10', title: 'MS Excel Hindi Course', thumbnail: 'https://img.youtube.com/vi/Vl0h_uY2BJA/mqdefault.jpg', url: 'https://www.youtube.com/watch?v=Vl0h_uY2BJA' }
    ]
  },
  {
    title: '🏥 Nursing Help & 💄 Beauty Work',
    titleHi: 'नर्सिंग हेल्प और ब्यूटी',
    videos: [
      { id: 'v11', title: 'Beauty Parlour Course', thumbnail: 'https://img.youtube.com/vi/J_z8d9p3U3Q/mqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLB-0B6S8Zf_uM_845l2j_2L9-fS991F1P' },
      { id: 'v12', title: 'Nursing & First Aid', thumbnail: 'https://img.youtube.com/vi/5vMw-E4EvyI/mqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PL8dPuuaLjXtN0GE77huSzW6X6A20L61o1' }
    ]
  },
  {
    title: '📚 Teaching',
    titleHi: 'टीचिंग',
    videos: [
      { id: 'v13', title: 'Crash Course Educators', thumbnail: 'https://img.youtube.com/vi/A5f0i7_A4P0/mqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PL8dPuuaLjXtN0GE77huSzW6X6A20L61o1' }
    ]
  }
];

const Tutorials = () => {
  const { user } = useUser();
  const navigate = useNavigate();
  const lang = user?.language || 'hi';

  return (
    <div className="tutorials-page" style={{ padding: '20px', paddingBottom: '90px', backgroundColor: '#f2e8da', minHeight: '100vh' }}>
      <header style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', fontSize: '24px', color: '#7a1520', cursor: 'pointer' }}>←</button>
        <h1 style={{ fontSize: '24px', color: '#7a1520', fontFamily: '"Playfair Display", serif', margin: 0 }}>
          {lang === 'hi' ? 'सीखो और बढ़ो' : 'Learn & Grow'}
        </h1>
      </header>

      {CATEGORIES.map((cat, idx) => (
        <section key={idx} style={{ marginBottom: '30px' }}>
          <h2 style={{ fontSize: '18px', color: '#7a1520', marginBottom: '15px', borderBottom: '2px solid #7a1520', paddingBottom: '5px' }}>
            {lang === 'hi' ? cat.titleHi : cat.title}
          </h2>
          <div className="video-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '15px' }}>
            {cat.videos.map(video => (
              <div 
                key={video.id} 
                onClick={() => window.open(video.url, '_blank')}
                style={{ 
                  backgroundColor: 'white', 
                  borderRadius: '12px', 
                  overflow: 'hidden', 
                  boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
                  cursor: 'pointer',
                  display: 'flex', flexDirection: 'column'
                }}
              >
                <div style={{ position: 'relative', width: '100%', paddingTop: '56.25%' }}>
                  <img src={video.thumbnail} alt={video.title} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.2)' }}>
                    <div style={{ padding: '8px 12px', backgroundColor: 'rgba(255,0,0,0.8)', color: 'white', borderRadius: '8px', fontSize: '10px', fontWeight: 'bold' }}>► PLAY</div>
                  </div>
                </div>
                <div style={{ padding: '10px' }}>
                  <p style={{ margin: 0, fontSize: '13px', fontWeight: 'bold', color: '#333' }}>
                    {video.title}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}

    </div>
  );
};

export default Tutorials;
