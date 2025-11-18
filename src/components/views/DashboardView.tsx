import { useEffect, useState } from 'react';
import { Users, Calendar, Briefcase, TrendingUp, BarChart3 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import type { Database } from '../../lib/database.types';

type RegionalStats = Database['public']['Tables']['regional_stats']['Row'];

export function DashboardView() {
  const [stats, setStats] = useState<RegionalStats[]>([]);
  const [totalEvents, setTotalEvents] = useState(0);
  const [totalRegistrations, setTotalRegistrations] = useState(0);
  const [loading, setLoading] = useState(true);
  const [eventRegistrations, setEventRegistrations] = useState<Array<{ event_id: string; event_title: string; user_name: string }>>([]);
  const { profile } = useAuth();
  const { t } = useLanguage();

  useEffect(() => {
    loadDashboardData();
  }, [profile]);

  const loadDashboardData = async () => {
    if (!profile) return;

    try {
      if (profile.role === 'delegate') {
        const { data: statsData, error: statsError } = await supabase
          .from('regional_stats')
          .select('*')
          .eq('delegate_id', profile.id)
          .order('period_start', { ascending: false });

        if (statsError) throw statsError;
        setStats(statsData || []);
      } else if (profile.role === 'staff') {
        const { data: statsData, error: statsError } = await supabase
          .from('regional_stats')
          .select('*')
          .order('period_start', { ascending: false });

        if (statsError) throw statsError;
        setStats(statsData || []);
      }

      const { count: eventsCount } = await supabase
        .from('events')
        .select('*', { count: 'exact', head: true });

      const { count: registrationsCount } = await supabase
        .from('event_registrations')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'registered');

      setTotalEvents(eventsCount || 0);
      setTotalRegistrations(registrationsCount || 0);

      if (profile.role === 'delegate') {
        const { data: myEvents } = await supabase
          .from('events')
          .select('id,title_en,title_fr,region')
          .eq('region', profile.region || '');
        const eventIds = (myEvents || []).map((e: any) => e.id);
        if (eventIds.length > 0) {
          const { data: regs } = await supabase
            .from('event_registrations')
            .select('event_id, user_id')
            .in('event_id', eventIds);
          const userIds = Array.from(new Set((regs || []).map((r: any) => r.user_id)));
          const { data: users } = await supabase
            .from('profiles')
            .select('id, full_name')
            .in('id', userIds);
          const userMap = new Map((users || []).map((u: any) => [u.id, u.full_name]));
          const eventMap = new Map((myEvents || []).map((e: any) => [e.id, e]));
          const rows: Array<{ event_id: string; event_title: string; user_name: string }> = (regs || []).map((r: any) => {
            const e = eventMap.get(r.event_id);
            const title = e ? (e.title_en || e.title_fr) : r.event_id;
            return { event_id: r.event_id, event_title: title, user_name: userMap.get(r.user_id) || r.user_id };
          });
          setEventRegistrations(rows);
        } else {
          setEventRegistrations([]);
        }
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateTotals = () => {
    return stats.reduce(
      (acc, stat) => ({
        participants: acc.participants + stat.total_participants,
        events: acc.events + stat.total_events,
        startups: acc.startups + stat.total_startups,
      }),
      { participants: 0, events: 0, startups: 0 }
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  const totals = calculateTotals();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">{t('dashboard.title')}</h2>
        <p className="text-gray-600">Track regional participation and program metrics</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between mb-2">
            <Users className="w-8 h-8 text-green-600" />
            <TrendingUp className="w-5 h-5 text-green-500" />
          </div>
          <p className="text-gray-600 text-sm mb-1">{t('dashboard.participants')}</p>
          <p className="text-3xl font-bold text-gray-900">{totals.participants}</p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between mb-2">
            <Calendar className="w-8 h-8 text-blue-600" />
            <TrendingUp className="w-5 h-5 text-blue-500" />
          </div>
          <p className="text-gray-600 text-sm mb-1">{t('dashboard.events')}</p>
          <p className="text-3xl font-bold text-gray-900">{totalEvents}</p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-yellow-500">
          <div className="flex items-center justify-between mb-2">
            <Briefcase className="w-8 h-8 text-yellow-600" />
            <TrendingUp className="w-5 h-5 text-yellow-500" />
          </div>
          <p className="text-gray-600 text-sm mb-1">{t('dashboard.startups')}</p>
          <p className="text-3xl font-bold text-gray-900">{totals.startups}</p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between mb-2">
            <BarChart3 className="w-8 h-8 text-purple-600" />
            <TrendingUp className="w-5 h-5 text-purple-500" />
          </div>
          <p className="text-gray-600 text-sm mb-1">Total Registrations</p>
          <p className="text-3xl font-bold text-gray-900">{totalRegistrations}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-6">Regional Breakdown</h3>

        {stats.length > 0 ? (
          <div className="space-y-4">
            {stats.map((stat) => (
              <div key={stat.id} className="border border-gray-200 rounded-lg p-4 hover:border-green-300 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-lg font-semibold text-gray-900">{stat.region}</h4>
                  <span className="text-sm text-gray-500">
                    {new Date(stat.period_start).toLocaleDateString()} - {new Date(stat.period_end).toLocaleDateString()}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-3">
                  <div>
                    <p className="text-sm text-gray-600">Participants</p>
                    <p className="text-xl font-bold text-green-600">{stat.total_participants}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Events</p>
                    <p className="text-xl font-bold text-blue-600">{stat.total_events}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Startups</p>
                    <p className="text-xl font-bold text-yellow-600">{stat.total_startups}</p>
                  </div>
                </div>

                {stat.notes && (
                  <p className="text-sm text-gray-600 italic">{stat.notes}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No regional data available</p>
          </div>
        )}
      </div>

      {profile?.role === 'delegate' && (
        <div className="bg-white rounded-xl shadow-md p-6 mt-8">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Event Registrations (Your Region)</h3>
          {eventRegistrations.length > 0 ? (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="py-2 px-3">Event</th>
                  <th className="py-2 px-3">Registered User</th>
                </tr>
              </thead>
              <tbody>
                {eventRegistrations.map((row, idx) => (
                  <tr key={`${row.event_id}-${idx}`} className="border-b">
                    <td className="py-2 px-3">{row.event_title}</td>
                    <td className="py-2 px-3">{row.user_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-gray-600">No registrations found for your region.</p>
          )}
        </div>
      )}
    </div>
  );
}