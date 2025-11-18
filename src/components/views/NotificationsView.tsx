import { useEffect, useState } from 'react';
import { Bell, CheckCircle, AlertCircle, Info, AlertTriangle, MessageSquare } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import type { Database } from '../../lib/database.types';

type Notification = Database['public']['Tables']['notifications']['Row'];

export function NotificationsView() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [readNotifications, setReadNotifications] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const { profile } = useAuth();
  const { language, t } = useLanguage();

  useEffect(() => {
    loadNotifications();
    loadReadStatus();
    loadUnreadMessagesCount();

    if (!profile?.id) return;
    const me = profile.id;
    const channel = supabase
      .channel(`notifications-unread-messages-${me}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient_id=eq.${me}` },
        () => loadUnreadMessagesCount()
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages' },
        () => loadUnreadMessagesCount()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile]);

  const loadNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setNotifications(data || []);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUnreadMessagesCount = async () => {
    if (!profile?.id) return;
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('id')
        .eq('recipient_id', profile.id)
        .eq('read', false);
      if (error) throw error;
      setUnreadMessagesCount((data || []).length);
    } catch (error) {
      console.error('Error loading unread messages count:', error);
    }
  };

  const loadReadStatus = async () => {
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('notification_reads')
        .select('notification_id')
        .eq('user_id', profile.id);

      if (error) throw error;

      const readIds = new Set(data.map((r: any) => r.notification_id));
      setReadNotifications(readIds);
    } catch (error) {
      console.error('Error loading read status:', error);
    }
  };

  const markAsRead = async (notificationId: string) => {
    if (!profile || readNotifications.has(notificationId)) return;

    try {
      const { error } = await supabase
        .from('notification_reads')
        .insert({
          notification_id: notificationId,
          user_id: profile.id,
        } as any);

      if (error) throw error;

      setReadNotifications((prev) => new Set(prev).add(notificationId));
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const markAllMessagesAsRead = async () => {
    if (!profile?.id || unreadMessagesCount === 0) return;
    try {
      await (supabase.from('messages') as any)
        .update({ read: true })
        .eq('recipient_id', profile.id)
        .eq('read', false);
      await loadUnreadMessagesCount();
    } catch (error) {
      console.error('Error marking all messages as read:', error);
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return AlertCircle;
      case 'high':
        return AlertTriangle;
      case 'medium':
        return Info;
      default:
        return Bell;
    }
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      urgent: 'bg-red-100 text-red-700 border-red-200',
      high: 'bg-orange-100 text-orange-700 border-orange-200',
      medium: 'bg-yellow-100 text-yellow-700 border-yellow-200',
      low: 'bg-blue-100 text-blue-700 border-blue-200',
    };
    return colors[priority] || 'bg-gray-100 text-gray-700 border-gray-200';
  };

  const formatDate = (date: string) => {
    const notificationDate = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - notificationDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) {
      return `${diffMins}m ago`;
    } else if (diffHours < 24) {
      return `${diffHours}h ago`;
    } else if (diffDays < 7) {
      return `${diffDays}d ago`;
    } else {
      return notificationDate.toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US');
    }
  };

  const unreadCount = notifications.filter((n) => !readNotifications.has(n.id)).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">{t('notifications.title')}</h2>
          <p className="text-gray-600">
            {unreadCount > 0 ? `${unreadCount} ${t('notifications.unread')}` : 'All caught up!'}
          </p>
        </div>
        <Bell className="w-12 h-12 text-green-600" />
      </div>

      <div className="space-y-4">
        {unreadMessagesCount > 0 && (
          <div
            onClick={markAllMessagesAsRead}
            className="bg-white rounded-xl shadow-md border-l-4 p-6 cursor-pointer transition-all hover:shadow-lg border-red-300"
          >
            <div className="flex items-start space-x-4">
              <div className="p-2 rounded-lg bg-red-100 text-red-700 border-red-200">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-lg font-bold text-gray-900">
                    {t('notifications.unreadMessagesTitle') || 'Unread messages'}
                  </h3>
                  <span className="ml-2 w-2 h-2 bg-red-500 rounded-full flex-shrink-0 mt-2"></span>
                </div>
                <p className="text-gray-700 mb-3">
                  {t('notifications.unreadMessagesBody') || `You have ${unreadMessagesCount} unread messages.`}
                </p>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">{t('notifications.tapToMarkRead') || 'Tap to mark all as read'}</span>
                </div>
              </div>
            </div>
          </div>
        )}
        {notifications.map((notification) => {
          const isRead = readNotifications.has(notification.id);
          const Icon = getPriorityIcon(notification.priority);

          return (
            <div
              key={notification.id}
              onClick={() => markAsRead(notification.id)}
              className={`bg-white rounded-xl shadow-md border-l-4 p-6 cursor-pointer transition-all ${
                isRead ? 'opacity-60' : 'hover:shadow-lg'
              } ${getPriorityColor(notification.priority)}`}
            >
              <div className="flex items-start space-x-4">
                <div className={`p-2 rounded-lg ${getPriorityColor(notification.priority)}`}>
                  <Icon className="w-6 h-6" />
                </div>

                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-lg font-bold text-gray-900">
                      {language === 'fr' ? notification.title_fr : notification.title_en}
                    </h3>
                    {!isRead && (
                      <span className="ml-2 w-2 h-2 bg-green-500 rounded-full flex-shrink-0 mt-2"></span>
                    )}
                  </div>

                  <p className="text-gray-700 mb-3">
                    {language === 'fr' ? notification.message_fr : notification.message_en}
                  </p>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">{formatDate(notification.created_at)}</span>
                    {isRead && (
                      <div className="flex items-center text-green-600">
                        <CheckCircle className="w-4 h-4 mr-1" />
                        <span>Read</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {notifications.length === 0 && (
        <div className="text-center py-12">
          <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No notifications yet</p>
        </div>
      )}
    </div>
  );
}
