import React from 'react';
import { Search, Plus, Users, MoreVertical } from 'lucide-react';

const Sidebar = ({
    contacts,
    onSelectContact,
    selectedContact,
    onNewChat,
    searchQuery,
    setSearchQuery,
    currentUser,
    onLogout
}) => {
    const filteredContacts = contacts.filter(contact =>
        contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        contact.phone.includes(searchQuery)
    );

    return (
        <aside className="w-80 h-full bg-[#111b21] border-r border-[#222d34] flex flex-col">
            {/* Header */}
            <div className="h-16 px-4 py-2 bg-[#202c33] flex items-center justify-between shrink-0">
                <div className="w-10 h-10 rounded-full bg-[#374248] flex items-center justify-center text-white font-bold overflow-hidden">
                    {currentUser?.name?.[0].toUpperCase() || <Users className="w-6 h-6 text-[#aebac1]" />}
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onNewChat}
                        className="p-2 hover:bg-[#374248] rounded-full transition-colors text-[#aebac1]"
                        title="New Chat"
                    >
                        <Plus className="w-6 h-6" />
                    </button>
                    <button
                        onClick={onLogout}
                        className="p-2 hover:bg-[#374248] rounded-full transition-colors text-[#aebac1]"
                        title="Log Out"
                    >
                        <MoreVertical className="w-6 h-6" />
                    </button>
                </div>
            </div>

            {/* Search */}
            <div className="px-3 py-2">
                <div className="relative flex items-center bg-[#202c33] rounded-lg px-3 py-1.5 focus-within:bg-[#202c33]">
                    <Search className="w-5 h-5 text-[#8696a0] mr-4" />
                    <input
                        type="text"
                        placeholder="Search or start new chat"
                        className="w-full bg-transparent text-[#e9edef] text-sm focus:outline-none placeholder:text-[#8696a0]"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            {/* Contact List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {filteredContacts.map((contact) => (
                    <button
                        key={contact.phone}
                        onClick={() => onSelectContact(contact)}
                        className={`w-full flex items-center gap-3 px-3 py-3 transition-colors border-b border-[#222d34]/50 ${selectedContact?.phone === contact.phone ? 'bg-[#2a3942]' : 'hover:bg-[#202c33]'
                            }`}
                    >
                        <div className="relative shrink-0">
                            <div className="w-12 h-12 rounded-full bg-[#374248] flex items-center justify-center text-white font-bold text-lg">
                                {contact.name[0].toUpperCase()}
                            </div>
                            {contact.online && (
                                <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-[#00a884] border-2 border-[#111b21] rounded-full"></div>
                            )}
                        </div>
                        <div className="flex-1 min-w-0 text-left">
                            <div className="flex justify-between items-baseline">
                                <h3 className="text-[#e9edef] font-medium truncate">{contact.name}</h3>
                                <span className="text-[12px] text-[#8696a0]">
                                    {contact.lastMessageTime || ''}
                                </span>
                            </div>
                            <div className="flex justify-between items-center">
                                <p className="text-sm text-[#8696a0] truncate flex-1">
                                    {contact.typing ? (
                                        <span className="text-[#00a884]">typing...</span>
                                    ) : (
                                        contact.lastMessage || contact.phone
                                    )}
                                </p>
                                {contact.unreadCount > 0 && (
                                    <span className="ml-2 bg-[#00a884] text-[#111b21] text-[12px] font-bold min-w-[20px] h-5 rounded-full flex items-center justify-center px-1">
                                        {contact.unreadCount}
                                    </span>
                                )}
                            </div>
                        </div>
                    </button>
                ))}
                {filteredContacts.length === 0 && searchQuery && (
                    <div className="text-center py-10 px-4">
                        <p className="text-[#8696a0] text-sm">No contacts found</p>
                    </div>
                )}
            </div>
        </aside>
    );
};

export default Sidebar;
