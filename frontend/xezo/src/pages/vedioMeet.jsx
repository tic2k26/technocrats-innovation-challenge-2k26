import { useRef , useState , useEffect } from "react";
import TextField  from "@mui/material/TextField";
import Button from "@mui/material/Button";
import io from "socket.io-client";
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff'
import styles from "../style/vedioComponent.module.css" // module cannot have the override method
import IconButton from "@mui/material/IconButton";
import CallEndIcon from '@mui/icons-material/CallEnd'
import MicIcon from '@mui/icons-material/Mic'
import MicOffIcon from '@mui/icons-material/MicOff'
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare'
import Badge from "@mui/material/Badge";
import ChatIcon from '@mui/icons-material/Chat'
import { useNavigate } from 'react-router-dom';
import server from "../environment";
import MicComponent from "../components/MicComponent";


const server_url = server;

var connections = {};

const peerConfigConnections = {
    "iceServers":[{"urls" : "stun:stun.i.google.com:19302"}]}

export default function VideoMeetComponent() {

    var socketRef = useRef();
    let socketIdRef = useRef();

    let localVideoref = useRef();

    let [videoAvailable, setVideoAvailable] = useState(true);

    let [audioAvailable, setAudioAvailable] = useState(true);

    let [video, setVideo] = useState([]);

    let [audio, setAudio] = useState();

    let [screen, setScreen] = useState();

    let [showModal, setModal] = useState(true);

    let [screenAvailable, setScreenAvailable] = useState();

    let [messages, setMessages] = useState([])

    let [message, setMessage] = useState("");

    let [newMessages, setNewMessages] = useState(3);

    let [askForUsername, setAskForUsername] = useState(true);

    let [username, setUsername] = useState("");

    const videoRef = useRef([])

    let [videos, setVideos] = useState([])

    // TODO
    // if(isChrome() === false) {


    // }

    useEffect(() => {
        console.log("HELLO")
        getPermissions();

    })

    let getDislayMedia = () => {
        if (screen) {
            if (navigator.mediaDevices.getDisplayMedia) {
                navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
                    .then(getDislayMediaSuccess)
                    .then((stream) => { })
                    .catch((e) => console.log(e))
            }
        }
    }

    const getPermissions = async () => {
        try {
            const videoPermission = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoPermission) {
                setVideoAvailable(true);
                console.log('Video permission granted');
            } else {
                setVideoAvailable(false);
                console.log('Video permission denied');
            }

            const audioPermission = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (audioPermission) {
                setAudioAvailable(true);
                console.log('Audio permission granted');
            } else {
                setAudioAvailable(false);
                console.log('Audio permission denied');
            }

            if (navigator.mediaDevices.getDisplayMedia) {
                setScreenAvailable(true);
            } else {
                setScreenAvailable(false);
            }

            if (videoAvailable || audioAvailable) {
                const userMediaStream = await navigator.mediaDevices.getUserMedia({ video: videoAvailable, audio: audioAvailable });
                if (userMediaStream) {
                    window.localStream = userMediaStream;
                    if (localVideoref.current) {
                        localVideoref.current.srcObject = userMediaStream;
                    }
                }
            }
        } catch (error) {
            console.log(error);
        }
    };

    useEffect(() => {
        if (video !== undefined && audio !== undefined) {
            getUserMedia();
            console.log("INITIAL MEDIA FETCH ", video, audio);
        }
    }, []) // Only run once on mount
    let getMedia = () => {
        setVideo(videoAvailable);
        setAudio(audioAvailable);
        connectToSocketServer();

    }




    let getUserMediaSuccess = (stream) => {
        try {
            window.localStream.getTracks().forEach(track => track.stop())
        } catch (e) { console.log(e) }

        window.localStream = stream
        localVideoref.current.srcObject = stream

        for (let id in connections) {
            if (id === socketIdRef.current) continue

            connections[id].addStream(window.localStream)

            connections[id].createOffer().then((description) => {
                console.log(description)
                connections[id].setLocalDescription(description)
                    .then(() => {
                        socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }))
                    })
                    .catch(e => console.log(e))
            })
        }

        stream.getTracks().forEach(track => track.onended = () => {
            setVideo(false);
            setAudio(false);

            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { console.log(e) }

            let blackSilence = (...args) => new MediaStream([black(...args), silence()])
            window.localStream = blackSilence()
            localVideoref.current.srcObject = window.localStream

            for (let id in connections) {
                connections[id].addStream(window.localStream)

                connections[id].createOffer().then((description) => {
                    connections[id].setLocalDescription(description)
                        .then(() => {
                            socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }))
                        })
                        .catch(e => console.log(e))
                })
            }
        })
    }

    let getUserMedia = () => {
        if ((video && videoAvailable) || (audio && audioAvailable)) {
            navigator.mediaDevices.getUserMedia({ video: video, audio: audio })
                .then(getUserMediaSuccess)
                .then((stream) => { })
                .catch((e) => console.log(e))
        } else {
            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { console.log(e)}
        }
    }





    let getDislayMediaSuccess = (stream) => {
        console.log("HERE")
        try {
            window.localStream.getTracks().forEach(track => track.stop())
        } catch (e) { console.log(e) }

        window.localStream = stream
        localVideoref.current.srcObject = stream

        for (let id in connections) {
            if (id === socketIdRef.current) continue

            connections[id].addStream(window.localStream)

            connections[id].createOffer().then((description) => {
                connections[id].setLocalDescription(description)
                    .then(() => {
                        socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }))
                    })
                    .catch(e => console.log(e))
            })
        }

        stream.getTracks().forEach(track => track.onended = () => {
            setScreen(false)

            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { console.log(e) }

            let blackSilence = (...args) => new MediaStream([black(...args), silence()])
            window.localStream = blackSilence()
            localVideoref.current.srcObject = window.localStream

            getUserMedia()

        })
    }

    let getDisplayMediaSuccess = (stream) => {

        try{

            window.localStream.getTracks().forEach(track => track.stop()) // in this we are stoping all tracks of video and intead of video we are passing the screen

        }catch(e){
            console.log(e);
        }

        window.localStream = stream;
        localVideoref.current.srcObject = stream;

        for(let id in connections ){
            if(id === socketIdRef.current) continue

            connections[id].addStream(window.localStream)
            connections[id].createOffer().then((description) => {
                connections[id].setLocalDescription(description)
                .then(() => {
                    socketRef.current.emit("signal" , id , JSON.stringify({"sdp" : connections[id].localDescription}))
                })
                .catch((e) => console.log(e))
            })
        }

        stream.getTracks().forEach(track => track.onended = () => {   // on ended screen sharing screen stream will be off and video stream will get on 
            setScreen(false);

            try{

                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track =>track.stop())

            }catch(e){ console.log(e)}

            let blackSilence =(...args )=> new MediaStream([black(...args)] , silence())
            window.localStream = blackSilence
            localVideoref.current.srcObject = window.localStream

            getUserMedia()
        })
    }

    let gotMessageFromServer = (fromId, message) => {
        var signal = JSON.parse(message)

        if (fromId !== socketIdRef.current) {
            if (signal.sdp) {
                connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(() => {
                    if (signal.sdp.type === 'offer') {
                        connections[fromId].createAnswer().then((description) => {
                            connections[fromId].setLocalDescription(description).then(() => {
                                socketRef.current.emit('signal', fromId, JSON.stringify({ 'sdp': connections[fromId].localDescription }))
                            }).catch(e => console.log(e))
                        }).catch(e => console.log(e))
                    }
                }).catch(e => console.log(e))
            }

            if (signal.ice) {
                connections[fromId].addIceCandidate(new RTCIceCandidate(signal.ice)).catch(e => console.log(e))
            }
        }
    }




    let connectToSocketServer = () => {
        socketRef.current = io.connect(server_url, { secure: false })

        socketRef.current.on('signal', gotMessageFromServer)

        socketRef.current.on('connect', () => {
            socketRef.current.emit('join-call', window.location.href)
            socketIdRef.current = socketRef.current.id

            socketRef.current.on('chat-message', addMessage)

            socketRef.current.on('user-left', (id) => {
                setVideos((videos) => videos.filter((video) => video.socketId !== id))
            })

            socketRef.current.on('user-joined', (id, clients) => {
                clients.forEach((socketListId) => {

                    connections[socketListId] = new RTCPeerConnection(peerConfigConnections)
                    // Wait for their ice candidate       
                    connections[socketListId].onicecandidate = function (event) {
                        if (event.candidate != null) {
                            socketRef.current.emit('signal', socketListId, JSON.stringify({ 'ice': event.candidate }))
                        }
                    }

                    // Wait for their video stream
                    connections[socketListId].onaddstream = (event) => {
                        console.log("BEFORE:", videoRef.current);
                        console.log("FINDING ID: ", socketListId);

                        let videoExists = videoRef.current.find(video => video.socketId === socketListId);

                        if (videoExists) {
                            console.log("FOUND EXISTING");

                            // Update the stream of the existing video
                            setVideos(videos => {
                                const updatedVideos = videos.map(video =>
                                    video.socketId === socketListId ? { ...video, stream: event.stream } : video
                                );
                                videoRef.current = updatedVideos;
                                return updatedVideos;
                            });
                        } else {
                            // Create a new video
                            console.log("CREATING NEW");
                            let newVideo = {
                                socketId: socketListId,
                                stream: event.stream,
                                autoplay: true,
                                playsinline: true
                            };

                            setVideos(videos => {
                                const updatedVideos = [...videos, newVideo];
                                videoRef.current = updatedVideos;
                                return updatedVideos;
                            });
                        }
                    };


                    // Add the local video stream
                    if (window.localStream !== undefined && window.localStream !== null) {
                        connections[socketListId].addStream(window.localStream)
                    } else {
                        let blackSilence = (...args) => new MediaStream([black(...args), silence()])
                        window.localStream = blackSilence()
                        connections[socketListId].addStream(window.localStream)
                    }
                })

                if (id === socketIdRef.current) {
                    for (let id2 in connections) {
                        if (id2 === socketIdRef.current) continue

                        try {
                            connections[id2].addStream(window.localStream)
                        } catch (e) { console.log(e)}

                        connections[id2].createOffer().then((description) => {
                            connections[id2].setLocalDescription(description)
                                .then(() => {
                                    socketRef.current.emit('signal', id2, JSON.stringify({ 'sdp': connections[id2].localDescription }))
                                })
                                .catch(e => console.log(e))
                        })
                    }
                }
            })
        })
    }

    let silence = () => {
        let ctx = new AudioContext()
        let oscillator = ctx.createOscillator()
        let dst = oscillator.connect(ctx.createMediaStreamDestination())
        oscillator.start()
        ctx.resume()
        return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false })
    }
    let black = ({ width = 640, height = 480 } = {}) => {
        let canvas = Object.assign(document.createElement("canvas"), { width, height })
        canvas.getContext('2d').fillRect(0, 0, width, height)
        let stream = canvas.captureStream()
        return Object.assign(stream.getVideoTracks()[0], { enabled: false })
    }

    

    useEffect(() => {
        if (screen !== undefined) {
            getDislayMedia();
        }
    }, [screen])
    
    const routeTo = useNavigate();

    const addMessage = (data, sender, socketIdSender) => {
        setMessages((prevMessages) => [
            ...prevMessages,
            { sender: sender, data: data }
        ]);
        if (socketIdSender !== socketIdRef.current) {
            setNewMessages((prevNewMessages) => prevNewMessages + 1);
        }
    };

   let handleVideo = () => {
    setVideo(!video);
   }

   let handleAudio = (newState) => {
    const value = newState !== undefined ? newState : !audio;
    setAudio(value);
    
    // Mute/Unmute local tracks instead of restarting getUserMedia
    if (window.localStream) {
        window.localStream.getAudioTracks().forEach(track => {
            track.enabled = value;
        });
    }
   }

   let handleScreen= () => {
    setScreen(!screen);
   }

   let handleModel = () => {
    setModal(!showModal);
   }

   let endedCall = () => {
    try{

        let tracks = localVideoref.current.srcObject.getTracks();
        tracks.forEach(track => track.stop())


    }catch(e){
        console.log(e)
    }
     window.location.href='/home'

   }

   let getDisplayMedia = () => {
    if(screen){
        if(navigator.mediaDevices.getDisplayMedia){
            navigator.mediaDevices.getDisplayMedia({video : true , audio : true})
            .then(getDisplayMediaSuccess)
            .then((stream) => {})
            .catch((e) => console.log(e))
            .catch((e) => console.log(e))
        }
    }
   }

   // message

   let sendMessage = () => {
    socketRef.current.emit("chat-message" , username , message);
    setMessage( " ")

   }
    
   useEffect(() => {
    if(screen !== undefined){
        getDisplayMedia();
    }
   } ,[screen] )
    
    let connect = () => {
        setAskForUsername(false);
        getMedia();
    }


    return (
        <div style={{ backgroundColor: '#FCF5E5', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            
            {/* Header / Logo Section */}
            <div style={{ position: 'absolute', top: '20px', left: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img src="/Gemini_Generated_Image_sy0g2bsy0g2bsy0g (1) copy.png" style={{ width: '60px', height: '60px' }} alt="Logo" />
                <div>
                   <h2 style={{ margin: 0, color: '#2D3436', fontSize: '1.4rem' }}>आवाज़ साथी</h2>
                   <p style={{ margin: 0, fontSize: '0.8rem', color: '#636E72' }}>Rozgar Sathi SOS</p>
                </div>
            </div>

            {askForUsername === true ? (
                <div style={{ textAlign: 'center', maxWidth: '400px', width: '100%' }}>
                    <h1 style={{ fontFamily: 'Playfair Display, serif', fontWeight: 'bold', fontSize: '2.4rem', marginBottom: '10px' }}>नमस्ते दीदी! 👋</h1>
                    <p style={{ fontSize: '1.1rem', color: '#636E72', marginBottom: '40px' }}>आपकी सुरक्षा हमारी ज़िम्मेदारी है।</p>
                    
                    <div className="card" style={{ padding: '30px', borderRadius: '25px', backgroundColor: 'white', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
                        <TextField 
                            fullWidth
                            label="अपना नाम लिखें" 
                            variant="outlined" 
                            value={username} 
                            onChange={e => setUsername(e.target.value)}
                            sx={{ marginBottom: '20px', '& .MuiOutlinedInput-root': { borderRadius: '15px' }}}
                        />
                        <Button 
                            fullWidth
                            variant="contained" 
                            onClick={connect}
                            className="sos-button-glow"
                            sx={{ 
                                backgroundColor: '#F5A462', 
                                color: 'white', 
                                borderRadius: '15px',
                                padding: '15px',
                                fontSize: '1.2rem',
                                fontWeight: 'bold',
                                '&:hover': { backgroundColor: '#E88E48' }
                            }}
                        >
                            SOS कॉल शुरू करें
                        </Button>
                    </div>
                    
                    <img 
                        src="/WhatsApp Image 2026-01-25 at 08.40.41.jpeg" 
                        style={{ marginTop: '40px', width: '100%', borderRadius: '20px', boxShadow: '0 10px 20px rgba(0,0,0,0.1)' }} 
                        alt="Security Banner" 
                    />
                </div>
            ) : (
                <div style={{ width: '100%', textAlign: 'center', position: 'relative' }}>
                    <h1 style={{ fontSize: '2rem', marginBottom: '10px' }}>बोलें... 🗣️</h1>
                    <p style={{ color: '#636E72', marginBottom: '50px' }}>हम आपकी आवाज़ सुन रहे हैं।</p>

                    {/* BIG MIC BUTTON */}
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '30px' }}>
                        <MicComponent 
                            isMicOn={audio} 
                            onMicToggle={handleAudio} 
                        />
                    </div>

                    {/* WAVEFORM ANIMATION MOCKUP */}
                    <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'center', gap: '5px', height: '40px', alignItems: 'center' }}>
                        {[...Array(15)].map((_, i) => (
                            <div 
                                key={i}
                                style={{
                                    width: '6px',
                                    backgroundColor: audio ? '#F5A462' : '#B2BEC3',
                                    borderRadius: '3px',
                                    height: audio ? `${Math.random() * 40 + 20}px` : '4px',
                                    transition: 'height 0.2s ease'
                                }}
                            ></div>
                        ))}
                    </div>

                    {/* USER CONTROLS */}
                    <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'center', gap: '40px' }}>
                        <IconButton 
                            onClick={endedCall}
                            sx={{ 
                                backgroundColor: '#FF7675', 
                                boxShadow: '0 10px 20px rgba(255, 118, 117, 0.4)', 
                                padding: '20px', 
                                '&:hover': { backgroundColor: '#d63031' } 
                            }}
                        >
                             <CallEndIcon sx={{ color: 'white', fontSize: '40px' }} />
                        </IconButton>
                    </div>

                    {/* HIDDEN AUDIO ELEMENTS */}
                    <div id="audio-container" style={{ display: 'none' }}>
                        {videos.map((v) => (
                            <RemoteAudio key={v.socketId} stream={v.stream} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

// Sub-component for remote audio to ensure srcObject is set correctly
const RemoteAudio = ({ stream }) => {
    const audioRef = useRef();
    useEffect(() => {
        if (audioRef.current && stream) {
            audioRef.current.srcObject = stream;
        }
    }, [stream]);
    return <audio autoPlay ref={audioRef} />;
}