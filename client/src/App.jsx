import React, { useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import Sidebar from './components/Sidebar';
import ChatWindow from './components/ChatWindow';
import NewChatModal from './components/NewChatModal';

// Storage keys
const CONTACTS_KEY = 'whatsapp_contacts';
const MESSAGES_KEY = 'whatsapp_messages';
const USER_KEY = 'whatsapp_user';
const SERVER_URL = 'http://localhost:5000';

function App() {
    const [user, setUser] = useState(() => JSON.parse(localStorage.getItem(USER_KEY)) || null);
    const [contacts, setContacts] = useState(() => JSON.parse(localStorage.getItem(CONTACTS_KEY)) || []);
    const [messages, setMessages] = useState(() => JSON.parse(localStorage.getItem(MESSAGES_KEY)) || {});
    const [selectedContact, setSelectedContact] = useState(null);
    const [messageInput, setMessageInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Bonus Features State
    const [filePreview, setFilePreview] = useState(null);
    const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);

    // Auth State
    const [authState, setAuthState] = useState(user ? 'authenticated' : 'phone-input');
    const [loginInput, setLoginInput] = useState({ name: '', phone: '' });
    const [isLoading, setIsLoading] = useState(false);
    const [userOtp, setUserOtp] = useState('');

    const socketRef = useRef(null);

    // Persist data
    useEffect(() => {
        if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    }, [user]);

    useEffect(() => {
        localStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
    }, [contacts]);

    useEffect(() => {
        localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
    }, [messages]);

    // Socket Setup
    useEffect(() => {
        if (!user || authState !== 'authenticated') return;

        socketRef.current = io(SERVER_URL);

        socketRef.current.on('connect', () => {
            socketRef.current.emit('join', { username: user.name, phone: user.phone });
        });

        socketRef.current.on('message', (msg) => {
            const phone = msg.fromPhone;

            // Add to messages
            setMessages(prev => ({
                ...prev,
                [phone]: [...(prev[phone] || []), { ...msg, sender: 'other' }]
            }));

            // Update contact or add new one
            setContacts(prev => {
                const existing = prev.find(c => c.phone === phone);
                if (existing) {
                    return prev.map(c => c.phone === phone ? {
                        ...c,
                        lastMessage: msg.file ? `📎 ${msg.file.type}` : msg.text,
                        lastMessageTime: new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        unreadCount: selectedContact?.phone === phone ? 0 : (c.unreadCount + 1),
                        online: true
                    } : c);
                } else {
                    return [...prev, {
                        name: msg.fromName,
                        phone: phone,
                        online: true,
                        typing: false,
                        lastMessage: msg.file ? `📎 ${msg.file.type}` : msg.text,
                        lastMessageTime: new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        unreadCount: 1
                    }];
                }
            });
        });

        socketRef.current.on('statusUpdate', ({ msgId, status, phone }) => {
            setMessages(prev => {
                const chatMsgs = [...(prev[phone] || [])];
                const msgIdx = chatMsgs.findIndex(m => m.id === msgId);
                if (msgIdx !== -1) {
                    chatMsgs[msgIdx] = { ...chatMsgs[msgIdx], status };
                }
                return { ...prev, [phone]: chatMsgs };
            });
        });

        socketRef.current.on('typing', ({ fromPhone, isTyping }) => {
            setContacts(prev => prev.map(c => c.phone === fromPhone ? { ...c, typing: isTyping } : c));
        });

        return () => {
            if (socketRef.current) socketRef.current.disconnect();
        };
    }, [user, authState, selectedContact]);

    const handleSendOtp = async (e) => {
        e.preventDefault();
        if (loginInput.name.trim() && loginInput.phone.trim()) {
            setIsLoading(true);
            try {
                const response = await fetch(`${SERVER_URL}/api/send-otp`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ phone: loginInput.phone })
                });
                const data = await response.json();
                if (response.ok) {
                    setAuthState('otp-input');
                    alert(`Real OTP Flow: Check your console or use this simulated SMS: ${data.otp}`);
                } else {
                    alert(data.error || 'Failed to send OTP');
                }
            } catch (err) {
                alert('Connection error. Is the server running?');
            } finally {
                setIsLoading(false);
            }
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const response = await fetch(`${SERVER_URL}/api/verify-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: loginInput.phone, otp: userOtp })
            });
            const data = await response.json();
            if (response.ok) {
                setUser(loginInput);
                setAuthState('authenticated');
            } else {
                alert(data.error || 'Invalid OTP');
            }
        } catch (err) {
            alert('Verification error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = () => {
        if (window.confirm("Are you sure you want to log out?")) {
            localStorage.removeItem(USER_KEY);
            setUser(null);
            setAuthState('phone-input');
            setSelectedContact(null);
            if (socketRef.current) socketRef.current.disconnect();
        }
    };

    const sendMessage = () => {
        if ((!messageInput.trim() && !filePreview) || !selectedContact) return;

        const newMessage = {
            id: Date.now(),
            sender: 'me',
            text: messageInput,
            file: filePreview,
            time: new Date().toISOString(),
            status: 'sent',
            recipientPhone: selectedContact.phone
        };

        const phone = selectedContact.phone;

        // Add locally immediately
        setMessages(prev => ({
            ...prev,
            [phone]: [...(prev[phone] || []), newMessage]
        }));

        setContacts(prev => prev.map(c =>
            c.phone === phone
                ? { ...c, lastMessage: newMessage.file ? `📎 ${newMessage.file.type}` : newMessage.text, lastMessageTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
                : c
        ));

        // Send via Socket
        if (socketRef.current) {
            socketRef.current.emit('sendMessage', newMessage);
        }

        setMessageInput('');
        setFilePreview(null);
        setIsEmojiPickerOpen(false);
    };

    const handleTyping = () => {
        if (socketRef.current && selectedContact) {
            socketRef.current.emit('typing', { recipientPhone: selectedContact.phone, isTyping: true });

            // Debounce "stop typing"
            if (window.typingTimeout) clearTimeout(window.typingTimeout);
            window.typingTimeout = setTimeout(() => {
                socketRef.current.emit('typing', { recipientPhone: selectedContact.phone, isTyping: false });
            }, 3000);
        }
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                setFilePreview({
                    name: file.name,
                    data: event.target.result,
                    type: file.type.startsWith('image') ? 'image' : 'file'
                });
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAddContact = (newContact) => {
        if (!contacts.find(c => c.phone === newContact.phone)) {
            setContacts(prev => [...prev, { ...newContact, online: false, typing: false, lastMessage: '', lastMessageTime: '', unreadCount: 0 }]);
        }
        setSelectedContact(newContact);
    };

    if (authState !== 'authenticated') {
        return (
            <div className="flex items-center justify-center min-h-screen bg-[#0b141a] p-4 font-sans text-[#e9edef]">
                <div className="w-full max-w-md p-8 rounded-2xl bg-[#202c33] border border-[#374248] shadow-2xl relative overflow-hidden">
                    {isLoading && (
                        <div className="absolute inset-0 bg-[#202c33]/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
                            <div className="w-12 h-12 border-4 border-[#00a884] border-t-transparent rounded-full animate-spin mb-4"></div>
                            <p className="text-[#00a884] font-medium">Processing...</p>
                        </div>
                    )}

                    <div className="flex justify-center mb-6">
                        <div className="p-4 bg-[#00a884]/10 rounded-full">
                            <svg viewBox="0 0 24 24" width="48" height="48" className="text-[#00a884]"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.72.937 3.659 1.432 5.631 1.433h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413" /></svg>
                        </div>
                    </div>
                    <h1 className="text-3xl font-bold text-center mb-2">WhatsApp Web</h1>

                    {authState === 'phone-input' ? (
                        <>
                            <p className="text-[#8696a0] text-center mb-8">Enter your details to start messaging</p>
                            <form onSubmit={handleSendOtp} className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-[#8696a0] ml-1 uppercase tracking-wider">Display Name</label>
                                    <input
                                        type="text"
                                        placeholder="E.g. John Doe"
                                        className="w-full px-4 py-3 rounded-xl bg-[#374248] border-none text-[#e9edef] focus:outline-none focus:ring-2 focus:ring-[#00a884] transition-all font-medium"
                                        value={loginInput.name}
                                        onChange={(e) => setLoginInput({ ...loginInput, name: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-[#8696a0] ml-1 uppercase tracking-wider">Phone Number</label>
                                    <input
                                        type="text"
                                        placeholder="+1 234 567 890"
                                        className="w-full px-4 py-3 rounded-xl bg-[#374248] border-none text-[#e9edef] focus:outline-none focus:ring-2 focus:ring-[#00a884] transition-all font-medium"
                                        value={loginInput.phone}
                                        onChange={(e) => setLoginInput({ ...loginInput, phone: e.target.value })}
                                        required
                                    />
                                </div>
                                <button
                                    type="submit"
                                    className="w-full py-4 px-6 bg-[#00a884] hover:bg-[#06cf9c] text-[#111b21] rounded-xl font-bold transition-all shadow-lg shadow-[#00a884]/10 active:scale-[0.98]"
                                >
                                    Get OTP
                                </button>
                            </form>
                        </>
                    ) : (
                        <>
                            <p className="text-[#8696a0] text-center mb-4">Enter the 6-digit code sent to<br /><span className="text-[#e9edef] font-medium">{loginInput.phone}</span></p>
                            <form onSubmit={handleVerifyOtp} className="space-y-6">
                                <input
                                    type="text"
                                    maxLength="6"
                                    placeholder="· · · · · ·"
                                    className="w-full px-4 py-4 rounded-xl bg-[#374248] border-none text-[#e9edef] text-center text-3xl tracking-[1.5rem] focus:outline-none focus:ring-2 focus:ring-[#00a884] transition-all font-bold placeholder:text-[#4a555c]"
                                    value={userOtp}
                                    onChange={(e) => setUserOtp(e.target.value.replace(/\D/g, ''))}
                                    autoFocus
                                    required
                                />
                                <div className="space-y-3">
                                    <button
                                        type="submit"
                                        disabled={userOtp.length !== 6}
                                        className="w-full py-4 px-6 bg-[#00a884] hover:bg-[#06cf9c] disabled:opacity-50 disabled:hover:bg-[#00a884] text-[#111b21] rounded-xl font-bold transition-all shadow-lg shadow-[#00a884]/10 active:scale-[0.98]"
                                    >
                                        Verify & Login
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAuthState('phone-input')}
                                        className="w-full py-2 text-[#00a884] font-medium hover:underline text-sm"
                                    >
                                        Edit Number
                                    </button>
                                </div>
                            </form>
                        </>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen w-full bg-[#0b141a] text-[#e9edef] overflow-hidden">
            <div className="flex w-full h-full">
                <Sidebar
                    contacts={contacts}
                    onSelectContact={(c) => {
                        setSelectedContact(c);
                        setContacts(prev => prev.map(contact =>
                            contact.phone === c.phone ? { ...contact, unreadCount: 0 } : contact
                        ));
                    }}
                    selectedContact={selectedContact}
                    onNewChat={() => setIsModalOpen(true)}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    currentUser={user}
                    onLogout={handleLogout}
                />
                <ChatWindow
                    contact={selectedContact}
                    messages={selectedContact ? (messages[selectedContact.phone] || []) : []}
                    onSendMessage={sendMessage}
                    messageInput={messageInput}
                    setMessageInput={setMessageInput}
                    onTyping={handleTyping}
                    onFileSelect={handleFileSelect}
                    filePreview={filePreview}
                    setFilePreview={setFilePreview}
                    isEmojiPickerOpen={isEmojiPickerOpen}
                    setIsEmojiPickerOpen={setIsEmojiPickerOpen}
                />
            </div>

            <NewChatModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onAddContact={handleAddContact}
            />
        </div>
    );
}

export default App;
