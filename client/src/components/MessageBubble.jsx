import React from 'react';
import { Check, CheckCheck } from 'lucide-react';

const MessageBubble = ({ message, isMe }) => {
    const getStatusIcon = () => {
        if (!isMe) return null;

        switch (message.status) {
            case 'sent':
                return <Check className="w-3.5 h-3.5 text-[#8696a0]" />;
            case 'delivered':
                return <CheckCheck className="w-3.5 h-3.5 text-[#8696a0]" />;
            case 'seen':
                return <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" />;
            default:
                return <Check className="w-3.5 h-3.5 text-[#8696a0]" />;
        }
    };

    const formatTime = (timestamp) => {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    };

    return (
        <div className={`flex w-full mb-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
            <div
                className={`relative max-w-[65%] px-2 py-1.5 rounded-lg shadow-sm ${isMe
                    ? 'bg-[#005c4b] text-[#e9edef] rounded-tr-none'
                    : 'bg-[#202c33] text-[#e9edef] rounded-tl-none'
                    }`}
            >
                <div className="flex flex-col gap-1">
                    {message.file && (
                        <div className="mb-2 rounded overflow-hidden">
                            {message.file.type === 'image' ? (
                                <img src={message.file.data} alt="Attachment" className="max-w-full h-auto rounded-md shadow-sm border border-[#00a884]/20" />
                            ) : (
                                <div className="bg-[#111b21]/50 p-3 rounded flex items-center gap-3 border border-[#374248]">
                                    <div className="w-10 h-10 bg-[#2a3942] rounded flex items-center justify-center">
                                        <span className="text-xs font-bold text-[#8696a0]">FILE</span>
                                    </div>
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-medium truncate max-w-[150px]">{message.file.name}</span>
                                        <span className="text-[10px] text-[#8696a0] uppercase">{message.file.type}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                    {message.text && (
                        <p className="text-[14.5px] pr-12 leading-relaxed whitespace-pre-wrap break-words">
                            {message.text}
                        </p>
                    )}
                    <div className="flex items-center justify-end gap-1 -mt-1 h-4">
                        <span className="text-[10px] text-[#8696a0] uppercase">
                            {formatTime(message.time)}
                        </span>
                        {getStatusIcon()}
                    </div>
                </div>

                {/* Bubble tail - simplified using CSS borders or just custom shape */}
                <div className={`absolute top-0 w-2 h-2 ${isMe
                    ? '-right-1.5 border-t-[8px] border-t-[#005c4b] border-r-[8px] border-r-transparent'
                    : '-left-1.5 border-t-[8px] border-t-[#202c33] border-l-[8px] border-l-transparent'
                    }`}></div>
            </div>
        </div>
    );
};

export default MessageBubble;
