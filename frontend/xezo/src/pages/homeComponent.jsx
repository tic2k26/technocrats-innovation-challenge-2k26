import React from "react";
import withAuth from "../utils/withAuth.jsx";
import { useNavigate } from "react-router-dom";
import { useState , useContext} from "react";
import HistoryIcon from '@mui/icons-material/History';
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import { AuthContext } from "../contexts/AuthContext.jsx";



function HomeComponent(){
    let navigate = useNavigate();
    const [meetingCode , setMeetingCode] = useState("");
    const {addToUserHistory} = useContext(AuthContext);

    let handleJoinHandle = async() => {
        if (!meetingCode) return;
        await addToUserHistory(meetingCode)
        navigate(`/${meetingCode}`)
    }

    return (
         <div style={{ backgroundColor: '#FCF5E5', minHeight: '100vh' }}>
            <nav className="navbar navbar-expand-lg" style={{ padding: '20px', borderBottom: '1px solid rgba(0,0,0,0.05)', backgroundColor: 'white' }}>
                <div className="container-fluid">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <img src="/Gemini_Generated_Image_sy0g2bsy0g2bsy0g (1) copy.png" style={{ width: '60px' }} alt="Logo" />
                        <div>
                            <h2 style={{ margin: 0, color: '#2D3436', fontSize: '1.2rem', fontWeight: 'bold' }}>आवाज़ साथी</h2>
                        </div>
                    </div>
                    
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: '15px' }}>
                        <Button 
                            variant="outlined" 
                            startIcon={<HistoryIcon />}
                            onClick={() => navigate('/history')}
                            sx={{ borderRadius: '12px', color: '#F5A462', borderColor: '#F5A462', fontWeight: 'bold' }}
                        >
                            इतिहास (History)
                        </Button>
                        <Button 
                            variant="contained"
                            onClick={() => { localStorage.removeItem("token"); window.location.href = "http://localhost:8080/listings"; }}
                            sx={{ borderRadius: '12px', backgroundColor: '#FF7675', fontWeight: 'bold', '&:hover': { backgroundColor: '#d63031' } }}
                        >
                            बाहर निकलें (Logout)
                        </Button>
                    </div>
                </div>
            </nav>

            <div className="container mt-5">
                <div className="row align-items-center" style={{ minHeight: '60vh' }}>
                    <div className="col-lg-6 text-center text-lg-start">
                        <h1 style={{ fontWeight: '900', fontSize: '2.8rem', color: '#2D3436' }}>
                            आपकी सुरक्षा, <br />
                            <span style={{ color: '#F5A462' }}>हमारी ताकत।</span>
                        </h1>
                        <p style={{ fontSize: '1.2rem', color: '#636E72', marginTop: '20px' }}>
                            अपना नाम लिखकर SOS कॉल शुरू करें। <br />
                            हम हर कदम पर आपके साथ हैं।
                        </p>

                        <div style={{ marginTop: '40px', display: 'flex', flexDirection: 'column', gap: '15px', maxWidth: '400px', margin: '40px auto 0 auto' }}>
                            <TextField 
                                onChange={e => setMeetingCode(e.target.value)} 
                                label="अपना नाम या कोड लिखें" 
                                variant="outlined" 
                                fullWidth
                                sx={{ backgroundColor: 'white', '& .MuiOutlinedInput-root': { borderRadius: '15px' }}}
                            />
                            <Button 
                                variant="contained" 
                                onClick={handleJoinHandle}
                                sx={{ 
                                    backgroundColor: '#F5A462', 
                                    p: 2, 
                                    borderRadius: '15px', 
                                    fontSize: '1.2rem', 
                                    fontWeight: 'bold',
                                    '&:hover': { backgroundColor: '#E88E48' }
                                }}
                            >
                                कॉल शुरू करें (Start Call)
                            </Button>
                        </div>
                    </div>

                    <div className="col-lg-6 text-center">
                        <img 
                            src="/undraw_group-hangout_o22u.svg" 
                            style={{ width: '80%', marginTop: '30px', opacity: 0.9 }} 
                            alt="Community Support" 
                        />
                    </div>
                </div>
            </div>
         </div>
    )
}



const ProtectedHome = withAuth(HomeComponent);

export default ProtectedHome;
