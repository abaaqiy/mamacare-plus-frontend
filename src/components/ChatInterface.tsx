import { useState, useEffect, useRef } from 'react';
import { Send, Loader2, ArrowLeft, Reply, X } from 'lucide-react';
import { getMyConversations, getConversationMessages, sendMessage } from '../api/messaging';
import { connectSocket, getSocket } from '../api/socket';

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

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const userString = localStorage.getItem('mamacare_user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const currentUserId = currentUser?.id ? String(currentUser.id) : null;
  const isPatient = currentUser?.role === 'MOTHER';

  // ---- Helpers ----

  const getChatPartnerName = (conv: any) => {
    if (isPatient) return `Dr. ${conv.healthcareWorker?.user?.fullName || 'Doctor'}`;
    return conv.mother?.fullName || 'Patient';
  };

  // Bulletproof extraction: ensures we ALWAYS grab the User._id, not the HealthcareWorker._id
  const getPartnerId = (conv: any): string | null => {
    if (!conv) return null;
    let raw: any;
    
    if (isPatient) {
      const w = conv.healthcareWorker;
      // Prefer nested user object if populated
      if (w?.user) {
        raw = w.user._id || w.user.id || w.user;
      } 
      // Fallback if backend populated the User directly into healthcareWorker
      else if (w && typeof w === 'object' && w.fullName) {
        raw = w._id || w.id;
      } 
      // Fallback to raw ID
      else {
        raw = w;
      }
    } else {
      const m = conv.mother;
      raw = m?._id || m?.id || m || null;
    }

    if (!raw) return null;
    if (typeof raw === 'object') return String(raw._id || raw.id || '');
    return String(raw);
  };

  const partnerId = activeConversation ? getPartnerId(activeConversation) : null;
  
  // Ensure we don't show ourselves as online
  const partnerIsOnline = !!partnerId && onlineUsers.has(partnerId) && partnerId !== currentUserId;
  const partnerIsTyping = !!partnerId && typingUsers.has(partnerId) && partnerId !== currentUserId;

  // Debug panel toggle (Ctrl+Shift+P)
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

  // ---- Fetch conversations ----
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
    } catch (error) {
      console.error('Failed to fetch messages', error);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // ---- Scroll to bottom ----
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ---- Socket wiring ----
  useEffect(() => {
    const socket = connectSocket();
    if (!socket) return;

    setSocketConnected(socket.connected);

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => {
      setSocketConnected(false);
      setOnlineUsers(new Set()); // Clear presence when disconnected
      setTypingUsers(new Set());
    };

    const handlePresenceList = (ids: string[]) => {
      setOnlineUsers(new Set(ids.map(String)));
    };
    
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

  // ---- Join room + polling fallback ----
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
        /* silent */
      }
    }, 10000);

    return () => {
      if (socket.connected) socket.emit('conversation:leave', { conversationId });
      socket.off('connect', joinRoom);
      clearInterval(interval);
    };
  }, [activeConversation?._id]);

  // ---- Typing handler ----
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

  // ---- Send ----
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

  const showSidebarClass = activeConversation ? 'hidden md:flex' : 'flex';
  const showChatClass = activeConversation ? 'flex' : 'hidden md:flex';

  return (
    <div className="h-[calc(100vh-8rem)] md:h-[calc(100vh-10rem)] flex bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden relative">
      {/* Sidebar */}
      <div className={`${showSidebarClass} w-full md:w-1/3 border-r border-gray-100 flex-col`}>
        <div className="p-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {isLoadingChats ? (
            <div className="p-8 flex justify-center">
              <Loader2 className="animate-spin text-mamacare-dark" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">No conversations yet.</div>
          ) : (
            conversations.map((chat) => {
              const pid = getPartnerId(chat);
              const online = !!pid && onlineUsers.has(pid) && pid !== currentUserId;
              return (
                <div
                  key={chat._id}
                  onClick={() => handleSelectConversation(chat)}
                  className={`p-4 border-b border-gray-50 cursor-pointer transition-colors ${
                    activeConversation?._id === chat._id
                      ? 'bg-mamacare-bg border-l-4 border-l-mamacare-dark'
                      : 'hover:bg-gray-50 border-l-4 border-l-transparent'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-gray-800 text-sm truncate">
                        {getChatPartnerName(chat)}
                      </span>
                      {online && (
                        <span
                          className="w-2 h-2 bg-green-500 rounded-full shrink-0"
                          title="Online"
                        />
                      )}
                    </div>
                    <span className="text-[10px] text-gray-400 whitespace-nowrap">
                      {chat.lastMessageAt
                        ? new Date(chat.lastMessageAt).toLocaleTimeString([], {
                            timeStyle: 'short',
                          })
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
      <div className={`${showChatClass} w-full md:w-2/3 flex-col bg-gray-50`}>
        {activeConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-3 md:p-4 border-b border-gray-200 bg-white flex items-center gap-3">
              <button
                onClick={() => setActiveConversation(null)}
                className="md:hidden p-1 -ml-1 text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft size={20} />
              </button>
              <div className="relative shrink-0">
                <div className="w-10 h-10 bg-mamacare-dark/10 text-mamacare-dark rounded-full flex items-center justify-center font-bold">
                  {getChatPartnerName(activeConversation).charAt(0)}
                </div>
                {partnerIsOnline && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-gray-800 truncate">
                  {getChatPartnerName(activeConversation)}
                </h3>
                <p className="text-xs text-gray-500">
                  {partnerIsTyping ? (
                    <span className="text-mamacare-dark font-medium">typing…</span>
                  ) : partnerIsOnline ? (
                    'Online'
                  ) : (
                    'Offline'
                  )}
                </p>
              </div>
            </div>

            {/* Messages List */}
            <div className="flex-1 p-3 md:p-6 overflow-y-auto space-y-3 md:space-y-4">
              {isLoadingMessages ? (
                <div className="flex justify-center h-full items-center">
                  <Loader2 className="animate-spin text-mamacare-dark" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex justify-center h-full items-center text-gray-400 text-sm text-center px-4">
                  Send a message to start chatting.
                </div>
              ) : (
                messages.map((msg, index) => {
                  const isMe =
                    msg.sender?._id === currentUser?.id ||
                    msg.sender === currentUser?.id;
                  return (
                    <div
                      key={msg._id || index}
                      className={`group flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`relative max-w-[85%] md:max-w-[80%] ${
                          isMe ? 'ml-auto' : ''
                        }`}
                      >
                        {/* Reply Quote */}
                        {msg.replyTo && (
                          <div
                            className={`text-xs px-3 py-1.5 mb-1 rounded-t-lg border-l-4 ${
                              isMe
                                ? 'bg-mamacare-dark/20 border-white/60 text-white/90'
                                : 'bg-gray-200 border-mamacare-dark text-gray-700'
                            }`}
                          >
                            <p className="font-semibold truncate">
                              {msg.replyTo.sender?.fullName || 'Message'}
                            </p>
                            <p className="truncate opacity-80">{msg.replyTo.body}</p>
                          </div>
                        )}
                        {/* Bubble */}
                        <div
                          className={`p-2.5 md:p-3 rounded-2xl shadow-sm border ${
                            isMe
                              ? 'bg-mamacare-dark text-white rounded-tr-none border-mamacare-dark'
                              : 'bg-white text-gray-700 rounded-tl-none border-gray-100'
                          }`}
                        >
                          <p className="text-sm break-words">{msg.body}</p>
                          <span
                            className={`text-[10px] mt-1 block ${
                              isMe ? 'text-gray-300 text-right' : 'text-gray-400'
                            }`}
                          >
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              timeStyle: 'short',
                            })}
                          </span>
                        </div>
                        {/* Reply Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setReplyTo(msg);
                            inputRef.current?.focus();
                          }}
                          className={`absolute top-1 ${
                            isMe ? '-left-8' : '-right-8'
                          } opacity-0 group-hover:opacity-100 transition-opacity p-1 text-gray-400 hover:text-mamacare-dark`}
                          title="Reply"
                        >
                          <Reply size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Typing Bubble */}
              {partnerIsTyping && (
                <div className="flex gap-1 items-center bg-white rounded-2xl rounded-tl-none px-3 py-2 shadow-sm border border-gray-100 w-fit">
                  <span
                    className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: '0ms' }}
                  />
                  <span
                    className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: '150ms' }}
                  />
                  <span
                    className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: '300ms' }}
                  />
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <div className="p-3 md:p-4 bg-white border-t border-gray-200">
              {replyTo && (
                <div className="flex items-center justify-between gap-2 mb-2 px-3 py-2 bg-gray-100 border-l-4 border-mamacare-dark rounded">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-mamacare-dark truncate">
                      Replying to {replyTo.sender?.fullName || 'message'}
                    </p>
                    <p className="text-xs text-gray-600 truncate">{replyTo.body}</p>
                  </div>
                  <button
                    onClick={() => setReplyTo(null)}
                    className="text-gray-400 hover:text-red-500 shrink-0"
                    type="button"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={newMessage}
                  onChange={handleInputChange}
                  placeholder="Type your message here..."
                  className="flex-1 px-3 md:px-4 py-2.5 md:py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
                />
                <button
                  type="submit"
                  disabled={isSending || !newMessage.trim()}
                  className="bg-mamacare-dark hover:bg-mamacare-dark/90 disabled:opacity-50 text-white px-4 md:px-5 py-2.5 md:py-3 rounded-xl transition-colors flex items-center justify-center"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400 bg-gray-50 px-4 text-center">
            Select a conversation to start messaging
          </div>
        )}
      </div>

      {/* ---- DEBUG PANEL (Ctrl+Shift+P) ---- */}
      {debugVisible && (
        <div className="fixed bottom-4 right-4 z-[100] bg-black/90 text-white text-xs font-mono p-3 rounded-lg shadow-xl max-w-sm">
          <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/20">
            <span className="font-bold">Chat diagnostics</span>
            <button
              onClick={() => setDebugVisible(false)}
              className="text-gray-400 hover:text-white"
            >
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
            <div>
              <span className="text-gray-400">my user id:</span> {currentUserId || 'null'}
            </div>
            <div>
              <span className="text-gray-400">partner id:</span> {partnerId || 'null'}
            </div>
            <div>
              <span className="text-gray-400">onlineUsers ({onlineUsers.size}):</span>{' '}
              {[...onlineUsers].join(', ') || '—'}
            </div>
            <div>
              <span className="text-gray-400">typingUsers ({typingUsers.size}):</span>{' '}
              {[...typingUsers].join(', ') || '—'}
            </div>
            <div>
              <span className="text-gray-400">partnerIsOnline:</span>{' '}
              <span className={partnerIsOnline ? 'text-green-400' : 'text-red-400'}>
                {String(partnerIsOnline)}
              </span>
            </div>
            <div>
              <span className="text-gray-400">partnerIsTyping:</span>{' '}
              <span className={partnerIsTyping ? 'text-green-400' : 'text-red-400'}>
                {String(partnerIsTyping)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}