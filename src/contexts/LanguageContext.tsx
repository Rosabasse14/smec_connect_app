import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';

type Language = 'en' | 'fr';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    'app.title': 'SMEC Connect',
    'nav.events': 'Events',
    'nav.networking': 'Networking',
    'nav.resources': 'Resources',
    'nav.feedback': 'Feedback',
    'nav.messages': 'Messages',
    'nav.dashboard': 'Dashboard',
    'nav.notifications': 'Notifications',
    'nav.profile': 'Profile',
    'nav.signout': 'Sign Out',
    'auth.signin': 'Sign In',
    'auth.signup': 'Sign Up',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.fullname': 'Full Name',
    'auth.role': 'Role',
    'auth.donthaveaccount': "Don't have an account?",
    'auth.alreadyhaveaccount': 'Already have an account?',
    'welcome.title': 'Welcome to SMEC Connect',
    'welcome.subtitle': 'Official companion platform for Semaine Mondiale de l\'Entrepreneuriat au Cameroun',
    'events.title': 'Event Schedule',
    'events.upcoming': 'Upcoming Events',
    'events.register': 'Register',
    'events.registered': 'Registered',
    'events.viewdetails': 'View Details',
    'events.create': 'Create Event',
    'events.create.title': 'Create Event',
    'events.create.cancel': 'Cancel',
    'events.create.submit': 'Create Event',
    'events.create.success': 'Event created successfully!',
    'events.create.auth.required': 'You must be logged in to create events',
    'events.create.validation.required': 'Please fill in all required fields',
    'events.create.validation.time': 'End time must be after start time',
    'events.create.type': 'Event Type',
    'events.create.title.en': 'Title (English)',
    'events.create.title.fr': 'Title (French)',
    'events.create.description.en': 'Description (English)',
    'events.create.description.fr': 'Description (French)',
    'events.create.start.time': 'Start Date & Time',
    'events.create.end.time': 'End Date & Time',
    'events.create.location': 'Location',
    'events.create.region': 'Region',
    'events.create.max.participants': 'Maximum Participants',
    'events.create.select.region': 'Select Region',
    'events.create.type.national': 'National Event',
    'events.create.type.regional': 'Regional Event',
    'events.create.type.workshop': 'Workshop',
    'events.create.type.networking': 'Networking',
    'events.create.type.ceremony': 'Ceremony',
    'events.create.title.en.placeholder': 'Enter event title in English',
    'events.create.title.fr.placeholder': 'Entrez le titre de l\'événement en français',
    'events.create.description.en.placeholder': 'Enter event description in English',
    'events.create.description.fr.placeholder': 'Entrez la description de l\'événement en français',
    'events.create.location.placeholder': 'Enter event location',
    'events.create.max.participants.placeholder': 'Enter maximum number of participants (0 for unlimited)',
    'events.create.submit.loading': 'Creating...',
    'networking.title': 'Networking Space',
    'networking.search': 'Search participants...',
    'networking.connect': 'Connect',
    'networking.message': 'Message',
    'networking.newMessage': 'New message',
    'networking.openChat': 'Open chat',
    'networking.chat.subtitle': 'Direct message',
    'networking.chat.input.placeholder': 'Type a message...',
    'networking.chat.send': 'Send',
    'networking.chat.sending': 'Sending...',
    'networking.chat.noMessages': 'No messages yet',
    'networking.chat.read': 'Read',
    'networking.chat.sent': 'Sent',
    'resources.title': 'Resource Hub',
    'resources.download': 'Download',
    'resources.views': 'views',
    'feedback.title': 'Feedback & Surveys',
    'feedback.submit': 'Submit Feedback',
    'feedback.active': 'Active Surveys',
    'dashboard.title': 'Delegate Dashboard',
    'dashboard.participants': 'Total Participants',
    'dashboard.events': 'Total Events',
    'dashboard.startups': 'Total Startups',
    'notifications.title': 'Notifications',
    'notifications.unread': 'Unread',
    'notifications.markread': 'Mark as Read',
    'messages.title': 'Messages',
    'messages.search': 'Search conversations...',
    'messages.none': 'No conversations yet.',
  },
  fr: {
    'app.title': 'SMEC Connect',
    'nav.events': 'Événements',
    'nav.networking': 'Réseautage',
    'nav.resources': 'Ressources',
    'nav.feedback': 'Commentaires',
    'nav.messages': 'Messages',
    'nav.dashboard': 'Tableau de bord',
    'nav.notifications': 'Notifications',
    'nav.profile': 'Profil',
    'nav.signout': 'Se déconnecter',
    'auth.signin': 'Se connecter',
    'auth.signup': 'S\'inscrire',
    'auth.email': 'Email',
    'auth.password': 'Mot de passe',
    'auth.fullname': 'Nom complet',
    'auth.role': 'Rôle',
    'auth.donthaveaccount': "Vous n'avez pas de compte?",
    'auth.alreadyhaveaccount': 'Vous avez déjà un compte?',
    'welcome.title': 'Bienvenue sur SMEC Connect',
    'welcome.subtitle': 'Plateforme officielle de la Semaine Mondiale de l\'Entrepreneuriat au Cameroun',
    'events.title': 'Calendrier des événements',
    'events.upcoming': 'Événements à venir',
    'events.register': 'S\'inscrire',
    'events.registered': 'Inscrit',
    'events.viewdetails': 'Voir les détails',
    'events.create': 'Créer un événement',
    'events.create.title': 'Créer un événement',
    'events.create.cancel': 'Annuler',
    'events.create.submit': 'Créer l\'événement',
    'events.create.success': 'Événement créé avec succès!',
    'events.create.auth.required': 'Vous devez être connecté pour créer des événements',
    'events.create.validation.required': 'Veuillez remplir tous les champs obligatoires',
    'events.create.validation.time': 'L\'heure de fin doit être après l\'heure de début',
    'events.create.type': 'Type d\'événement',
    'events.create.title.en': 'Titre (Anglais)',
    'events.create.title.fr': 'Titre (Français)',
    'events.create.description.en': 'Description (Anglais)',
    'events.create.description.fr': 'Description (Français)',
    'events.create.start.time': 'Date et heure de début',
    'events.create.end.time': 'Date et heure de fin',
    'events.create.location': 'Lieu',
    'events.create.region': 'Région',
    'events.create.max.participants': 'Nombre maximum de participants',
    'events.create.select.region': 'Sélectionner une région',
    'events.create.type.national': 'Événement national',
    'events.create.type.regional': 'Événement régional',
    'events.create.type.workshop': 'Atelier',
    'events.create.type.networking': 'Réseautage',
    'events.create.type.ceremony': 'Cérémonie',
    'events.create.title.en.placeholder': 'Enter event title in English',
    'events.create.title.fr.placeholder': 'Entrez le titre de l\'événement en français',
    'events.create.description.en.placeholder': 'Enter event description in English',
    'events.create.description.fr.placeholder': 'Entrez la description de l\'événement en français',
    'events.create.location.placeholder': 'Entrez le lieu de l\'événement',
    'events.create.max.participants.placeholder': 'Entrez le nombre maximum de participants (0 pour illimité)',
    'events.create.submit.loading': 'Création...',
    'networking.title': 'Espace de réseautage',
    'networking.search': 'Rechercher des participants...',
    'networking.connect': 'Connecter',
    'networking.message': 'Message',
    'networking.newMessage': 'Nouveau message',
    'networking.openChat': 'Ouvrir le chat',
    'networking.chat.subtitle': 'Message direct',
    'networking.chat.input.placeholder': 'Tapez un message...',
    'networking.chat.send': 'Envoyer',
    'networking.chat.sending': 'Envoi...',
    'networking.chat.noMessages': 'Aucun message pour le moment',
    'networking.chat.read': 'Lu',
    'networking.chat.sent': 'Envoyé',
    'resources.title': 'Centre de ressources',
    'resources.download': 'Télécharger',
    'resources.views': 'vues',
    'feedback.title': 'Commentaires et sondages',
    'feedback.submit': 'Soumettre un commentaire',
    'feedback.active': 'Sondages actifs',
    'dashboard.title': 'Tableau de bord du délégué',
    'dashboard.participants': 'Participants totaux',
    'dashboard.events': 'Événements totaux',
    'dashboard.startups': 'Startups totales',
    'notifications.title': 'Notifications',
    'notifications.unread': 'Non lu',
    'notifications.markread': 'Marquer comme lu',
    'messages.title': 'Messages',
    'messages.search': 'Rechercher des conversations...',
    'messages.none': 'Aucune conversation pour le moment.',
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  const { profile } = useAuth();

  useEffect(() => {
    if (profile?.language_preference) {
      setLanguageState(profile.language_preference as Language);
    }
  }, [profile]);

  const setLanguage = async (lang: Language) => {
    setLanguageState(lang);

    if (profile) {
      // Bypass overly strict generic typing here to avoid 'never' type inference issues
      const sb: any = supabase as any;
      const { error } = await sb
        .from('profiles')
        .update({ language_preference: lang })
        .eq('id', profile.id);

      if (error) console.error('Error updating language preference:', error);
    }
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}