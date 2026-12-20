import { useEffect, useState } from 'react';
import { Phone, Send, MessageSquare, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '../api/axiosClient';
import { openWhatsApp } from '../utils/whatsapp';

type Conversation = {
  _id: string;
  patient?: {
    _id?: string;
    fullName?: string;
    phone?: string;
  };
  doctor?: {
    _id?: string;
    fullName?: string;
    phone?: string;
  };
  lastMessage?: string;
  updatedAt?: string;
};

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    axiosClient
      .get('/messaging/conversations')
      .then((res) => {
        const list = res.data?.conversations || res.data?.data || [];
        setConversations(Array.isArray(list) ? list : []);
        if (Array.isArray(list) && list.length > 0) {
          setActiveId(list[0]._id);
        }
      })
      .catch(() => setConversations([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!activeId) return;
    axiosClient
      .get(`/messaging/conversations/${activeId}/messages`)
      .then((res) => {
        const list = res.data?.messages || res.data?.data || [];
        setMessages(Array.isArray(list) ? list : []);
      })
      .catch(() => setMessages([]));
  }, [activeId]);

  const activeConversation = conversations.find((c) => c._id === activeId);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !activeId) return;
    setSending(true);
    try {
      const res = await axiosClient.post(`/messaging/conversations/${activeId}/messages`, {
        content: text.trim(),
      });
      const newMsg = res.data?.message || res.data?.data;
      if (newMsg) setMessages((prev) => [...prev, newMsg]);
      setText('');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const handleWhatsAppPatient = () => {
    const patientPhone = activeConversation?.patient?.phone;
    const patientName = activeConversation?.patient?.fullName || 'Patient';
    const ok = openWhatsApp(
      patientPhone,
      `Hello ${patientName}, this is your care team from MamaCare+. I'm following up regarding your maternal care.`
    );
    if (!ok) {
      toast.error('Patient phone number is not available.');
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-6">
      <div className="bg-white rounded-2xl border border-[#E6F4F1] overflow-hidden grid grid-cols-1 md:grid-cols-[300px_1fr] min-h-[600px]">
        {/* Conversations list */}
        <div className="border-r border-[#E6F4F1] flex flex-col">
          <div className="p-4 border-b border-[#E6F4F1]">
            <h2 className="text-base font-bold text-[#004D40] flex items-center gap-2">
              <MessageSquare size={18} className="text-[#00765d]" /> Messages
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
            {loading ? (
              <div className="p-4 text-sm text-gray-400 flex items-center gap-2">
                <Loader2 className="animate-spin" size={16} /> Loading...
              </div>
            ) : conversations.length === 0 ? (
              <p className="p-4 text-sm text-gray-500">No conversations yet.</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => setActiveId(c._id)}
                  className={`w-full text-left p-4 transition-all ${
                    activeId === c._id ? 'bg-[#E6F4F1]' : 'hover:bg-gray-50'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#004D40]">
                    {c.patient?.fullName || 'Patient'}
                  </p>
                  <p className="text-xs text-gray-500 truncate mt-0.5">
                    {c.lastMessage || 'No messages yet'}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat panel */}
        <div className="flex flex-col">
          {activeConversation ? (
            <>
              {/* Header with WhatsApp button */}
              <div className="p-4 border-b border-[#E6F4F1] flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#004D40]">
                    {activeConversation.patient?.fullName || 'Patient'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {activeConversation.patient?.phone || 'No phone on file'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleWhatsAppPatient}
                  disabled={!activeConversation.patient?.phone}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-semibold transition-all disabled:opacity-50"
                >
                  <Phone size={14} />
                  WhatsApp
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-[#F7FAF9]">
                {messages.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center mt-10">
                    No messages in this conversation yet.
                  </p>
                ) : (
                  messages.map((m: any, i: number) => (
                    <div
                      key={m._id || i}
                      className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                        m.senderRole === 'HEALTH_WORKER' ||
                        m.sender === 'doctor'
                          ? 'ml-auto bg-[#00765d] text-white'
                          : 'bg-white border border-[#E6F4F1] text-gray-800'
                      }`}
                    >
                      {m.content || m.text || m.message}
                    </div>
                  ))
                )}
              </div>

              {/* Input */}
              <form
                onSubmit={handleSend}
                className="p-4 border-t border-[#E6F4F1] flex items-center gap-2 bg-white"
              >
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00765d]/25 focus:border-[#00765d]"
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  className="bg-[#00765d] hover:bg-[#00614d] text-white px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 disabled:opacity-60"
                >
                  {sending ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                  Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
              Select a conversation to start messaging.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}