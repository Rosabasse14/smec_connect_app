import { Calendar, Users, FolderOpen, MessageSquare, Bell, BarChart3 } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';

interface WelcomeViewProps {
  onNavigate: (view: string) => void;
}

export function WelcomeView({ onNavigate }: WelcomeViewProps) {
  const { t } = useLanguage();
  const { profile } = useAuth();

  const features = [
    {
      id: 'events',
      icon: Calendar,
      title: t('nav.events'),
      description: 'Browse and register for national and regional activities',
      color: 'from-green-500 to-emerald-600',
    },
    {
      id: 'networking',
      icon: Users,
      title: t('nav.networking'),
      description: 'Connect with participants, mentors, and startup founders',
      color: 'from-blue-500 to-cyan-600',
    },
    {
      id: 'resources',
      icon: FolderOpen,
      title: t('nav.resources'),
      description: 'Access presentations, videos, and key materials',
      color: 'from-yellow-500 to-orange-600',
    },
    {
      id: 'feedback',
      icon: MessageSquare,
      title: t('nav.feedback'),
      description: 'Share your experience through surveys and feedback',
      color: 'from-purple-500 to-pink-600',
    },
    {
      id: 'notifications',
      icon: Bell,
      title: t('nav.notifications'),
      description: 'Stay updated with instant alerts and announcements',
      color: 'from-red-500 to-rose-600',
    },
  ];

  if (profile?.role === 'delegate' || profile?.role === 'staff') {
    features.push({
      id: 'dashboard',
      icon: BarChart3,
      title: t('nav.dashboard'),
      description: 'Track regional participation and program metrics',
      color: 'from-indigo-500 to-blue-600',
    });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
          {t('welcome.title')}
        </h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto">
          {t('welcome.subtitle')}
        </p>
      </div>

      <div className="mb-12 bg-gradient-to-r from-green-600 to-yellow-600 rounded-2xl p-8 text-white">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            Welcome back, {profile?.full_name}!
          </h2>
          <p className="text-lg opacity-90 mb-6">
            {profile?.role === 'delegate' && 'Regional Delegate Dashboard'}
            {profile?.role === 'staff' && 'Ministry Staff Portal'}
            {profile?.role === 'entrepreneur' && 'Entrepreneur Hub'}
            {profile?.role === 'student' && 'Student Portal'}
            {profile?.role === 'mentor' && 'Mentor Dashboard'}
            {profile?.role === 'sponsor' && 'Sponsor Portal'}
            {profile?.role === 'media' && 'Media Partner Access'}
          </p>
          {profile?.region && (
            <p className="text-sm opacity-75">Region: {profile.region}</p>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <button
              key={feature.id}
              onClick={() => onNavigate(feature.id)}
              className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all p-8 text-left group border border-gray-100 hover:scale-105 transform duration-300"
            >
              <div className={`inline-flex p-4 rounded-xl bg-gradient-to-br ${feature.color} mb-4 group-hover:scale-110 transition-transform`}>
                <Icon className="w-8 h-8 text-white" />
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-green-600 transition-colors">
                {feature.title}
              </h3>

              <p className="text-gray-600 leading-relaxed">
                {feature.description}
              </p>
            </button>
          );
        })}
      </div>

      <div className="mt-12 bg-white rounded-xl shadow-md p-8 border border-gray-100">
        <h3 className="text-2xl font-bold text-gray-900 mb-4 text-center">
          About SMEC
        </h3>
        <div className="prose max-w-none text-gray-600 text-center">
          <p>
            The Semaine Mondiale de l'Entrepreneuriat au Cameroun (SMEC) is a national initiative
            bringing together entrepreneurs, students, mentors, and stakeholders to celebrate and
            promote entrepreneurship across all regions of Cameroon.
          </p>
        </div>
      </div>
    </div>
  );
}