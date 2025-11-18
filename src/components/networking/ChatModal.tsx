import { useEffect, useRef, useState } from 'react';
import { X, Send, CheckCheck, Check, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import type { Database } from '../../lib/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];
type MessageRow = Database['public']['Tables']['messages']['Row'];

export function ChatModal({ recipient, onClose }: { recipient: Profile; onClose: () => void }) {
  const { profile: currentProfile } = useAuth();
  const { t } = useLanguage();
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  const me = currentProfile?.id || '';
  const other = recipient.id;

  useEffect(() => {
    loadMessages();
    const channel = supabase
      .channel(`messages-chat-${me}-${other}`)
      // Narrow to messages sent by me to other
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `sender_id=eq.${me}` },
        (payload) => {
          const msg = payload.new as MessageRow;
          if (msg.recipient_id === other) {
            setMessages((prev) => [...prev, msg]);
            scrollToBottom();
          }
        }
      )
      // Narrow to messages sent by other to me
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `sender_id=eq.${other}` },
        (payload) => {
          const msg = payload.new as MessageRow;
          if (msg.recipient_id === me) {
            setMessages((prev) => [...prev, msg]);
            scrollToBottom();
            // Mark incoming message as read immediately when chat is open
            markIncomingAsRead();
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages' },
        (payload) => {
          const msg = payload.new as MessageRow;
          setMessages((prev) => prev.map((m) => (m.id === msg.id ? msg : m)));
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'messages' },
        (payload) => {
          const deletedId = payload.old.id;
          setMessages((prev) => prev.filter((m) => m.id !== deletedId));
        }
      )
      .subscribe();

    // Mark unread incoming messages as read when opening the modal
    markIncomingAsRead();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, other]);

  useEffect(() => {
    scrollToBottom();
  }, [messages.length]);

  const scrollToBottom = () => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  };

  const loadMessages = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(
          `and(sender_id.eq.${me},recipient_id.eq.${other}),and(sender_id.eq.${other},recipient_id.eq.${me})`
        )
        .order('created_at', { ascending: true });
      if (error) throw error;
      setMessages(data || []);
    } catch (err) {
      console.error('Error loading messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const markIncomingAsRead = async () => {
    try {
      await (supabase.from('messages') as any)
        .update({ read: true })
        .eq('recipient_id', me)
        .eq('sender_id', other)
        .eq('read', false);
    } catch (err) {
      console.error('Error marking messages as read:', err);
    }
  };

  const sendMessage = async () => {
    const trimmed = text.trim();
    if (!trimmed || !me || !other) return;
    try {
      setSending(true);
      // Optimistically append locally
      const optimistic: MessageRow = {
        id: `optimistic-${Date.now()}`,
        sender_id: me,
        recipient_id: other,
        content: trimmed,
        read: false,
        created_at: new Date().toISOString(),
      } as MessageRow;
      setMessages((prev) => [...prev, optimistic]);
      scrollToBottom();

      const { data, error } = await supabase
        .from('messages')
        .insert([
          {
            sender_id: me,
            recipient_id: other,
            content: trimmed,
            read: false,
          },
        ] as any)
        .select();
      if (error) throw error;
      // Replace optimistic with actual row
      if (data && data[0]) {
        setMessages((prev) => prev.map((m) => (m.id === optimistic.id ? (data[0] as MessageRow) : m)));
      }
      setText('');
      // Outgoing messages are shown by realtime; as a fallback, reload
      // await loadMessages();
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  };

  const deleteMessage = async (messageId: string) => {
    if (!confirm('Are you sure you want to delete this message?')) return;
    try {
      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId)
        .eq('sender_id', me);
      
      if (error) throw error;
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    } catch (err) {
      console.error('Error deleting message:', err);
      alert('Failed to delete message. You can only delete your own messages.');
    }
  };

  const formatTime = (iso?: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
      <div className="bg-white w-full max-w-xl rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="text-lg font-semibold">{recipient.full_name}</h3>
            <p className="text-sm text-gray-500">{t('networking.chat.subtitle')}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div ref={listRef} className="p-4 h-96 overflow-y-auto space-y-3 bg-gray-50">
          {loading && (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
            </div>
          )}
          {!loading && messages.length === 0 && (
            <p className="text-center text-gray-500">{t('networking.chat.noMessages')}</p>
          )}
          {!loading &&
            messages.map((m) => {
              const mine = m.sender_id === me;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'} group`}>
                  <div className={`relative max-w-[80%] rounded-2xl px-4 py-2 text-sm shadow-sm ${
                      mine ? 'bg-green-600 text-white' : 'bg-white text-gray-900'
                    }`}>
                    <div>{m.content}</div>
                    <div className={`mt-1 text-xs flex items-center justify-between ${mine ? 'text-green-100' : 'text-gray-400'}`}>
                      <div className="flex items-center">
                        <span className="mr-2">{formatTime(m.created_at)}</span>
                        {mine ? (
                          <span className="flex items-center">
                            {m.read ? (
                              <>
                                <CheckCheck className="w-3 h-3 mr-1" /> {t('networking.chat.read')}
                              </>
                            ) : (
                              <>
                                <Check className="w-3 h-3 mr-1" /> {t('networking.chat.sent')}
                              </>
                            )}
                          </span>
                        ) : null}
                      </div>
                      {mine && (
                        <button
                          onClick={() => deleteMessage(m.id)}
                          className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-300"
                          title="Delete message"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
        </div>

        <div className="p-4 border-t bg-white">
          <div className="flex items-center space-x-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('networking.chat.input.placeholder')}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />
            <button
              onClick={sendMessage}
              disabled={sending || text.trim() === ''}
              className="inline-flex items-center space-x-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-semibold"
            >
              <Send className="w-4 h-4" />
              <span>{sending ? t('networking.chat.sending') : t('networking.chat.send')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}