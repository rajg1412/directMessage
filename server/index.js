const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

let onlineUsers = new Map();

io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on('join', (username) => {
        onlineUsers.set(socket.id, { username, id: socket.id });
        io.emit('userList', Array.from(onlineUsers.values()));
        socket.broadcast.emit('message', {
            user: 'System',
            text: `${username} has joined the chat!`,
            timestamp: new Date().toISOString()
        });
    });

    socket.on('sendMessage', ({ text, recipientId }) => {
        const user = onlineUsers.get(socket.id);
        if (!user) return;

        const messageData = {
            user: user.username,
            from: socket.id,
            text,
            timestamp: new Date().toISOString(),
            recipientId // null for public
        };

        if (recipientId) {
            // Private Message: Emit to recipient and sender
            io.to(recipientId).emit('message', messageData);
            socket.emit('message', messageData);
        } else {
            // Public Message: Broadcast to everyone
            io.emit('message', messageData);
        }
    });

    socket.on('typing', (isTyping) => {
        const user = onlineUsers.get(socket.id);
        if (user) {
            socket.broadcast.emit('typing', {
                username: user.username,
                isTyping
            });
        }
    });

    socket.on('disconnect', () => {
        const user = onlineUsers.get(socket.id);
        if (user) {
            onlineUsers.delete(socket.id);
            io.emit('userList', Array.from(onlineUsers.values()));
            io.emit('message', {
                user: 'System',
                text: `${user.username} has left the chat.`,
                timestamp: new Date().toISOString()
            });
        }
        console.log(`User disconnected: ${socket.id}`);
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
