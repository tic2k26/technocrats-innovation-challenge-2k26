import * as React from 'react';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import TextField from '@mui/material/TextField';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

import { createTheme, ThemeProvider } from '@mui/material/styles';

import Snackbar from '@mui/material/Snackbar';
import { AuthContext } from '../contexts/AuthContext';




// TODO remove, this demo shouldn't need to reset the theme.

const defaultTheme = createTheme();

export default function Authentication() {
    const[username , setUsername]= React.useState("");
    const[formState , setFormState] = React.useState(0);
    const[password , setPassword] = React.useState("");
    const[name , setName] = React.useState("");
    const[message , setMessage] = React.useState("");
    const[error , setError] = React.useState("");
    const {handleRegister , handleLogin} = React.useContext(AuthContext);
    const[open , setOpen] = React.useState(false);

    let handleAuth = async() => {
        try{
            if(formState === 0){
                let result = await handleLogin(username, password);
                setMessage(result);
                setOpen(true);
            } 
            if(formState === 1){
                let result = await handleRegister(name, username, password);
                setMessage(result);
                setOpen(true);
                setError("");
                setFormState(0);
                setPassword("");
            }
        } catch(err){
            let msg = err.response?.data?.message || "Error occurred";
            setError(msg);
        }
    }

    return (
        <div style={{ backgroundColor: '#FCF5E5', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <Paper elevation={10} sx={{ width: '100%', maxWidth: '450px', borderRadius: '30px', overflow: 'hidden', backgroundColor: 'white' }}>
                <Box sx={{ p: 4, textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', alignItems: 'center', marginBottom: '30px' }}>
                        <img src="/Gemini_Generated_Image_sy0g2bsy0g2bsy0g (1) copy.png" style={{ width: '50px' }} alt="Logo" />
                        <h2 style={{ margin: 0, color: '#2D3436', fontWeight: 'bold' }}>आवाज़ साथी</h2>
                    </div>

                    <Box sx={{ mb: 4, display: 'flex', justifyContent: 'center', backgroundColor: '#F9F9FB', borderRadius: '15px', p: '5px' }}>
                        <Button 
                            fullWidth 
                            onClick={() => setFormState(0)}
                            sx={{ 
                                borderRadius: '12px', 
                                backgroundColor: formState === 0 ? '#F5A462' : 'transparent',
                                color: formState === 0 ? 'white' : '#636E72',
                                fontWeight: 'bold',
                                '&:hover': { backgroundColor: formState === 0 ? '#E88E48' : '#EEE' }
                            }}
                        >
                            लॉगिन (Login)
                        </Button>
                        <Button 
                            fullWidth 
                            onClick={() => setFormState(1)}
                            sx={{ 
                                borderRadius: '12px', 
                                backgroundColor: formState === 1 ? '#F5A462' : 'transparent',
                                color: formState === 1 ? 'white' : '#636E72',
                                fontWeight: 'bold',
                                '&:hover': { backgroundColor: formState === 1 ? '#E88E48' : '#EEE' }
                            }}
                        >
                            साइन अप (Sign Up)
                        </Button>
                    </Box>

                    <Box component="form" noValidate>
                        {formState === 1 && (
                            <TextField
                                margin="normal"
                                fullWidth
                                label="पूरा नाम (Full Name)"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' }}}
                            />
                        )}
                        <TextField
                            margin="normal"
                            fullWidth
                            label="यूज़रनेम (Username)"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' }}}
                        />
                        <TextField
                            margin="normal"
                            fullWidth
                            type="password"
                            label="पासवर्ड (Password)"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' }}}
                        />

                        {error && <p style={{ color: '#FF7675', fontSize: '0.9rem', marginTop: '10px' }}>{error}</p>}

                        <Button
                            fullWidth
                            variant="contained"
                            onClick={handleAuth}
                            sx={{ 
                                mt: 3, mb: 2, p: 1.5, 
                                borderRadius: '15px', 
                                backgroundColor: '#F5A462',
                                fontSize: '1.1rem',
                                fontWeight: 'bold',
                                '&:hover': { backgroundColor: '#E88E48' }
                            }}
                        >
                            {formState === 0 ? "लॉगिन करें" : "रजिस्टर करें"}
                        </Button>
                    </Box>
                </Box>
            </Paper>

            <Snackbar
                open={open}
                autoHideDuration={4000}
                onClose={() => setOpen(false)}
                message={message}
            />
        </div>
    );
}