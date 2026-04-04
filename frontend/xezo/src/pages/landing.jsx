import React from "react";
import "../App.css"
import { useNavigate } from "react-router-dom";


export default function LandingPage () {
    const navigate = useNavigate();
    return (
        <div style={{ backgroundColor: '#FCF5E5', minHeight: '100vh', padding: '0' }}>
            
            <nav className="navbar navbar-expand-lg" style={{ padding: '20px', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                <div className="container-fluid">
                   <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                       <img src="/Gemini_Generated_Image_sy0g2bsy0g2bsy0g (1) copy.png" style={{ width: '70px', height: '70px' }} alt="Logo" />
                       <div>
                           <h2 style={{ margin: 0, color: '#2D3436', fontSize: '1.4rem', fontWeight: 'bold' }}>आवाज़ साथी</h2>
                           <p style={{ margin: 0, fontSize: '0.8rem', color: '#636E72' }}>Rozgar Sathi SOS</p>
                       </div>
                   </div>

                   <div style={{ marginLeft: 'auto', display: 'flex', gap: '15px' }}>
                        <button className="btn" style={{ backgroundColor: '#F5A462', color: 'white', borderRadius: '12px', fontWeight: 'bold', padding: '10px 25px' }} onClick={() => navigate("/auth")}>लॉगिन (Login)</button>
                        <button className="btn" style={{ backgroundColor: 'white', color: '#2D3436', border: '1.5px solid #F5A462', borderRadius: '12px', fontWeight: 'bold', padding: '10px 20px' }} onClick={() => navigate("/auth")}>साइन अप (Sign-up)</button>
                   </div>
                </div>
            </nav>

            <div className="container mt-5">
                <div className="row align-items-center">
                    <div className="col-lg-6">
                        <div style={{ padding: '20px' }}>
                            <h1 style={{ color: '#2D3436', fontWeight: '900', fontSize: '3rem', lineHeight: '1.2' }}>
                                आपकी सुरक्षा, <br />
                                <span style={{ color: '#F5A462' }}>हमारी आवाज़।</span>
                            </h1>
                            <p style={{ color: '#636E72', fontSize: '1.2rem', marginTop: '20px', lineHeight: '1.6' }}>
                                दीदी, अब आपको डरने की ज़रूरत नहीं है। <br />
                                किसी भी मुसीबत में, सिर्फ एक बटन दबाएं और <strong style={{ color: '#2D3436' }}>आवाज़ साथी</strong> आपसे जुड़ जाएगा।
                            </p>
                            
                            <div style={{ marginTop: '40px' }}>
                                <button className="btn sos-button-glow" 
                                    style={{ 
                                        backgroundColor: '#F5A462', color: 'white', fontSize: '1.5rem', 
                                        fontWeight: 'bold', padding: '15px 40px', borderRadius: '20px',
                                        boxShadow: '0 10px 25px rgba(245, 164, 98, 0.4)'
                                    }} 
                                    onClick={() => navigate("/auth")}
                                >
                                    शुरू करें (Get Started)
                                </button>
                            </div>
                        </div>
                    </div>
                    
                    <div className="col-lg-6 text-center">
                        <img 
                            src="/undraw_listening-to-podcasts_j0hm.svg" 
                            style={{ width: '80%', transition: 'transform 0.3s ease' }} 
                            alt="Main Illustration" 
                            onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
                            onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                        />
                    </div>
                </div>

                <div className="row mt-5 pt-5 text-center">
                    <div className="col-12">
                        <h3 style={{ color: '#2D3436', marginBottom: '30px' }}>विशेषताएं (Features)</h3>
                    </div>
                    <div className="col-md-4">
                        <div style={{ padding: '20px', borderRadius: '25px', backgroundColor: 'white', marginBottom: '20px' }}>
                            <div style={{ fontSize: '3rem' }}>📻</div>
                            <h5 style={{ fontWeight: 'bold' }}>सिर्फ सुनाई देगा</h5>
                            <p style={{ color: '#636E72' }}>वीडियो की ज़रूरत नहीं, सिर्फ आवाज़ से संपर्क करें।</p>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div style={{ padding: '20px', borderRadius: '25px', backgroundColor: 'white', marginBottom: '20px' }}>
                            <div style={{ fontSize: '3rem' }}>👆</div>
                            <h5 style={{ fontWeight: 'bold' }}>आसान उपयोग</h5>
                            <p style={{ color: '#636E72' }}>दीदी के लिए सबसे सरल डिज़ाइन।</p>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div style={{ padding: '20px', borderRadius: '25px', backgroundColor: 'white', marginBottom: '20px' }}>
                            <div style={{ fontSize: '3rem' }}>🛡️</div>
                            <h5 style={{ fontWeight: 'bold' }}>SOS सुरक्षा</h5>
                            <p style={{ color: '#636E72' }}>मुसीबत में तुरंत सहायता पाएं।</p>
                        </div>
                    </div>
                </div>
            </div>

            <footer style={{ marginTop: '50px', padding: '30px', textAlign: 'center', color: '#636E72', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                <p>© 2026 Rozgar Sathi SOS • रोज़गार साथी</p>
            </footer>
        </div>
    )
}