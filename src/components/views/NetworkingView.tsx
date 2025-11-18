import { useEffect, useState } from 'react';
import { Search, MessageCircle, Building2, MapPin } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import type { Database } from '../../lib/database.types';
import { ChatModal } from '../networking/ChatModal';

type Profile = Database['public']['Tables']['profiles']['Row'];
type MessageRow = Database['public']['Tables']['messages']['Row'];

export function NetworkingView() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [filteredProfiles, setFilteredProfiles] = useState<Profile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [activeRecipient, setActiveRecipient] = useState<Profile | null>(null);
  const [incomingToast, setIncomingToast] = useState<{ sender: Profile; preview: string; id: string } | null>(null);
  const [lastUnreadId, setLastUnreadId] = useState<string | null>(null);
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const { profile: currentProfile } = useAuth();
  const { t } = useLanguage();

  useEffect(() => {
    loadProfiles();
  }, []);

  // Poll for unread messages to show a simple toast notification
  useEffect(() => {
    let isMounted = true;
    const poll = async () => {
      if (!currentProfile?.id) return;
      try {
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .eq('recipient_id', currentProfile.id)
          .eq('read', false)
          .order('created_at', { ascending: false })
          .limit(1);
        if (error) throw error;
        const latest: MessageRow | null = data && data[0] ? (data[0] as MessageRow) : null;
        if (isMounted && latest && latest.id !== lastUnreadId) {
          const sender = profiles.find((p) => p.id === latest.sender_id);
          if (sender) {
            setIncomingToast({ sender, preview: latest.content, id: latest.id });
            setLastUnreadId(latest.id);
          }
        }
      } catch (err) {
        console.error('Error polling messages:', err);
      }
    };
    const interval = setInterval(poll, 10000);
    poll();
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentProfile?.id, profiles]);

  useEffect(() => {
    const base = profiles.filter((p) => (roleFilter === 'all' ? true : p.role === roleFilter));
    if (searchQuery.trim() === '') {
      setFilteredProfiles(base);
    } else {
      const query = searchQuery.toLowerCase();
      setFilteredProfiles(
        base.filter(
          (p) =>
            p.full_name.toLowerCase().includes(query) ||
            p.organization?.toLowerCase().includes(query) ||
            p.role.toLowerCase().includes(query) ||
            p.region?.toLowerCase().includes(query)
        )
      );
    }
  }, [searchQuery, profiles, roleFilter]);

  // Load unread per sender and poll to keep badges fresh
  useEffect(() => {
    let mounted = true;
    const loadUnread = async () => {
      if (!currentProfile?.id) return;
      try {
        const { data, error } = await supabase
          .from('messages')
          .select('id,sender_id,recipient_id,read,created_at')
          .eq('recipient_id', currentProfile.id)
          .eq('read', false);
        if (error) throw error;
        const counts: Record<string, number> = {};
        (data || []).forEach((m: any) => {
          counts[m.sender_id] = (counts[m.sender_id] || 0) + 1;
        });
        if (mounted) setUnreadCounts(counts);
      } catch (err) {
        console.error('Error loading unread counts:', err);
      }
    };
    const interval = setInterval(loadUnread, 10000);
    loadUnread();
    return () => {
      mounted = false;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentProfile?.id]);

  const loadProfiles = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', currentProfile?.id || '')
        .order('full_name', { ascending: true });

      if (error) throw error;
      setProfiles(data || []);
      setFilteredProfiles(data || []);
    } catch (error) {
      console.error('Error loading profiles:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMessage = (recipientId: string) => {
    const recipient = profiles.find((p) => p.id === recipientId) || null;
    setActiveRecipient(recipient);
    // Clear toast if we open the corresponding chat
    if (incomingToast && incomingToast.sender.id === recipientId) {
      setIncomingToast(null);
    }
  };

  const getRoleColor = (role: string) => {
    const colors: Record<string, string> = {
      entrepreneur: 'bg-green-100 text-green-700',
      student: 'bg-blue-100 text-blue-700',
      mentor: 'bg-purple-100 text-purple-700',
      sponsor: 'bg-yellow-100 text-yellow-700',
      delegate: 'bg-red-100 text-red-700',
      staff: 'bg-gray-100 text-gray-700',
      media: 'bg-pink-100 text-pink-700',
    };
    return colors[role] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">{t('networking.title')}</h2>
        <p className="text-gray-600">Connect with participants, mentors, and stakeholders</p>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder={t('networking.search')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {['all','entrepreneur','student','mentor','sponsor','delegate','staff','media'].map((role) => (
            <button
              key={role}
              onClick={() => setRoleFilter(role)}
              className={`px-3 py-1 rounded-lg text-sm font-medium ${roleFilter === role ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
            >
              {role === 'all' ? 'All' : role}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredProfiles.map((profile) => (
          <div
            key={profile.id}
            className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow border border-gray-100 p-6"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900 mb-1">{profile.full_name}</h3>
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getRoleColor(profile.role)}`}>
                  {profile.role}
                </span>
              </div>
            </div>

            {profile.bio && (
              <p className="text-gray-600 text-sm mb-4 line-clamp-2">{profile.bio}</p>
            )}

            <div className="space-y-2 mb-4">
              {profile.organization && (
                <div className="flex items-center text-sm text-gray-600">
                  <Building2 className="w-4 h-4 mr-2 flex-shrink-0" />
                  <span className="truncate">{profile.organization}</span>
                </div>
              )}
              {profile.region && (
                <div className="flex items-center text-sm text-gray-600">
                  <MapPin className="w-4 h-4 mr-2 flex-shrink-0" />
                  {profile.region}
                </div>
              )}
            </div>

            <button
              onClick={() => handleMessage(profile.id)}
              className="w-full flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-semibold transition-colors relative"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t('networking.message')}</span>
              {unreadCounts[profile.id] ? (
                <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {unreadCounts[profile.id]}
                </span>
              ) : null}
            </button>
          </div>
        ))}
      </div>

      {filteredProfiles.length === 0 && (
        <div className="text-center py-12">
          <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No participants found</p>
        </div>
      )}
      {incomingToast && (
        <div className="fixed right-4 bottom-4 md:top-4 md:bottom-auto z-40 bg-white border border-gray-200 rounded-xl shadow-lg p-4 w-80">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">{t('networking.newMessage')}</p>
              <p className="font-semibold text-gray-900 mb-1">{incomingToast.sender.full_name}</p>
              <p className="text-sm text-gray-700 line-clamp-2">{incomingToast.preview}</p>
            </div>
          </div>
          <div className="mt-3 flex justify-end">
            <button
              onClick={() => handleMessage(incomingToast.sender.id)}
              className="inline-flex items-center bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg text-sm font-semibold"
            >
              {t('networking.openChat')}
            </button>
          </div>
        </div>
      )}
      {activeRecipient && (
        <ChatModal recipient={activeRecipient} onClose={() => setActiveRecipient(null)} />
      )}
    </div>
  );
}