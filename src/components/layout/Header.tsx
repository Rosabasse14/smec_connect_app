import { Bell, Calendar, Users, FolderOpen, MessageSquare, LayoutDashboard, LogOut, Globe, Shield } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';

interface HeaderProps {
  currentView: string;
  onViewChange: (view: string) => void;
}

export function Header({ currentView, onViewChange }: HeaderProps) {
  const { profile, signOut } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const prevUnread = useRef(0);
  const [newEventDot, setNewEventDot] = useState(false);

  const navItems = [
    { id: 'events', icon: Calendar, label: t('nav.events') },
    { id: 'networking', icon: Users, label: t('nav.networking') },
    { id: 'resources', icon: FolderOpen, label: t('nav.resources') },
    { id: 'messages', icon: MessageSquare, label: t('nav.messages') },
    { id: 'feedback', icon: MessageSquare, label: t('nav.feedback') },
  ];

  if (profile?.role === 'delegate' || profile?.role === 'staff') {
    navItems.push({ id: 'dashboard', icon: LayoutDashboard, label: t('nav.dashboard') });
  }

  if (profile?.role === 'admin') {
    navItems.push({ id: 'admin', icon: Shield, label: 'Admin' });
  }

  // Poll unread messages and play a subtle sound when new ones arrive
  useEffect(() => {
    let mounted = true;
    const poll = async () => {
      if (!profile?.id) return;
      try {
        const { data, error } = await supabase
          .from('messages')
          .select('id')
          .eq('recipient_id', profile.id)
          .eq('read', false);
        if (error) throw error;
        const count = (data || []).length;
        if (mounted) {
          setUnreadCount(count);
          if (count > prevUnread.current) {
            // Play a subtle beep using Web Audio API
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'sine';
            o.frequency.value = 880;
            g.gain.value = 0.02; // very quiet
            o.connect(g);
            g.connect(ctx.destination);
            o.start();
            setTimeout(() => {
              o.stop();
              ctx.close();
            }, 120);
          }
          prevUnread.current = count;
        }
      } catch (err) {
        // ignore sound errors
      }
    };
    const interval = setInterval(poll, 10000);
    poll();
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [profile?.id]);

  useEffect(() => {
    const channel = supabase
      .channel('events-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'events' }, () => {
        setNewEventDot(true);
        try {
          const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'triangle';
          o.frequency.value = 660;
          g.gain.value = 0.02;
          o.connect(g);
          g.connect(ctx.destination);
          o.start();
          setTimeout(() => { o.stop(); ctx.close(); }, 120);
        } catch {}
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-8">
            <button
              onClick={() => onViewChange('welcome')}
              className="text-2xl font-bold bg-gradient-to-r from-green-600 to-yellow-600 bg-clip-text text-transparent hover:scale-105 transition-transform"
            >
              {t('app.title')}
            </button>

            <nav className="hidden md:flex items-center space-x-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onViewChange(item.id)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                      isActive
                        ? 'bg-green-50 text-green-700 font-semibold'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="relative">
                      {item.label}
                      {item.id === 'events' && newEventDot && (
                        <span className="absolute -top-1 -right-4 w-2 h-2 bg-green-500 rounded-full"></span>
                      )}
                      {item.id === 'messages' && unreadCount > 0 && (
                        <span className="absolute -top-1 -right-4 bg-red-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                          {unreadCount}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={() => onViewChange('notifications')}
              className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>

            <div className="relative">
              <button
                onClick={() => setShowLangMenu(!showLangMenu)}
                className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <Globe className="w-5 h-5" />
                <span className="text-sm font-medium">{language.toUpperCase()}</span>
              </button>

              {showLangMenu && (
                <div className="absolute right-0 mt-2 w-32 bg-white rounded-lg shadow-lg border border-gray-200 py-1">
                  <button
                    onClick={() => {
                      setLanguage('en');
                      setShowLangMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50"
                  >
                    English
                  </button>
                  <button
                    onClick={() => {
                      setLanguage('fr');
                      setShowLangMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50"
                  >
                    Français
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-3 pl-4 border-l border-gray-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{profile?.full_name}</p>
                <p className="text-xs text-gray-500 capitalize">{profile?.role}</p>
              </div>

              <button
                onClick={signOut}
                className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title={t('nav.signout')}
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        <nav className="md:hidden flex items-center space-x-1 pb-2 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-green-50 text-green-700 font-semibold'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}