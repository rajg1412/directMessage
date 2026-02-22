const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// State
let onlineUsers = new Map(); // socket.id -> { username, phone }
let phoneToSocket = new Map(); // phone -> socket.id
let pendingOtps = new Map(); // phone -> { otp, expires }

// OTP Endpoints
app.post('/api/send-otp', (req, res) => {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ error: 'Phone is required' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = Date.now() + 5 * 60 * 1000; // 5 mins

    pendingOtps.set(phone, { otp, expires });
    console.log(`[OTP] Generated for ${phone}: ${otp}`);

    // Simulate SMS delay
    setTimeout(() => {
        res.status(200).json({ message: 'OTP sent successfully', otp: otp }); // In real app, don't return OTP in response
    }, 1000);
});

app.post('/api/verify-otp', (req, res) => {
    const { phone, otp } = req.body;
    const record = pendingOtps.get(phone);

    if (record && record.otp === otp && record.expires > Date.now()) {
        pendingOtps.delete(phone);
        res.status(200).json({ success: true });
    } else {
        res.status(400).json({ success: false, error: 'Invalid or expired OTP' });
    }
});

io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on('join', ({ username, phone }) => {
        onlineUsers.set(socket.id, { username, phone });
        phoneToSocket.set(phone, socket.id);

        // Join a private room for this phone number
        socket.join(phone);

        io.emit('userList', Array.from(onlineUsers.values()));
        console.log(`${username} (${phone}) joined`);
    });

    socket.on('sendMessage', (messageData) => {
        const sender = onlineUsers.get(socket.id);
        if (!sender) return;

        const { recipientPhone, text, file, id, time } = messageData;

        const fullMessage = {
            ...messageData,
            sender: 'other', // From recipient's perspective
            fromPhone: sender.phone,
            fromName: sender.username
        };

        if (recipientPhone) {
            // Send to recipient's phone room
            socket.to(recipientPhone).emit('message', fullMessage);
            // Simulate status update back to sender
            setTimeout(() => {
                socket.emit('statusUpdate', { msgId: id, status: 'delivered', phone: recipientPhone });
            }, 500);
        }
    });

    socket.on('typing', ({ recipientPhone, isTyping }) => {
        const sender = onlineUsers.get(socket.id);
        if (sender && recipientPhone) {
            socket.to(recipientPhone).emit('typing', {
                fromPhone: sender.phone,
                isTyping
            });
        }
    });

    socket.on('disconnect', () => {
        const user = onlineUsers.get(socket.id);
        if (user) {
            phoneToSocket.delete(user.phone);
            onlineUsers.delete(socket.id);
            io.emit('userList', Array.from(onlineUsers.values()));
        }
        console.log(`User disconnected: ${socket.id}`);
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
