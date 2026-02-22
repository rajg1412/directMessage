import React, { useState } from 'react';
import { X } from 'lucide-react';

const NewChatModal = ({ isOpen, onClose, onAddContact }) => {
    const [phoneNumber, setPhoneNumber] = useState('');
    const [name, setName] = useState('');

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (phoneNumber.trim() && name.trim()) {
            onAddContact({ name, phone: phoneNumber });
            setPhoneNumber('');
            setName('');
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-[#2a3942] w-full max-w-md p-6 rounded-2xl shadow-2xl border border-[#374248] animate-in fade-in zoom-in duration-200">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-[#e9edef]">Start New Chat</h2>
                    <button
                        onClick={onClose}
                        className="p-1 hover:bg-[#374248] rounded-full text-[#8696a0] hover:text-[#e9edef] transition-colors"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-[#8696a0] mb-1.5">Phone Number</label>
                        <input
                            type="text"
                            placeholder="e.g., +1 234 567 890"
                            className="w-full bg-[#374248] text-[#e9edef] px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00a884] transition-all"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-[#8696a0] mb-1.5">Contact Name</label>
                        <input
                            type="text"
                            placeholder="e.g., John Doe"
                            className="w-full bg-[#374248] text-[#e9edef] px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00a884] transition-all"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>

                    <div className="pt-4 flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-3 px-6 bg-transparent border border-[#374248] text-[#e9edef] rounded-xl font-semibold hover:bg-[#374248] transition-all"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!phoneNumber.trim() || !name.trim()}
                            className="flex-1 py-3 px-6 bg-[#00a884] hover:bg-[#06cf9c] disabled:opacity-50 disabled:hover:bg-[#00a884] text-[#111b21] rounded-xl font-bold transition-all shadow-lg shadow-[#00a884]/20"
                        >
                            Start Chat
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default NewChatModal;
