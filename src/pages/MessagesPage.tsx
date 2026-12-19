import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Send, Loader2, ArrowLeft, MessageSquare, Phone, 
  Smile,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getConversationMessages,
  sendMessage,
} from '../api/messaging';
import { connectSocket } from '../api/socket';

type ChatMessage = {
  _id: string;
  body: string;
  sender: any;
  createdAt: string;
  readAt?: string | null;
};

export default function MessagesPage() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConversation, setActiveConversation] = useState<any | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoadingList] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const userString = localStorage.getItem('mamacare_user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const isPatient = currentUser?.role === 'MOTHER';

  // ---- Helpers ----
  const getPartnerName = (conv: any) => {
    if (isPatient) return conv.healthcareWorker?.user?.fullName || 'Doctor';
    return conv.mother?.fullName || 'Patient';
  };

  const getPartnerPhone = (conv: any): string | null => {
    if (isPatient) return conv.healthcareWorker?.user?.phone || null;
    return conv.mother?.phone || null;
  };


 const getConversationStatus = (conv: any): { label: string; color: string } => {
  const status = conv.status || 'UNREAD';
  switch (status) {
    case 'UNREAD':
      return { label: 'Unread', color: 'text-blue-500' };
    case 'ASSIGNED_DOCTOR':
      return { label: 'Assigned a Doctor', color: 'text-purple-600' };
    case 'RESOLVED':
      return { label: 'Resolved', color: 'text-green-600' };
    case 'DONE':
      return { label: 'Done', color: 'text-gray-500' };
    default:
      return { label: status, color: 'text-gray-500' };
  }
};
  const handleSelectConversation = async (conversation: any) => {
    setActiveConversation(conversation);
    setMessages([]);
    setIsLoadingMessages(true);
    try {
      const data = await getConversationMessages(conversation._id);
      setMessages(data.messages || []);
      // The response may also have `conversation` — use it if present
      if (data.conversation) {
        setActiveConversation((prev: any) => ({ ...prev, ...data.conversation }));
      }
    } catch (err) {
      console.error('Failed to fetch messages', err);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // ---- Scroll to bottom ----
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ---- Socket wiring for realtime (typing/presence optional here) ----
  useEffect(() => {
    const socket = connectSocket();
    if (!socket) return;

    const handleTypingUpdate = () => {
      // Optional — indicator not shown in this design
    };
    socket.on('typing:update', handleTypingUpdate);
    return () => {
      socket.off('typing:update', handleTypingUpdate);
    };
  }, []);

  // ---- Poll active conversation every 10s ----
  useEffect(() => {
    if (!activeConversation?._id) return;
    const interval = setInterval(async () => {
      try {
        const data = await getConversationMessages(activeConversation._id);
        setMessages(data.messages || []);
      } catch {}
    }, 10000);
    return () => clearInterval(interval);
  }, [activeConversation?._id]);

  // ---- Send message ----
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation) return;

    setIsSending(true);
    try {
      const data = await sendMessage(activeConversation._id, newMessage, undefined);
      setMessages((prev) => [...prev, data.data]);
      setNewMessage('');

      // Update sidebar preview
      setConversations((prev) =>
        prev.map((c) =>
          c._id === activeConversation._id
            ? { ...c, lastMessage: newMessage, lastMessageAt: new Date() }
            : c
        )
      );
    } catch (err) {
      console.error('Failed to send message', err);
      toast.error('Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  // ---- WhatsApp handoff ----
  const handleWhatsApp = (conv: any) => {
    const phone = getPartnerPhone(conv);
    if (!phone) {
      toast.error('This person has no phone number on file.');
      return;
    }
    const clean = String(phone).replace(/[^\d+]/g, '');
    const name = getPartnerName(conv);
    const text = encodeURIComponent(`Hello ${name}, this is a message from MamaCare+.`);
    window.open(`https://wa.me/${clean}?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  // ---- Logout ----
  const handleLogout = () => {
    localStorage.removeItem('mamacare_token');
    localStorage.removeItem('mamacare_user');
    navigate('/');
  };

  // ---- Unread count per conversation (approximate from `lastMessage` — helper) ----
  const conversationPreview = (conv: any) => conv.lastMessage || 'Start a conversation...';

  return (
    <div className="min-h-screen bg-[#E8F0EE] -m-4 md:-m-8">
      {/* Top bar */}
      <div className="bg-[#00765d] text-white px-4 md:px-8 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <MessageSquare size={20} />
          <span className="font-bold text-sm tracking-wide">COMMUNICATION MANAGEMENT</span>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-[180px_1fr_360px] gap-6">
        {/* Sidebar */}
        <aside className="bg-white rounded-2xl p-4 h-fit shadow-sm flex flex-col">
          <nav className="space-y-1 text-sm flex-1">
            <Link to="/patient/dashboard" className="block px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50">
              Dashboard
            </Link>
            <Link to="/patient/messages" className="block px-3 py-2 rounded-lg bg-[#E6F4F1] text-[#00765d] font-semibold">
              Communication
            </Link>
            <Link to="/patient/book" className="block px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50">
              Appointments
            </Link>
            <Link to="/patient/records" className="block px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50">
              Attendance and Follow-up
            </Link>
          </nav>
          <button
            onClick={handleLogout}
            className="text-sm font-semibold text-gray-600 hover:text-red-600 text-left px-3 py-2"
          >
            Logout
          </button>
        </aside>

        {/* Center — Messages & Enquiries table */}
        <main className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Messages and Enquiries</h1>
          <p className="text-sm text-gray-500 mb-6">
            View and manage messages and enquiries received from mothers through WhatsApp
          </p>

          {isLoadingList ? (
            <div className="bg-white rounded-2xl p-12 flex justify-center">
              <Loader2 className="animate-spin text-[#00765d]" size={32} />
            </div>
          ) : conversations.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center text-sm text-gray-500">
              No conversations yet. Once a doctor is assigned to your appointment, you can start messaging here.
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#00765d] text-white">
                  <tr>
                    <th className="px-4 md:px-6 py-4 font-semibold">Message Inbox</th>
                    <th className="px-4 md:px-6 py-4 font-semibold">Mother's enquiries</th>
                    <th className="px-4 md:px-6 py-4 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {conversations.map((conv) => {
                    const status = getConversationStatus(conv);
                    return (
                      <tr
                        key={conv._id}
                        onClick={() => handleSelectConversation(conv)}
                        className={`cursor-pointer transition-colors ${
                          activeConversation?._id === conv._id
                            ? 'bg-[#E6F4F1]'
                            : 'hover:bg-gray-50'
                        }`}
                      >
                        <td className="px-4 md:px-6 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#00765d]/10 text-[#00765d] flex items-center justify-center font-bold text-xs shrink-0">
                              {getPartnerName(conv).charAt(0).toUpperCase()}
                            </div>
                            <span className="font-medium text-gray-800 truncate max-w-[180px]">
                              {getPartnerName(conv)}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 md:px-6 py-3 text-gray-600 truncate max-w-[260px]">
                          {conversationPreview(conv)}
                        </td>
                        <td className={`px-4 md:px-6 py-3 text-right text-xs font-semibold ${status.color}`}>
                          {status.label}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </main>

        {/* Right — active chat panel (WhatsApp-style) */}
        <aside className="bg-white rounded-2xl shadow-sm flex flex-col h-fit lg:h-[600px] lg:sticky lg:top-24">
          {activeConversation ? (
            <>
              {/* Chat header */}
              <div className="p-4 border-b border-gray-100 flex items-center gap-3">
                <button
                  onClick={() => setActiveConversation(null)}
                  className="lg:hidden text-gray-600"
                >
                  <ArrowLeft size={20} />
                </button>
                <div className="w-10 h-10 rounded-full bg-[#00765d]/10 text-[#00765d] flex items-center justify-center font-bold">
                  {getPartnerName(activeConversation).charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-gray-900 text-sm truncate">
                    {getPartnerName(activeConversation)}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {getPartnerPhone(activeConversation) || 'No phone'}
                  </p>
                </div>
                {getPartnerPhone(activeConversation) && (
                  <button
                    onClick={() => handleWhatsApp(activeConversation)}
                    className="p-2 rounded-full hover:bg-green-50 text-[#25D366]"
                    title="Continue on WhatsApp"
                  >
                    <Phone size={18} />
                  </button>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F7F3EC]">
                {isLoadingMessages ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="animate-spin text-[#00765d]" size={24} />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-sm text-gray-500 py-8">
                    No messages yet. Say hello 👋
                  </div>
                ) : (
                  <>
                    {/* Date pill */}
                    {messages.length > 0 && (
                      <div className="flex justify-center">
                        <span className="bg-white text-xs font-medium text-gray-600 px-4 py-1 rounded-lg shadow-sm">
                          {new Date(messages[0].createdAt).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                    )}

                    {messages.map((msg, index) => {
                      const isMe =
                        msg.sender?._id === currentUser?.id ||
                        msg.sender === currentUser?.id;
                      return (
                        <div
                          key={msg._id || index}
                          className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm shadow-sm ${
                              isMe
                                ? 'bg-white text-gray-800 rounded-tr-sm'
                                : 'bg-white text-gray-800 rounded-tl-sm'
                            }`}
                          >
                            <p className="break-words whitespace-pre-wrap">{msg.body}</p>
                            <span className="block text-[10px] text-gray-400 mt-1 text-right">
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <form onSubmit={handleSendMessage} className="p-3 border-t border-gray-100 bg-white flex items-center gap-2">
                <div className="flex-1 relative">
                  <Smile className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Message"
                    className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-[#00765d]/30"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSending || !newMessage.trim()}
                  className="w-10 h-10 rounded-full bg-[#00765d] text-white flex items-center justify-center disabled:opacity-50 hover:bg-[#00654f]"
                >
                  {isSending ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center p-10 text-center h-full">
              <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                <MessageSquare size={24} className="text-gray-400" />
              </div>
              <p className="text-sm font-semibold text-gray-700">Your Messages</p>
              <p className="text-xs text-gray-500 mt-1">
                Select a conversation from the inbox to start messaging
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}