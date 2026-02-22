import React, { useEffect, useRef } from 'react';
import { Phone, Video, Search, MoreVertical, Paperclip, Smile, Send, X } from 'lucide-react';
import MessageBubble from './MessageBubble';

const ChatWindow = ({
    contact,
    messages,
    onSendMessage,
    messageInput,
    setMessageInput,
    onTyping,
    onFileSelect,
    filePreview,
    setFilePreview,
    isEmojiPickerOpen,
    setIsEmojiPickerOpen
}) => {
    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);

    const emojis = ['😀', '😂', '😍', '🙌', '🔥', '👍', '❤️', '✅', '🙏', '✨', '😢', '😎'];

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    if (!contact) {
        return (
            <div className="flex-1 bg-[#222e35] flex items-center justify-center flex-col text-[#8696a0]">
                <div className="w-64 h-64 mb-10 opacity-20">
                    <div className="w-full h-full rounded-full border-2 border-dashed border-[#8696a0] flex items-center justify-center">
                        <span className="text-4xl font-bold">DS</span>
                    </div>
                </div>
                <h2 className="text-3xl font-light text-[#e9edef] mb-3">WhatsApp Web</h2>
                <p className="text-sm max-w-md text-center">
                    Send and receive messages without keeping your phone online.<br />
                    Use WhatsApp on up to 4 linked devices and 1 phone at the same time.
                </p>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col h-full bg-[#0b141a] relative overflow-hidden">
            {/* Background Overlay */}
            <div className="absolute inset-0 opacity-[0.06] pointer-events-none"
                style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")' }}>
            </div>

            {/* Header */}
            <header className="h-16 px-4 bg-[#202c33] flex items-center justify-between shrink-0 z-10">
                <div className="flex items-center gap-3 cursor-pointer">
                    <div className="w-10 h-10 rounded-full bg-[#374248] flex items-center justify-center text-white font-bold">
                        {contact.name[0].toUpperCase()}
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[#e9edef] font-medium leading-tight">{contact.name}</span>
                        <span className="text-[12px] text-[#8696a0]">
                            {contact.typing ? 'typing...' : (contact.online ? 'online' : 'last seen recently')}
                        </span>
                    </div>
                </div>
                <div className="flex items-center gap-5 text-[#aebac1]">
                    <Video className="w-5 h-5 cursor-pointer hover:text-white" />
                    <Phone className="w-5 h-5 cursor-pointer hover:text-white" />
                    <div className="w-[1px] h-6 bg-[#222d34] mx-1"></div>
                    <Search className="w-5 h-5 cursor-pointer hover:text-white" />
                    <MoreVertical className="w-5 h-5 cursor-pointer hover:text-white" />
                </div>
            </header>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-10 py-4 z-10 custom-scrollbar flex flex-col gap-1">
                {messages.map((msg, idx) => (
                    <MessageBubble
                        key={idx}
                        message={msg}
                        isMe={msg.sender === 'me'}
                    />
                ))}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Box */}
            <footer className="relative px-4 py-2 bg-[#202c33] flex items-center gap-4 shrink-0 z-10">
                {/* Emoji Picker Popover */}
                {isEmojiPickerOpen && (
                    <div className="absolute bottom-full left-4 mb-2 p-2 bg-[#2a3942] rounded-lg shadow-xl grid grid-cols-6 gap-2 border border-[#374248] animate-in fade-in slide-in-from-bottom-2">
                        {emojis.map((emoji) => (
                            <button
                                key={emoji}
                                onClick={() => {
                                    setMessageInput(prev => prev + emoji);
                                    setIsEmojiPickerOpen(false);
                                }}
                                className="text-2xl p-1 hover:bg-[#374248] rounded transition-colors"
                            >
                                {emoji}
                            </button>
                        ))}
                    </div>
                )}

                <div className="flex items-center gap-3 text-[#8696a0]">
                    <Smile
                        className={`w-6 h-6 cursor-pointer hover:text-[#aebac1] ${isEmojiPickerOpen ? 'text-[#00a884]' : ''}`}
                        onClick={() => setIsEmojiPickerOpen(!isEmojiPickerOpen)}
                    />
                    <Paperclip
                        className="w-6 h-6 cursor-pointer hover:text-[#aebac1]"
                        onClick={() => fileInputRef.current?.click()}
                    />
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        onChange={onFileSelect}
                    />
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        onSendMessage();
                    }}
                    className="flex-1 relative"
                >
                    {filePreview && (
                        <div className="absolute bottom-full left-0 mb-4 p-2 bg-[#2a3942] rounded-xl border border-[#374248] flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4">
                            {filePreview.type === 'image' ? (
                                <img src={filePreview.data} alt="Preview" className="w-16 h-16 rounded object-cover" />
                            ) : (
                                <div className="w-16 h-16 bg-[#374248] rounded flex items-center justify-center">
                                    <span className="text-xs font-bold text-[#8696a0]">FILE</span>
                                </div>
                            )}
                            <div className="flex flex-col mr-8 shrink-0">
                                <span className="text-[#e9edef] text-sm font-medium truncate max-w-[150px]">{filePreview.name}</span>
                                <span className="text-[#8696a0] text-xs uppercase">{filePreview.type}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setFilePreview(null)}
                                className="absolute -top-2 -right-2 p-1 bg-[#374248] hover:bg-[#4a555c] rounded-full text-[#e9edef] shadow-lg border border-[#222d34]"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </div>
                    )}
                    <input
                        type="text"
                        placeholder="Type a message"
                        className="w-full bg-[#2a3942] text-[#e9edef] text-[15px] px-4 py-2.5 rounded-lg focus:outline-none placeholder:text-[#8696a0]"
                        value={messageInput}
                        onChange={(e) => {
                            setMessageInput(e.target.value);
                            onTyping();
                        }}
                    />
                </form>
                {(messageInput.trim() || filePreview) ? (
                    <button
                        onClick={onSendMessage}
                        className="text-[#00a884] hover:text-[#06cf9c] p-2"
                    >
                        <Send className="w-6 h-6" />
                    </button>
                ) : (
                    <div className="text-[#8696a0] p-2">
                        <Send className="w-6 h-6 opacity-50" />
                    </div>
                )}
            </footer>
        </div>
    );
};

export default ChatWindow;
