import { useState, useEffect, useRef } from 'react';
import { Search, Send, MoreVertical, Paperclip, Mic, Phone, Video, CheckCheck } from 'lucide-react';
import { getMyConversations, getConversationMessages, sendMessage, markMessagesAsRead } from '../api/messaging';

export default function MessagesPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConversation, setActiveConversation] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const userString = localStorage.getItem('mamacare_user');
  const currentUser = userString ? JSON.parse(userString) : null;

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchConversations = async () => {
    setIsLoadingChats(true);
    try {
      const data = await getMyConversations();
      setConversations(data.conversations || []);
      if (data.conversations?.length > 0) {
        handleSelectConversation(data.conversations[0]);
      }
    } catch (error) {
      console.error("Failed to fetch conversations", error);
    } finally {
      setIsLoadingChats(false);
    }
  };

  const handleSelectConversation = async (conversation: any) => {
    setActiveConversation(conversation);
    setIsLoadingMessages(true);
    try {
      const data = await getConversationMessages(conversation._id);
      setMessages(data.messages || []);
      await markMessagesAsRead(conversation._id);
    } catch (error) {
      console.error("Failed to fetch messages", error);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation) return;

    setIsSending(true);
    try {
      const data = await sendMessage(activeConversation._id, newMessage);
      setMessages(prev => [...prev, data.data]);
      setNewMessage('');
      
      setConversations(prev => 
        prev.map(c => c._id === activeConversation._id ? { ...c, lastMessage: newMessage, lastMessageAt: new Date() } : c)
      );
    } catch (error) {
      console.error("Failed to send message", error);
    } finally {
      setIsSending(false);
    }
  };

  const filteredConversations = conversations.filter(c => 
    c.mother?.fullName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-[1500px] mx-auto h-[calc(100vh-140px)] flex flex-col">
      
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Messages and Enquiries</h1>
        <p className="text-sm text-gray-500 mt-1">View and manage messages and enquiries received from mothers through WhatsApp</p>
      </div>

      {/* Main 3-Column Layout */}
      <div className="flex-1 flex gap-6 min-h-0 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        
        {/* LEFT: Message Inbox List */}
        <div className="w-[45%] flex flex-col border-r border-gray-100">
          <div className="p-4 border-b border-gray-100 bg-[#f8fafc]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Search messages..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-6 py-3 bg-[#f8fafc] border-b border-gray-100 text-xs font-bold text-gray-500 uppercase tracking-wider">
            <span>Message Inbox</span>
            <span>Status</span>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#F4F7F6]">
            {isLoadingChats ? (
              <div className="p-8 text-center text-sm text-gray-400">Loading chats...</div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-400">No messages found.</div>
            ) : (
              filteredConversations.map(chat => (
                <div 
                  key={chat._id} 
                  onClick={() => handleSelectConversation(chat)}
                  className={`flex items-center justify-between p-4 border-b border-white cursor-pointer transition-colors ${activeConversation?._id === chat._id ? 'bg-white shadow-sm' : 'hover:bg-white/50'}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-mamacare-dark/10 flex items-center justify-center text-mamacare-dark font-bold text-sm">
                      {chat.mother?.fullName?.charAt(0) || 'M'}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">{chat.mother?.fullName}</p>
                      <p className="text-xs text-gray-500 truncate w-48">{chat.lastMessage || 'No messages yet'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-gray-400 mb-1">
                      {chat.lastMessageAt ? new Date(chat.lastMessageAt).toLocaleTimeString([], { timeStyle: 'short' }) : ''}
                    </p>
                    <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded-md">
                      Resolved
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT: WhatsApp Style Chat Interface */}
        <div className="w-[55%] flex flex-col bg-[#e5ddd5] relative">
          {/* Subtle Background Pattern */}
          <div className="absolute inset-0 opacity-40 pointer-events-none" style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")', backgroundSize: 'cover' }}></div>

          {activeConversation ? (
            <>
              {/* Chat Header */}
              <div className="relative z-10 bg-white p-4 flex items-center justify-between shadow-sm border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-mamacare-dark flex items-center justify-center text-white font-bold">
                    {activeConversation.mother?.fullName?.charAt(0) || 'M'}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-800 text-sm">Mama Care+</h3>
                    <p className="text-xs text-gray-500">{activeConversation.mother?.fullName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-gray-500">
                  <Video size={20} className="cursor-pointer hover:text-mamacare-dark" />
                  <Phone size={18} className="cursor-pointer hover:text-mamacare-dark" />
                  <MoreVertical size={20} className="cursor-pointer hover:text-mamacare-dark" />
                </div>
              </div>

              {/* Chat Messages Area */}
              <div className="relative z-10 flex-1 p-6 overflow-y-auto space-y-4 custom-scrollbar">
                <div className="flex justify-center mb-4">
                  <span className="bg-white/80 text-gray-500 text-xs font-medium px-3 py-1 rounded-full shadow-sm">Today</span>
                </div>

                {isLoadingMessages ? (
                  <div className="text-center text-gray-500 text-sm">Loading messages...</div>
                ) : (
                  messages.map((msg, index) => {
                    const isMe = msg.sender?._id === currentUser?.id || msg.sender === currentUser?.id;
                    
                    return (
                      <div key={index} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] p-3 rounded-xl shadow-sm relative ${isMe ? 'bg-[#dcf8c6] rounded-tr-none' : 'bg-white rounded-tl-none'}`}>
                          <p className="text-sm text-gray-800">{msg.body}</p>
                          <div className="flex justify-end items-center gap-1 mt-1">
                            <span className="text-[10px] text-gray-500">
                              {new Date(msg.createdAt).toLocaleTimeString([], { timeStyle: 'short' })}
                            </span>
                            {isMe && <CheckCheck size={14} className="text-blue-500" />}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input Area */}
              <div className="relative z-10 bg-[#f0f0f0] p-3 flex items-center gap-2 border-t border-gray-200">
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Message" 
                  className="flex-1 px-4 py-2.5 bg-white border border-gray-200 rounded-full text-sm focus:outline-none"
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage(e)}
                />
                <button className="p-2 text-gray-500 hover:text-gray-700"><Paperclip size={20} /></button>
                <button className="p-2 text-gray-500 hover:text-gray-700"><Mic size={20} /></button>
                <button 
                  onClick={handleSendMessage}
                  disabled={isSending || !newMessage.trim()}
                  className="w-10 h-10 bg-[#00765d] rounded-full flex items-center justify-center text-white hover:bg-[#005f4a] transition-colors disabled:opacity-50"
                >
                  <Send size={18} className="-ml-0.5" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center relative z-10">
              <p className="text-gray-500 text-sm">Select a conversation to start messaging</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}