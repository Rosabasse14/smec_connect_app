import { useEffect, useState } from 'react';
import { Calendar, MapPin, Users, Clock, Plus } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { EventCreationForm } from '../events/EventCreationForm';
import type { Database } from '../../lib/database.types';

type Event = Database['public']['Tables']['events']['Row'];
type EventRegistration = Database['public']['Tables']['event_registrations']['Row'];

export function EventsView() {
  const [events, setEvents] = useState<Event[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEventForm, setShowEventForm] = useState(false);
  const { profile } = useAuth();
  const { language, t } = useLanguage();

  useEffect(() => {
    loadEvents();
    loadRegistrations();
  }, []);

  const loadEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .gte('start_time', new Date().toISOString())
        .order('start_time', { ascending: true });

      if (error) throw error;
      setEvents(data || []);
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadRegistrations = async () => {
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('event_registrations')
        .select('*')
        .eq('user_id', profile.id);

      if (error) throw error;
      setRegistrations(data || []);
    } catch (error) {
      console.error('Error loading registrations:', error);
    }
  };

  const handleRegister = async (eventId: string) => {
    if (!profile) return;

    try {
      const { error } = await (supabase.from('event_registrations') as any)
        .upsert(
          [
            {
              event_id: eventId,
              user_id: profile.id,
              status: 'registered',
            },
          ],
          { onConflict: 'event_id,user_id' }
        );

      if (error) throw error;
      loadRegistrations();
    } catch (error) {
      console.error('Error registering for event:', error);
    }
  };

  const handleUnregister = async (eventId: string) => {
    if (!profile) return;
    try {
      const { error } = await supabase
        .from('event_registrations')
        .update({ status: 'cancelled' } as any)
        .eq('event_id', eventId)
        .eq('user_id', profile.id);
      if (error) throw error;
      await loadRegistrations();
    } catch (error) {
      console.error('Error unregistering from event:', error);
    }
  };

  const isRegistered = (eventId: string) => {
    return registrations.some((reg) => reg.event_id === eventId && reg.status === 'registered');
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString(language === 'fr' ? 'fr-FR' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getEventTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      national: 'bg-blue-100 text-blue-700',
      regional: 'bg-green-100 text-green-700',
      workshop: 'bg-yellow-100 text-yellow-700',
      networking: 'bg-purple-100 text-purple-700',
      ceremony: 'bg-red-100 text-red-700',
    };
    return colors[type] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  const canCreateEvents = profile && ['staff', 'delegate'].includes(profile.role);
  const canDeleteEvents = profile && profile.role === 'staff';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">{t('events.title')}</h2>
          <p className="text-gray-600">{t('events.upcoming')}</p>
        </div>
        {canCreateEvents && (
          <button
            onClick={() => setShowEventForm(true)}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <Plus className="w-5 h-5 mr-2" />
            {t('events.create')}
          </button>
        )}
      </div>

      {showEventForm && (
        <EventCreationForm
          onClose={() => setShowEventForm(false)}
          onEventCreated={() => {
            setShowEventForm(false);
            loadEvents();
          }}
        />
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <div
            key={event.id}
            className="bg-white rounded-xl shadow-md hover:shadow-xl transition-shadow border border-gray-100 overflow-hidden"
          >
            <div className="h-2 bg-gradient-to-r from-green-500 to-yellow-500"></div>

            <div className="p-6">
              <div className="flex items-start justify-between mb-3">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getEventTypeColor(event.event_type)}`}>
                  {event.event_type}
                </span>
                {event.region && (
                  <span className="text-xs text-gray-500">{event.region}</span>
                )}
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {language === 'fr' ? event.title_fr : event.title_en}
              </h3>

              <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                {language === 'fr' ? event.description_fr : event.description_en}
              </p>

              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-gray-600">
                  <Calendar className="w-4 h-4 mr-2" />
                  {formatDate(event.start_time)}
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Clock className="w-4 h-4 mr-2" />
                  {formatTime(event.start_time)} - {formatTime(event.end_time)}
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <MapPin className="w-4 h-4 mr-2" />
                  {event.location}
                </div>
                {event.max_participants > 0 && (
                  <div className="flex items-center text-sm text-gray-600">
                    <Users className="w-4 h-4 mr-2" />
                    Max: {event.max_participants} participants
                  </div>
                )}
              </div>

              {isRegistered(event.id) ? (
                <button
                  onClick={() => handleUnregister(event.id)}
                  className="w-full py-2 rounded-lg font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50"
                >
                  Unregister
                </button>
              ) : (
                <button
                  onClick={() => handleRegister(event.id)}
                  className="w-full py-2 rounded-lg font-semibold bg-green-600 text-white hover:bg-green-700"
                >
                  {t('events.register')}
                </button>
              )}

              {canDeleteEvents && (
                <div className="mt-3 flex justify-end">
                  <button
                    onClick={async () => {
                      try {
                        const { error } = await supabase
                          .from('events')
                          .delete()
                          .eq('id', event.id);
                        if (error) throw error;
                        loadEvents();
                      } catch (err) {
                        console.error('Error deleting event:', err);
                      }
                    }}
                    className="px-4 py-2 rounded-lg font-semibold border border-red-200 text-red-700 hover:bg-red-50"
                  >
                    Delete Event
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {events.length === 0 && (
        <div className="text-center py-12">
          <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No upcoming events</p>
        </div>
      )}
    </div>
  );
}
