import { useState, useEffect, useRef } from 'react';
import { Search, Send, MoreVertical, Loader2 } from 'lucide-react';
import { getMyConversations, getConversationMessages, sendMessage, markMessagesAsRead } from '../api/messaging';

export default function MessagesPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConversation, setActiveConversation] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Current logged-in user ID (to align sent/received messages)
  const userString = localStorage.getItem('mamacare_user');
  const currentUser = userString ? JSON.parse(userString) : null;

  useEffect(() => {
    fetchConversations();
  }, []);

  // Scroll to bottom when messages change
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
      // Mark as read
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
      // Append the new message locally
      setMessages(prev => [...prev, data.data]);
      setNewMessage('');
      
      // Update the sidebar preview
      setConversations(prev => 
        prev.map(c => c._id === activeConversation._id ? { ...c, lastMessage: newMessage, lastMessageAt: new Date() } : c)
      );
    } catch (error) {
      console.error("Failed to send message", error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      
      {/* Chat List (Left Panel) */}
      <div className="w-1/3 border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Messages & Enquiries</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search messages..." 
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoadingChats ? (
            <div className="flex justify-center p-8 text-mamacare-dark"><Loader2 className="animate-spin" /></div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">No conversations found.</div>
          ) : (
            conversations.map(chat => (
              <div 
                key={chat._id} 
                onClick={() => handleSelectConversation(chat)}
                className={`p-4 border-b border-gray-100 cursor-pointer transition-colors ${activeConversation?._id === chat._id ? 'bg-mamacare-bg border-l-4 border-l-mamacare-dark' : 'hover:bg-gray-50 border-l-4 border-l-transparent'}`}
              >
                <div className="flex justify-between items-center mb-1">
                  {/* The mother object is populated by the backend */}
                  <span className="font-semibold text-gray-800">{chat.mother?.fullName || 'Unknown Mother'}</span>
                  <span className="text-xs text-gray-400">
                    {chat.lastMessageAt ? new Date(chat.lastMessageAt).toLocaleTimeString([], { timeStyle: 'short' }) : ''}
                  </span>
                </div>
                <p className="text-sm text-gray-500 truncate pr-4">
                  {chat.lastMessage || 'No messages yet'}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Active Chat (Right Panel) */}
      {activeConversation ? (
        <div className="w-2/3 flex flex-col bg-gray-50">
          {/* Chat Header */}
          <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-mamacare-bg text-mamacare-dark rounded-full flex items-center justify-center font-bold">
                {activeConversation.mother?.fullName?.charAt(0) || 'M'}
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">{activeConversation.mother?.fullName}</h3>
                <p className="text-xs text-green-500 font-medium">Patient</p>
              </div>
            </div>
            <button className="text-gray-400 hover:text-gray-600"><MoreVertical size={20} /></button>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 p-6 overflow-y-auto space-y-4">
            {isLoadingMessages ? (
              <div className="flex justify-center h-full items-center text-mamacare-dark"><Loader2 className="animate-spin" /></div>
            ) : (
              messages.map((msg, index) => {
                // Check if the logged-in user is the sender
                const isMe = msg.sender?._id === currentUser?.id || msg.sender === currentUser?.id;
                
                return (
                  <div key={index} className={`flex gap-3 max-w-[80%] ${isMe ? 'ml-auto justify-end' : ''}`}>
                    {!isMe && <div className="w-8 h-8 rounded-full bg-gray-300 mt-1 flex-shrink-0"></div>}
                    
                    <div className={`p-3 rounded-2xl shadow-sm border ${isMe ? 'bg-mamacare-dark text-white rounded-tr-none border-mamacare-dark' : 'bg-white text-gray-700 rounded-tl-none border-gray-100'}`}>
                      <p className="text-sm">{msg.body}</p>
                      <span className={`text-[10px] mt-1 block ${isMe ? 'text-gray-300 text-right' : 'text-gray-400'}`}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { timeStyle: 'short' })}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input */}
          <div className="p-4 bg-white border-t border-gray-200">
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input 
                type="text" 
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your reply here..." 
                className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
              />
              <button 
                type="submit"
                disabled={isSending || !newMessage.trim()}
                className="bg-mamacare-dark hover:bg-mamacare-dark/90 disabled:opacity-50 text-white px-4 py-2.5 rounded-lg transition-colors"
              >
                <Send size={18} />
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="w-2/3 flex items-center justify-center text-gray-400">
          Select a conversation to start messaging
        </div>
      )}
    </div>
  );
}