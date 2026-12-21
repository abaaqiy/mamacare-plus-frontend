import { useState, useEffect, useRef } from 'react';
import { Send, Loader2, ArrowLeft, Reply, X, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { getMyConversations, getConversationMessages, sendMessage } from '../api/messaging';
import { connectSocket, getSocket } from '../api/socket';
import { openWhatsApp } from '../utils/whatsapp';
import axiosClient from '../api/axiosClient';

export default function ChatInterface() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConversation, setActiveConversation] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [replyTo, setReplyTo] = useState<any | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [socketConnected, setSocketConnected] = useState(false);
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [debugVisible, setDebugVisible] = useState(false);

  // Fallback map of patient names (fetched by doctor)
  const [patientNamesById, setPatientNamesById] = useState<Record<string, string>>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const userString = localStorage.getItem('mamacare_user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const currentUserId = currentUser?.id ? String(currentUser.id) : null;
  const isPatient = currentUser?.role === 'MOTHER';

  // Doctor: fetch his own mothers (scoped by appointments) to get names even if conversations aren't populated
  useEffect(() => {
    if (isPatient) return;
    axiosClient
      .get('/healthcare-workers/my-mothers')
      .then((res: any) => {
        const list = res.data?.mothers || res.data?.data || [];
        const map: Record<string, string> = {};
        (Array.isArray(list) ? list : []).forEach((m: any) => {
          if (m?._id && m?.fullName) map[String(m._id)] = m.fullName;
        });
        setPatientNamesById(map);
      })
      .catch(() => {
        // ignore; individual conversations may still carry names
      });
  }, [isPatient]);

  // Resolve partner name across all possible shapes
  const getChatPartnerName = (conv: any): string => {
    if (!conv) return 'User';

    if (isPatient) {
      const docName =
        conv.healthcareWorker?.user?.fullName ||
        conv.healthcareWorker?.fullName ||
        'Doctor';
      const clean = String(docName).replace(/^dr\.?\s+/i, '');
      return `Dr. ${clean}`;
    }

    // Doctor viewing patient
    const rawMother = conv.mother || conv.patient || null;
    const motherObj = typeof rawMother === 'object' && rawMother !== null ? rawMother : null;
    const motherId = motherObj?._id || motherObj?.id || (typeof rawMother === 'string' ? rawMother : null);

    const nameFromConversation =
      motherObj?.fullName ||
      conv.patientName ||
      conv.motherName ||
      conv.participantName ||
      '';

    if (nameFromConversation) return String(nameFromConversation);
    if (motherId && patientNamesById[String(motherId)]) {
      return patientNamesById[String(motherId)];
    }
    return 'Patient';
  };

  const getChatPartnerPhone = (conv: any): string | null => {
    if (!conv) return null;
    if (isPatient) {
      return conv.healthcareWorker?.user?.phone || conv.healthcareWorker?.phone || null;
    }
    const m = conv.mother || conv.patient;
    return (typeof m === 'object' && m?.phone) || conv.patientPhone || null;
  };

  const getPartnerId = (conv: any): string | null => {
    if (!conv) return null;
    let raw: any;
    if (isPatient) {
      const w = conv.healthcareWorker;
      raw = w?.user?._id || w?.user?.id || w?.user || (w && typeof w === 'object' && w.fullName ? w._id : w);
    } else {
      raw = conv.mother?._id || conv.mother?.id || conv.mother || conv.patient?._id || conv.patient || null;
    }
    if (!raw) return null;
    if (typeof raw === 'object') return String(raw._id || raw.id || '');
    return String(raw);
  };

  const partnerId = activeConversation ? getPartnerId(activeConversation) : null;
  const partnerIsOnline = !!partnerId && onlineUsers.has(partnerId) && partnerId !== currentUserId;
  const partnerIsTyping = !!partnerId && typingUsers.has(partnerId) && partnerId !== currentUserId;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setDebugVisible((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    fetchConversations();
  }, []);

  const fetchConversations = async () => {
    setIsLoadingChats(true);
    try {
      const data = await getMyConversations();
      const convs = data.conversations || [];
      setConversations(convs);
      if (convs.length > 0 && window.innerWidth >= 768) {
        handleSelectConversation(convs[0]);
      }
    } catch (error) {
      console.error('Failed to fetch conversations', error);
    } finally {
      setIsLoadingChats(false);
    }
  };

  const handleSelectConversation = async (conversation: any) => {
    setActiveConversation(conversation);
    setMessages([]);
    setReplyTo(null);
    setIsLoadingMessages(true);
    try {
      const data = await getConversationMessages(conversation._id);
      setMessages(data.messages || []);
      // If backend returned a populated conversation with mother, refresh the active conv
      if (data.conversation) {
        setActiveConversation((prev: any) => ({ ...prev, ...data.conversation }));
      }
    } catch (error) {
      console.error('Failed to fetch messages', error);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const socket = connectSocket();
    if (!socket) return;
    setSocketConnected(socket.connected);
    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => {
      setSocketConnected(false);
      setOnlineUsers(new Set());
      setTypingUsers(new Set());
    };
    const handlePresenceList = (ids: string[]) => setOnlineUsers(new Set(ids.map(String)));
    const handlePresenceUpdate = ({ userId, isOnline }: { userId: string; isOnline: boolean }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        if (isOnline) next.add(String(userId));
        else next.delete(String(userId));
        return next;
      });
    };
    const handleTypingUpdate = ({
      conversationId,
      userId,
      isTyping,
    }: {
      conversationId: string;
      userId: string;
      isTyping: boolean;
    }) => {
      if (String(conversationId) !== String(activeConversation?._id ?? '')) return;
      setTypingUsers((prev) => {
        const next = new Set(prev);
        if (isTyping) next.add(String(userId));
        else next.delete(String(userId));
        return next;
      });
    };
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('presence:list', handlePresenceList);
    socket.on('presence:update', handlePresenceUpdate);
    socket.on('typing:update', handleTypingUpdate);
    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('presence:list', handlePresenceList);
      socket.off('presence:update', handlePresenceUpdate);
      socket.off('typing:update', handleTypingUpdate);
    };
  }, [activeConversation?._id]);

  useEffect(() => {
    const socket = connectSocket();
    if (!activeConversation?._id || !socket) return;
    const conversationId = String(activeConversation._id);
    const joinRoom = () => socket.emit('conversation:join', { conversationId });
    if (socket.connected) joinRoom();
    else socket.once('connect', joinRoom);
    const interval = setInterval(async () => {
      try {
        const data = await getConversationMessages(conversationId);
        setMessages(data.messages || []);
      } catch {
        // ignore
      }
    }, 10000);
    return () => {
      if (socket.connected) socket.emit('conversation:leave', { conversationId });
      socket.off('connect', joinRoom);
      clearInterval(interval);
    };
  }, [activeConversation?._id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    const socket = getSocket();
    if (!socket || !socket.connected || !activeConversation?._id) return;
    const conversationId = String(activeConversation._id);
    if (e.target.value.trim() && !isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit('typing:start', { conversationId });
    }
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.emit('typing:stop', { conversationId });
    }, 2000);
    if (!e.target.value.trim() && isTypingRef.current) {
      isTypingRef.current = false;
      socket.emit('typing:stop', { conversationId });
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation) return;
    const socket = getSocket();
    if (socket && socket.connected) {
      socket.emit('typing:stop', { conversationId: String(activeConversation._id) });
    }
    isTypingRef.current = false;
    setIsSending(true);
    try {
      const data = await sendMessage(activeConversation._id, newMessage, replyTo?._id);
      setMessages((prev) => [...prev, data.data]);
      setNewMessage('');
      setReplyTo(null);
      setConversations((prev) =>
        prev.map((c) =>
          c._id === activeConversation._id
            ? { ...c, lastMessage: newMessage, lastMessageAt: new Date() }
            : c
        )
      );
    } catch (error) {
      console.error('Failed to send message', error);
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const partnerPhone = activeConversation ? getChatPartnerPhone(activeConversation) : null;
  const partnerName = activeConversation ? getChatPartnerName(activeConversation) : '';

  const handleWhatsApp = () => {
    if (!partnerPhone) {
      toast.error(
        isPatient
          ? 'This doctor has no phone number on file.'
          : 'This patient has no phone number on file.'
      );
      return;
    }

    const message = isPatient
      ? `Hello Dr. ${partnerName.replace(/^Dr\.\s*/i, '')}, I'm reaching out from MamaCare+ regarding my maternal care.`
      : `Hello ${partnerName}, this is your care team from MamaCare+. I'm following up regarding your maternal care.`;

    const opened = openWhatsApp(partnerPhone, message);
    if (!opened) toast.error('Invalid phone number for WhatsApp.');
  };

  const showWhatsApp = Boolean(partnerPhone);
  const showSidebarClass = activeConversation ? 'hidden md:flex' : 'flex';
  const showChatClass = activeConversation ? 'flex' : 'hidden md:flex';

  return (
    <div className="max-w-[1100px] mx-auto">
      <div className="h-[calc(100vh-10rem)] md:h-[calc(100vh-11rem)] flex bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden relative">
        {/* Sidebar */}
        <div className={`${showSidebarClass} w-full md:w-1/3 border-r border-gray-100 flex-col bg-white`}>
          <div className="p-4 border-b border-gray-100">
            <h2 className="text-lg font-bold text-gray-900">Messages</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {isPatient ? 'Chat with your care team.' : 'Chat with your patients.'}
            </p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {isLoadingChats ? (
              <div className="p-8 flex justify-center">
                <Loader2 className="animate-spin text-[#00765d]" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center text-gray-500 text-sm">No conversations yet.</div>
            ) : (
              conversations.map((chat) => {
                const pid = getPartnerId(chat);
                const online = !!pid && onlineUsers.has(pid) && pid !== currentUserId;
                const isActive = activeConversation?._id === chat._id;
                const name = getChatPartnerName(chat);
                return (
                  <div
                    key={chat._id}
                    onClick={() => handleSelectConversation(chat)}
                    className={`p-4 border-b border-gray-50 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#E6F4F1] border-l-4 border-l-[#00765d]'
                        : 'hover:bg-gray-50 border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-gray-800 text-sm truncate">{name}</span>
                        {online && <span className="w-2 h-2 bg-green-500 rounded-full shrink-0" />}
                      </div>
                      <span className="text-[10px] text-gray-400 whitespace-nowrap">
                        {chat.lastMessageAt
                          ? new Date(chat.lastMessageAt).toLocaleTimeString([], { timeStyle: 'short' })
                          : ''}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 truncate">
                      {chat.lastMessage || 'Start a conversation...'}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Chat area */}
        <div className={`${showChatClass} w-full md:w-2/3 flex-col bg-[#f4f7f6] relative`}>
          {activeConversation ? (
            <>
              <div className="relative z-10 p-3 md:p-4 border-b border-gray-100 bg-white flex items-center gap-3 shadow-sm">
                <button
                  onClick={() => setActiveConversation(null)}
                  className="md:hidden p-1 -ml-1 text-gray-600 hover:text-gray-900"
                >
                  <ArrowLeft size={20} />
                </button>
                <div className="relative shrink-0">
                  <div className="w-10 h-10 bg-[#E6F4F1] text-[#00765d] rounded-full flex items-center justify-center font-bold">
                    {getChatPartnerName(activeConversation).charAt(0).toUpperCase()}
                  </div>
                  {partnerIsOnline && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white shadow-sm" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-gray-900 truncate">
                    {getChatPartnerName(activeConversation)}
                  </h3>
                  <p className="text-xs text-gray-500 h-4">
                    {partnerIsTyping ? (
                      <span className="text-[#00765d] font-medium">typing…</span>
                    ) : partnerIsOnline ? (
                      'Online'
                    ) : (
                      partnerPhone || 'Offline'
                    )}
                  </p>
                </div>
                {showWhatsApp && (
                  <button
                    onClick={handleWhatsApp}
                    className="bg-[#25D366] hover:bg-[#1ebe5a] text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
                    title={
                      isPatient
                        ? 'Open WhatsApp chat with your doctor'
                        : 'Open WhatsApp chat with this patient'
                    }
                  >
                    <MessageCircle size={14} />
                    <span className="hidden sm:inline">WhatsApp</span>
                  </button>
                )}
              </div>

              <div className="relative z-10 flex-1 p-3 md:p-6 overflow-y-auto space-y-2 md:space-y-3">
                {isLoadingMessages ? (
                  <div className="flex justify-center h-full items-center">
                    <Loader2 className="animate-spin text-[#00765d]" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex justify-center h-full items-center text-gray-500 text-sm text-center px-4">
                    Send a message to start chatting.
                  </div>
                ) : (
                  messages.map((msg, index) => {
                    const isMe = msg.sender?._id === currentUser?.id || msg.sender === currentUser?.id;
                    const senderName = isMe
                      ? currentUser?.fullName || 'You'
                      : msg.sender?.fullName || getChatPartnerName(activeConversation);
                    return (
                      <div
                        key={msg._id || index}
                        className={`group flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div className={`relative max-w-[85%] md:max-w-[75%] ${isMe ? 'ml-auto' : ''}`}>
                          {msg.replyTo && (
                            <div
                              className={`relative mb-1 mx-1 text-xs rounded-lg overflow-hidden border-l-4 shadow-sm ${
                                isMe
                                  ? 'bg-[#004d3d] border-[#66a896] text-white/90'
                                  : 'bg-white border-[#00765d] text-gray-700'
                              }`}
                            >
                              <div className="px-3 py-1.5 opacity-90">
                                <p
                                  className={`font-semibold text-[11px] mb-0.5 ${
                                    isMe ? 'text-[#a3e2cf]' : 'text-[#00765d]'
                                  }`}
                                >
                                  {msg.replyTo.sender?.fullName || 'Message'}
                                </p>
                                <p className="line-clamp-2 leading-tight">{msg.replyTo.body}</p>
                              </div>
                            </div>
                          )}
                          <div
                            className={`p-2 px-3 shadow-sm relative ${
                              isMe
                                ? 'bg-[#00765d] text-white rounded-2xl rounded-tr-sm'
                                : 'bg-white text-gray-800 rounded-2xl rounded-tl-sm'
                            }`}
                          >
                            <p className="text-[15px] leading-snug break-words pb-3">{msg.body}</p>
                            <span
                              className={`absolute bottom-1 right-2 text-[10px] ${
                                isMe ? 'text-[#a3e2cf]' : 'text-gray-400'
                              }`}
                            >
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setReplyTo(msg);
                              inputRef.current?.focus();
                            }}
                            className={`absolute top-1/2 -translate-y-1/2 ${
                              isMe ? '-left-10' : '-right-10'
                            } opacity-0 group-hover:opacity-100 transition-opacity p-1.5 text-gray-500 hover:text-[#00765d] bg-white/80 rounded-full shadow-sm`}
                            title="Reply"
                          >
                            <Reply size={14} />
                          </button>
                        </div>
                        {!isMe && !isPatient && (
                          <span className="text-[11px] text-gray-400 mt-1 ml-1">{senderName}</span>
                        )}
                      </div>
                    );
                  })
                )}
                {partnerIsTyping && (
                  <div className="flex gap-1 items-center bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-gray-100 w-fit">
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                )}
                <div ref={messagesEndRef} className="h-2" />
              </div>

              <div className="relative z-10 p-3 md:p-4 bg-white border-t border-gray-100">
                {replyTo && (
                  <div className="flex items-center justify-between gap-2 mb-2 px-3 py-2 bg-[#E6F4F1] border-l-4 border-[#00765d] rounded-lg">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#00765d] truncate">
                        Replying to {replyTo.sender?.fullName || 'message'}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{replyTo.body}</p>
                    </div>
                    <button
                      onClick={() => setReplyTo(null)}
                      className="text-gray-400 hover:text-red-500 shrink-0 bg-white p-1 rounded-full"
                      type="button"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
                <form onSubmit={handleSendMessage} className="flex gap-2 items-end">
                  <input
                    ref={inputRef}
                    type="text"
                    value={newMessage}
                    onChange={handleInputChange}
                    placeholder="Type your message here..."
                    className="flex-1 px-4 py-2.5 bg-[#f4f7f6] border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d]"
                  />
                  <button
                    type="submit"
                    disabled={isSending || !newMessage.trim()}
                    className="bg-[#00765d] hover:bg-[#00654f] disabled:opacity-50 text-white p-3 rounded-full shadow-sm transition-colors flex items-center justify-center shrink-0"
                  >
                    <Send size={18} className="-ml-0.5" />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 z-10 px-4 text-center">
              <div className="w-16 h-16 bg-[#E6F4F1] rounded-full flex items-center justify-center mb-4">
                <Send size={24} className="text-[#00765d] ml-1" />
              </div>
              <h3 className="text-lg font-semibold text-gray-700">Your messages</h3>
              <p className="text-sm mt-1">Select a conversation to start messaging</p>
            </div>
          )}
        </div>

        {debugVisible && (
          <div className="fixed bottom-4 right-4 z-[100] bg-black/90 text-white text-xs font-mono p-3 rounded-lg shadow-xl max-w-sm">
            <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/20">
              <span className="font-bold">Chat diagnostics</span>
              <button onClick={() => setDebugVisible(false)} className="text-gray-400 hover:text-white">
                <X size={14} />
              </button>
            </div>
            <div className="space-y-1">
              <div>
                <span className="text-gray-400">socket.connected:</span>{' '}
                <span className={socketConnected ? 'text-green-400' : 'text-red-400'}>
                  {String(socketConnected)}
                </span>
              </div>
              <div><span className="text-gray-400">my user id:</span> {currentUserId || 'null'}</div>
              <div><span className="text-gray-400">partner id:</span> {partnerId || 'null'}</div>
              <div><span className="text-gray-400">partner name:</span> {partnerName || 'null'}</div>
              <div><span className="text-gray-400">partner phone:</span> {partnerPhone || 'null'}</div>
              <div>
                <span className="text-gray-400">patientNamesById keys:</span>{' '}
                {Object.keys(patientNamesById).length}
              </div>
              <div>
                <span className="text-gray-400">onlineUsers ({onlineUsers.size}):</span>{' '}
                {[...onlineUsers].join(', ') || '—'}
              </div>
              <div>
                <span className="text-gray-400">typingUsers ({typingUsers.size}):</span>{' '}
                {[...typingUsers].join(', ') || '—'}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}