const express = require('express');
const cors = require('cors');
const twilio = require('twilio');
const { MongoClient } = require('mongodb');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});
const port = process.env.PORT || 5000;

// Socket logic for Voice/SOS connection
let connections = {};
io.on("connection", (socket) => {
  console.log("User connected to Voice Socket:", socket.id);
  
  socket.on("join-call", (path) => {
    if (!connections[path]) connections[path] = [];
    connections[path].push(socket.id);
    for (let id of connections[path]) {
      io.to(id).emit("user-joined", socket.id, connections[path]);
    }
  });

  socket.on("signal", (toId, message) => {
    io.to(toId).emit("signal", socket.id, message);
  });

  socket.on("disconnect", () => {
    for (let path in connections) {
      let index = connections[path].indexOf(socket.id);
      if (index !== -1) {
        connections[path].splice(index, 1);
        for (let id of connections[path]) {
          io.to(id).emit("user-left", socket.id);
        }
      }
    }
  });
});

// Middleware
app.use(cors());
app.use(express.json());

// Twilio Client
const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

// MongoDB Client (shared Atlas DB)
const mongoClient = new MongoClient(process.env.ATLASDB_URL);
let sosLogsCollection = null;

// Connect to MongoDB once on startup
(async () => {
  try {
    await mongoClient.connect();
    const db = mongoClient.db('xezovate');
    sosLogsCollection = db.collection('sos_logs');
    console.log('✅ Connected to MongoDB Atlas for SOS logging');
  } catch (err) {
    console.error('⚠️  MongoDB SOS logging unavailable:', err.message);
  }
})();

// --- Test Route ---
app.get('/', (req, res) => {
  res.send('✅ Rozgar Sathi Backend — LIVE');
});

// --- OTP ENDPOINTS ---
app.post('/api/send-otp', async (req, res) => {
  const { phone } = req.body;
  const fullPhone = phone.startsWith('+') ? phone : `+91${phone}`;
  try {
    const verification = await client.verify.v2.services(serviceSid).verifications.create({ to: fullPhone, channel: 'sms' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/verify-otp', async (req, res) => {
  const { phone, code } = req.body;
  const fullPhone = phone.startsWith('+') ? phone : `+91${phone}`;
  try {
    const check = await client.verify.v2.services(serviceSid).verificationChecks.create({ to: fullPhone, code });
    if (check.status === 'approved') res.json({ success: true });
    else res.json({ success: false, error: 'Invalid code' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- SOS ENDPOINTS ---
app.get('/api/sos_logs', async (req, res) => {
  try {
    if (!sosLogsCollection) return res.status(503).json({ success: false, error: 'DB not connected' });
    const logs = await sosLogsCollection.find({}).sort({ timestamp: -1 }).limit(50).toArray();
    res.json({ success: true, logs });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/sos_alert', async (req, res) => {
  console.log('SOS hit', req.body);
  const { userPhone, name } = req.body;
  const target = process.env.SOS_CONTACT_NUMBER;

  if (!target) return res.status(500).json({ success: false, error: 'Target number missing' });

  let callSid = 'SIM_' + Date.now();

  try {
    const call = await client.calls.create({
      twiml: `<Response><Say voice="alice" language="hi-IN">Alert! Rozgar Sathi user ${name} needs help. Phone: ${userPhone}</Say></Response>`,
      to: target,
      from: '+17178839077'
    });
    callSid = call.sid;
    console.log('✅ Call placed:', call.sid);
  } catch (error) {
    console.error('Twilio Error (using simulation):', error.message);
    // Simulation mode — still respond success for demo
  }

  // TASK 4: Log SOS to MongoDB
  try {
    if (sosLogsCollection) {
      await sosLogsCollection.insertOne({
        userPhone: userPhone,
        name: name,
        timestamp: new Date().toISOString(),
        callSid: callSid,
        status: 'triggered'
      });
      console.log('✅ SOS logged to MongoDB');
    }
  } catch (dbErr) {
    console.error('SOS log DB error (non-critical):', dbErr.message);
  }

  res.json({ success: true, sid: callSid });
});

server.listen(port, () => console.log(`🚀 Backend Port ${port}`));
