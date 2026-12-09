import { useState, useEffect, useRef } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { getMyConversations, getConversationMessages, sendMessage } from '../api/messaging';

export default function ChatInterface() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConversation, setActiveConversation] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const userString = localStorage.getItem('mamacare_user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const isPatient = currentUser?.role === 'MOTHER';

  useEffect(() => {
    fetchConversations();
  }, []);

  // Scroll to bottom whenever the active thread's messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Poll the active conversation every 5s so new messages appear without manual refresh
  useEffect(() => {
    if (!activeConversation?._id) return;
    const interval = setInterval(async () => {
      try {
        const data = await getConversationMessages(activeConversation._id);
        setMessages(data.messages || []);
      } catch {
        /* silent — poll failures shouldn't spam the UI */
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [activeConversation?._id]);

  const fetchConversations = async () => {
    setIsLoadingChats(true);
    try {
      const data = await getMyConversations();
      const convs = data.conversations || [];
      setConversations(convs);
      if (convs.length > 0) {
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
    setMessages([]); // clear stale thread immediately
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

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation) return;

    setIsSending(true);
    try {
      const data = await sendMessage(activeConversation._id, newMessage);
      setMessages((prev) => [...prev, data.data]);
      setNewMessage('');

      // Update the sidebar preview optimistically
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
    }
  };

  // Name of the other party in the chat
  const getChatPartnerName = (conv: any) => {
    if (isPatient) {
      return `Dr. ${conv.healthcareWorker?.user?.fullName || 'Doctor'}`;
    }
    return conv.mother?.fullName || 'Patient';
  };

  return (
    <div className="h-[calc(100vh-10rem)] flex bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Sidebar (Conversations List) */}
      <div className="w-1/3 border-r border-gray-100 flex flex-col">
        <div className="p-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {isLoadingChats ? (
            <div className="p-8 flex justify-center">
              <Loader2 className="animate-spin text-mamacare-dark" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">
              No conversations yet.
            </div>
          ) : (
            conversations.map((chat) => (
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
                  <span className="font-semibold text-gray-800 text-sm">
                    {getChatPartnerName(chat)}
                  </span>
                  <span className="text-[10px] text-gray-400">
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
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      {activeConversation ? (
        <div className="w-2/3 flex flex-col bg-gray-50">
          {/* Chat Header */}
          <div className="p-4 border-b border-gray-200 bg-white flex items-center gap-3">
            <div className="w-10 h-10 bg-mamacare-dark/10 text-mamacare-dark rounded-full flex items-center justify-center font-bold">
              {getChatPartnerName(activeConversation).charAt(0)}
            </div>
            <h3 className="font-semibold text-gray-800">
              {getChatPartnerName(activeConversation)}
            </h3>
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-6 overflow-y-auto space-y-4">
            {isLoadingMessages ? (
              <div className="flex justify-center h-full items-center">
                <Loader2 className="animate-spin text-mamacare-dark" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex justify-center h-full items-center text-gray-400 text-sm">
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
                    className={`flex gap-3 max-w-[80%] ${
                      isMe ? 'ml-auto justify-end' : ''
                    }`}
                  >
                    <div
                      className={`p-3 rounded-2xl shadow-sm border ${
                        isMe
                          ? 'bg-mamacare-dark text-white rounded-tr-none border-mamacare-dark'
                          : 'bg-white text-gray-700 rounded-tl-none border-gray-100'
                      }`}
                    >
                      <p className="text-sm">{msg.body}</p>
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
                placeholder="Type your message here..."
                className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
              />
              <button
                type="submit"
                disabled={isSending || !newMessage.trim()}
                className="bg-mamacare-dark hover:bg-mamacare-dark/90 disabled:opacity-50 text-white px-5 py-3 rounded-xl transition-colors flex items-center justify-center"
              >
                <Send size={18} />
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="w-2/3 flex items-center justify-center text-gray-400 bg-gray-50">
          Select a conversation to start messaging
        </div>
      )}
    </div>
  );
}