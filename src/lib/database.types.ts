export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string
          role: string
          region: string | null
          organization: string | null
          phone: string | null
          language_preference: string
          bio: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name: string
          role?: string
          region?: string | null
          organization?: string | null
          phone?: string | null
          language_preference?: string
          bio?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string
          role?: string
          region?: string | null
          organization?: string | null
          phone?: string | null
          language_preference?: string
          bio?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      events: {
        Row: {
          id: string
          title_en: string
          title_fr: string
          description_en: string | null
          description_fr: string | null
          event_type: string
          start_time: string
          end_time: string
          location: string
          region: string | null
          max_participants: number
          organizer_id: string | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title_en: string
          title_fr: string
          description_en?: string | null
          description_fr?: string | null
          event_type?: string
          start_time: string
          end_time: string
          location: string
          region?: string | null
          max_participants?: number
          organizer_id?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title_en?: string
          title_fr?: string
          description_en?: string | null
          description_fr?: string | null
          event_type?: string
          start_time?: string
          end_time?: string
          location?: string
          region?: string | null
          max_participants?: number
          organizer_id?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
      }
      event_registrations: {
        Row: {
          id: string
          event_id: string
          user_id: string
          status: string
          registered_at: string
        }
        Insert: {
          id?: string
          event_id: string
          user_id: string
          status?: string
          registered_at?: string
        }
        Update: {
          id?: string
          event_id?: string
          user_id?: string
          status?: string
          registered_at?: string
        }
      }
      notifications: {
        Row: {
          id: string
          title_en: string
          title_fr: string
          message_en: string
          message_fr: string
          type: string
          priority: string
          target_audience: string[]
          target_regions: string[]
          event_id: string | null
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          title_en: string
          title_fr: string
          message_en: string
          message_fr: string
          type?: string
          priority?: string
          target_audience?: string[]
          target_regions?: string[]
          event_id?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          title_en?: string
          title_fr?: string
          message_en?: string
          message_fr?: string
          type?: string
          priority?: string
          target_audience?: string[]
          target_regions?: string[]
          event_id?: string | null
          created_by?: string | null
          created_at?: string
        }
      }
      notification_reads: {
        Row: {
          id: string
          notification_id: string
          user_id: string
          read_at: string
        }
        Insert: {
          id?: string
          notification_id: string
          user_id: string
          read_at?: string
        }
        Update: {
          id?: string
          notification_id?: string
          user_id?: string
          read_at?: string
        }
      }
      resources: {
        Row: {
          id: string
          title_en: string
          title_fr: string
          description_en: string | null
          description_fr: string | null
          type: string
          file_url: string
          thumbnail_url: string | null
          category: string
          uploaded_by: string | null
          download_count: number
          created_at: string
        }
        Insert: {
          id?: string
          title_en: string
          title_fr: string
          description_en?: string | null
          description_fr?: string | null
          type: string
          file_url: string
          thumbnail_url?: string | null
          category: string
          uploaded_by?: string | null
          download_count?: number
          created_at?: string
        }
        Update: {
          id?: string
          title_en?: string
          title_fr?: string
          description_en?: string | null
          description_fr?: string | null
          type?: string
          file_url?: string
          thumbnail_url?: string | null
          category?: string
          uploaded_by?: string | null
          download_count?: number
          created_at?: string
        }
      }
      feedback_surveys: {
        Row: {
          id: string
          title_en: string
          title_fr: string
          description_en: string | null
          description_fr: string | null
          event_id: string | null
          questions: Json
          status: string
          created_by: string | null
          created_at: string
          closes_at: string | null
        }
        Insert: {
          id?: string
          title_en: string
          title_fr: string
          description_en?: string | null
          description_fr?: string | null
          event_id?: string | null
          questions?: Json
          status?: string
          created_by?: string | null
          created_at?: string
          closes_at?: string | null
        }
        Update: {
          id?: string
          title_en?: string
          title_fr?: string
          description_en?: string | null
          description_fr?: string | null
          event_id?: string | null
          questions?: Json
          status?: string
          created_by?: string | null
          created_at?: string
          closes_at?: string | null
        }
      }
      feedback_responses: {
        Row: {
          id: string
          survey_id: string
          user_id: string
          responses: Json
          submitted_at: string
        }
        Insert: {
          id?: string
          survey_id: string
          user_id: string
          responses: Json
          submitted_at?: string
        }
        Update: {
          id?: string
          survey_id?: string
          user_id?: string
          responses?: Json
          submitted_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          sender_id: string
          recipient_id: string
          content: string
          read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          sender_id: string
          recipient_id: string
          content: string
          read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          sender_id?: string
          recipient_id?: string
          content?: string
          read?: boolean
          created_at?: string
        }
      }
      regional_stats: {
        Row: {
          id: string
          region: string
          delegate_id: string
          total_participants: number
          total_events: number
          total_startups: number
          period_start: string
          period_end: string
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          region: string
          delegate_id: string
          total_participants?: number
          total_events?: number
          total_startups?: number
          period_start: string
          period_end: string
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          region?: string
          delegate_id?: string
          total_participants?: number
          total_events?: number
          total_startups?: number
          period_start?: string
          period_end?: string
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}