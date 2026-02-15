import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { Send, User, Users, Circle, LogIn } from 'lucide-react';

const socket = io(import.meta.env.VITE_SERVER_URL || 'http://localhost:5000');

function App() {
    const [username, setUsername] = useState('');
    const [joined, setJoined] = useState(false);
    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState([]);
    const [users, setUsers] = useState([]);
    const [typing, setTyping] = useState(null);
    const [selectedUser, setSelectedUser] = useState(null); // null = Public Lounge
    const messagesEndRef = useRef(null);
    const typingTimeoutRef = useRef(null);

    useEffect(() => {
        socket.on('message', (msg) => {
            setMessages((prev) => [...prev, msg]);
        });

        socket.on('userList', (userList) => {
            setUsers(userList);
        });

        socket.on('typing', ({ username, isTyping }) => {
            setTyping(isTyping ? username : null);
        });

        return () => {
            socket.off('message');
            socket.off('userList');
            socket.off('typing');
        };
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, selectedUser]);

    const handleJoin = (e) => {
        e.preventDefault();
        if (username.trim()) {
            socket.emit('join', username);
            setJoined(true);
        }
    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (message.trim()) {
            socket.emit('sendMessage', {
                text: message,
                recipientId: selectedUser?.id || null
            });
            setMessage('');
            socket.emit('typing', false);
        }
    };

    const filteredMessages = messages.filter(msg => {
        if (!selectedUser) {
            // Public Lounge: show messages with no recipientId
            return !msg.recipientId;
        } else {
            // DM: show messages between me and selectedUser
            const isFromMeToHim = msg.from === socket.id && msg.recipientId === selectedUser.id;
            const isFromHimToMe = msg.from === selectedUser.id && msg.recipientId === socket.id;
            return isFromMeToHim || isFromHimToMe;
        }
    });

    const handleTyping = (e) => {
        setMessage(e.target.value);

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

        socket.emit('typing', true);

        typingTimeoutRef.current = setTimeout(() => {
            socket.emit('typing', false);
        }, 2000);
    };

    if (!joined) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-slate-950 p-4">
                <div className="w-full max-w-md p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl">
                    <div className="flex justify-center mb-6">
                        <div className="p-3 bg-blue-600/10 rounded-full">
                            <LogIn className="w-10 h-10 text-blue-500" />
                        </div>
                    </div>
                    <h1 className="text-3xl font-bold text-center mb-2 text-white">Join the Chat</h1>
                    <p className="text-slate-400 text-center mb-8">Enter a username to start messaging</p>
                    <form onSubmit={handleJoin} className="space-y-4">
                        <input
                            type="text"
                            placeholder="Your username..."
                            className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            autoFocus
                        />
                        <button
                            type="submit"
                            className="w-full py-3 px-6 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold transition-all shadow-lg shadow-blue-900/20 active:scale-[0.98]"
                        >
                            Start Chatting
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
            {/* Sidebar */}
            <aside className="w-64 md:w-80 bg-slate-900/50 border-r border-slate-800 flex flex-col backdrop-blur-xl">
                <div className="p-6 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-600 rounded-lg">
                            <Users className="w-6 h-6 text-white" />
                        </div>
                        <h2 className="text-xl font-bold">Chats</h2>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                    {/* Public Lounge Entry */}
                    <button
                        onClick={() => setSelectedUser(null)}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${selectedUser === null ? 'bg-blue-600/20 border border-blue-500/30 text-blue-400' : 'hover:bg-slate-800'
                            }`}
                    >
                        <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center">
                            <Users className="w-5 h-5 text-slate-400" />
                        </div>
                        <div className="text-left font-bold">Public Lounge</div>
                    </button>

                    <div className="py-2 px-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Direct Messages</div>
                    {users.filter(u => u.id !== socket.id).map((u) => (
                        <button
                            key={u.id}
                            onClick={() => setSelectedUser(u)}
                            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${selectedUser?.id === u.id ? 'bg-blue-600/20 border border-blue-500/30 text-blue-400' : 'hover:bg-slate-800'
                                }`}
                        >
                            <div className="relative">
                                <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-lg font-bold text-white">
                                    {u.username[0].toUpperCase()}
                                </div>
                                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-slate-900 rounded-full"></div>
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                                <p className="font-semibold truncate">{u.username}</p>
                                <p className="text-xs text-slate-500">Online</p>
                            </div>
                        </button>
                    ))}
                </div>
                <div className="p-4 border-t border-slate-800 bg-slate-900/30">
                    <div className="flex items-center gap-3 p-2">
                        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold">
                            {username[0].toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold truncate text-slate-300">Signed in as</p>
                            <p className="text-sm font-medium truncate">{username}</p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main Chat Area */}
            <main className="flex-1 flex flex-col relative">
                <header className="h-20 flex items-center px-8 border-b border-slate-800 bg-slate-900/20 backdrop-blur-sm z-10">
                    <div>
                        <h2 className="text-xl font-bold flex items-center gap-2">
                            {selectedUser ? `Chat with ${selectedUser.username}` : 'Public Lounge'}
                            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                        </h2>
                        <p className="text-sm text-slate-400">
                            {selectedUser ? 'Direct Message' : `${users.length} active participants`}
                        </p>
                    </div>
                </header>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-8 space-y-6">
                    {filteredMessages.map((msg, i) => {
                        const isSystem = msg.user === 'System';
                        const isMe = msg.from === socket.id;

                        if (isSystem) {
                            return (
                                <div key={i} className="flex justify-center">
                                    <span className="bg-slate-800/50 text-slate-400 text-xs px-4 py-1.5 rounded-full border border-slate-700/50">
                                        {msg.text}
                                    </span>
                                </div>
                            );
                        }

                        return (
                            <div key={i} className={`flex ${isMe ? 'justify-end' : 'justify-start'} group items-end gap-3`}>
                                {!isMe && (
                                    <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold shrink-0">
                                        {msg.user[0].toUpperCase()}
                                    </div>
                                )}
                                <div className={`max-w-[70%] ${isMe ? 'order-1' : 'order-2'}`}>
                                    <div className={`flex items-center gap-2 mb-1 ${isMe ? 'flex-row-reverse' : ''}`}>
                                        <span className="text-xs font-bold text-slate-400">{msg.user}</span>
                                        <span className="text-[10px] text-slate-600">
                                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                    <div className={`px-4 py-3 rounded-2xl shadow-lg border ${isMe
                                        ? 'bg-blue-600 border-blue-500 text-white rounded-tr-none'
                                        : 'bg-slate-800 border-slate-700 text-slate-100 rounded-tl-none'
                                        }`}>
                                        <p className="text-[15px] leading-relaxed break-words">{msg.text}</p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    <div ref={messagesEndRef} />
                </div>

                {/* Typing and Input */}
                <div className="p-6 bg-slate-950/80 backdrop-blur-md">
                    {typing && (
                        <div className="mb-4 ml-2 flex items-center gap-2 text-sm text-slate-400 animate-in fade-in slide-in-from-bottom-2">
                            <div className="flex gap-1">
                                <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                            </div>
                            <span className="italic">{typing} is typing...</span>
                        </div>
                    )}

                    <form onSubmit={handleSendMessage} className="relative">
                        <input
                            type="text"
                            placeholder="Type a message..."
                            className="w-full pl-6 pr-16 py-4 rounded-2xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-inner"
                            value={message}
                            onChange={handleTyping}
                        />
                        <button
                            type="submit"
                            disabled={!message.trim()}
                            className="absolute right-2 top-2 bottom-2 px-5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:opacity-50 text-white rounded-xl transition-all flex items-center justify-center group"
                        >
                            <Send className="w-5 h-5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </button>
                    </form>
                </div>
            </main>
        </div>
    );
}

export default App;
