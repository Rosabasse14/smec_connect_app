import { useEffect, useState } from 'react';
import { MessageCircle, ChevronRight, Search, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import type { Database } from '../../lib/database.types';
import { ChatModal } from '../networking/ChatModal';

type Profile = Database['public']['Tables']['profiles']['Row'];
type MessageRow = Database['public']['Tables']['messages']['Row'];

interface Thread {
  other: Profile;
  lastMessage: MessageRow;
  unreadCount: number;
}

export function MessagesView() {
  const { profile: currentProfile } = useAuth();
  const { t } = useLanguage();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeRecipient, setActiveRecipient] = useState<Profile | null>(null);
  const [query, setQuery] = useState('');
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadThreads();
    if (!currentProfile?.id) return;
    const me = currentProfile.id;
    const channel = supabase
      .channel(`messages-threads-${me}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `sender_id=eq.${me}` },
        () => {
          loadThreads();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient_id=eq.${me}` },
        () => {
          loadThreads();
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages' },
        () => {
          loadThreads();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentProfile?.id]);

  useEffect(() => {
    loadHidden();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentProfile?.id]);

  const loadThreads = async () => {
    try {
      if (!currentProfile?.id) return;
      setLoading(true);
      const me = currentProfile.id;
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${me},recipient_id.eq.${me}`)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const rows: MessageRow[] = (data || []) as MessageRow[];
      const map = new Map<string, { last: MessageRow; unread: number }>();
      rows.forEach((m) => {
        const otherId = m.sender_id === me ? m.recipient_id : m.sender_id;
        const entry = map.get(otherId);
        const unreadInc = m.recipient_id === me && !m.read ? 1 : 0;
        if (!entry) {
          map.set(otherId, { last: m, unread: unreadInc });
        } else {
          map.set(otherId, {
            last: new Date(m.created_at) > new Date(entry.last.created_at) ? m : entry.last,
            unread: entry.unread + unreadInc,
          });
        }
      });
      const otherIds = Array.from(map.keys()).filter((id) => !hiddenIds.has(id));
      if (otherIds.length === 0) {
        setThreads([]);
        setLoading(false);
        return;
      }
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('id', otherIds);
      if (profilesError) throw profilesError;
      const profiles: Profile[] = (profilesData || []) as Profile[];
      const profilesById: Map<string, Profile> = new Map<string, Profile>(
        profiles.map((p) => [p.id, p])
      );
      const built: Thread[] = otherIds
        .map((id) => {
          const info = map.get(id)!;
          const other = profilesById.get(id)!;
          return { other, lastMessage: info.last, unreadCount: info.unread };
        })
        .sort((a, b) => new Date(b.lastMessage.created_at).getTime() - new Date(a.lastMessage.created_at).getTime());
      setThreads(built);
    } catch (err) {
      console.error('Error loading threads:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadHidden = async () => {
    try {
      if (!currentProfile?.id) return;
      const { data, error } = await supabase
        .from('conversation_hides')
        .select('other_id')
        .eq('user_id', currentProfile.id);
      if (error) throw error;
      setHiddenIds(new Set((data || []).map((r: any) => r.other_id)));
    } catch (err) {
      console.error('Error loading hidden conversations:', err);
    }
  };

  const hideConversation = async (otherId: string) => {
    try {
      if (!currentProfile?.id) return;
      const { error } = await supabase
        .from('conversation_hides')
        .insert({ user_id: currentProfile.id, other_id: otherId } as any);
      if (error) throw error;
      setHiddenIds((prev) => new Set(prev).add(otherId));
      setThreads((prev) => prev.filter((t) => t.other.id !== otherId));
    } catch (err) {
      console.error('Error hiding conversation:', err);
    }
  };

  const filtered = threads.filter((t) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      t.other.full_name.toLowerCase().includes(q) ||
      (t.other.organization || '').toLowerCase().includes(q) ||
      t.lastMessage.content.toLowerCase().includes(q)
    );
  });

  const openChat = (recipient: Profile) => setActiveRecipient(recipient);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{t('messages.title') || 'Messages'}</h2>
        <div className="mt-4 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder={t('messages.search') || 'Search conversations...'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-gray-600">{t('messages.none') || 'No conversations yet.'}</p>
      ) : (
        <ul className="divide-y divide-gray-200 bg-white rounded-xl shadow">
          {filtered.map((thread) => (
            <li key={thread.other.id} className="p-4 hover:bg-gray-50 transition-colors">
              <button className="w-full text-left" onClick={() => openChat(thread.other)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-semibold">
                        {thread.other.full_name.slice(0, 1)}
                      </div>
                      {thread.unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                          {thread.unreadCount}
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{thread.other.full_name}</p>
                      <p className="text-sm text-gray-600 line-clamp-1">
                        {thread.lastMessage.sender_id === currentProfile?.id ? 'You: ' : ''}
                        {thread.lastMessage.content}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 text-gray-400">
                    <MessageCircle className="w-5 h-5" />
                    <ChevronRight className="w-5 h-5" />
                  </div>
                </div>
              </button>
              <div className="mt-2 flex justify-end">
                <button
                  onClick={() => hideConversation(thread.other.id)}
                  className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete conversation</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {activeRecipient && (
        <ChatModal recipient={activeRecipient} onClose={() => setActiveRecipient(null)} />
      )}
    </div>
  );
}
