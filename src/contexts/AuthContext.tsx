import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    role: string,
    extra?: { organization?: string; region?: string; phone?: string; bio?: string },
    docsFiles?: Array<{ doc_type: string; file: File }>
  ) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      (() => {
        setUser(session?.user ?? null);
        if (session?.user) {
          loadProfile(session.user.id);
        } else {
          setProfile(null);
          setLoading(false);
        }
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    role: string,
    extra?: { organization?: string; region?: string; phone?: string; bio?: string },
    docsFiles?: Array<{ doc_type: string; file: File }>
  ) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) throw error;

    if (data.user) {
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: data.user.id,
          email,
          full_name: fullName,
          role,
          language_preference: 'en',
          organization: extra?.organization || null,
          region: extra?.region || null,
          phone: extra?.phone || null,
          bio: extra?.bio || null,
        } as any);

      if (profileError) throw profileError;

      if (docsFiles && docsFiles.length > 0) {
        const uploads: Array<{ doc_type: string; file_url: string; file_path: string }> = [];
        for (const d of docsFiles) {
          const path = `verification_docs/${data.user.id}/${d.doc_type}_${Date.now()}_${(d.file as any).name}`;
          const { error: upErr } = await supabase.storage.from('verification_docs').upload(path, d.file, { upsert: true });
          if (upErr) throw upErr;
          const pub = supabase.storage.from('verification_docs').getPublicUrl(path);
          uploads.push({ doc_type: d.doc_type, file_url: pub.data.publicUrl, file_path: path });
        }
        if (uploads.length > 0) {
          const rows = uploads.map((u) => ({ user_id: data.user.id, role, doc_type: u.doc_type, file_url: u.file_url, file_path: u.file_path }));
          const { error: docsError } = await supabase.from('verification_documents').insert(rows as any);
          if (docsError) throw docsError;
        }
      }
    }
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: password.trim(),
    });

    if (error) throw error;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}