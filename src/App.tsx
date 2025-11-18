import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { AuthForm } from './components/auth/AuthForm';
import { Header } from './components/layout/Header';
import { WelcomeView } from './components/views/WelcomeView';
import { EventsView } from './components/views/EventsView';
import { NetworkingView } from './components/views/NetworkingView';
import { ResourcesView } from './components/views/ResourcesView';
import { FeedbackView } from './components/views/FeedbackView';
import { DashboardView } from './components/views/DashboardView';
import { NotificationsView } from './components/views/NotificationsView';
import { MessagesView } from './components/views/MessagesView';
import { AdminView } from './components/views/AdminView';

function AppContent() {
  const { user, loading } = useAuth();
  const [currentView, setCurrentView] = useState('welcome');

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (!user) {
    return <AuthForm />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header currentView={currentView} onViewChange={setCurrentView} />

      <main>
        {currentView === 'welcome' && <WelcomeView onNavigate={setCurrentView} />}
        {currentView === 'events' && <EventsView />}
        {currentView === 'networking' && <NetworkingView />}
        {currentView === 'resources' && <ResourcesView />}
        {currentView === 'messages' && <MessagesView />}
        {currentView === 'feedback' && <FeedbackView />}
        {currentView === 'dashboard' && <DashboardView />}
        {currentView === 'notifications' && <NotificationsView />}
        {currentView === 'admin' && <AdminView />}
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;
