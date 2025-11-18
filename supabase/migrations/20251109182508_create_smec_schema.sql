/*
  # SMEC Connect Database Schema

  ## Overview
  Complete database schema for the SMEC Connect platform supporting event management,
  networking, delegate tracking, resources, and feedback systems.

  ## New Tables

  ### 1. profiles
  - `id` (uuid, references auth.users)
  - `email` (text)
  - `full_name` (text)
  - `role` (text) - entrepreneur, student, delegate, mentor, sponsor, staff, media
  - `region` (text) - Cameroon regions
  - `organization` (text)
  - `phone` (text)
  - `language_preference` (text) - 'en' or 'fr'
  - `bio` (text)
  - `avatar_url` (text)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. events
  - `id` (uuid, primary key)
  - `title_en` (text) - Event title in English
  - `title_fr` (text) - Event title in French
  - `description_en` (text)
  - `description_fr` (text)
  - `event_type` (text) - national, regional, workshop, networking, ceremony
  - `start_time` (timestamptz)
  - `end_time` (timestamptz)
  - `location` (text)
  - `region` (text)
  - `max_participants` (integer)
  - `organizer_id` (uuid, references profiles)
  - `status` (text) - scheduled, ongoing, completed, cancelled
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 3. event_registrations
  - `id` (uuid, primary key)
  - `event_id` (uuid, references events)
  - `user_id` (uuid, references profiles)
  - `status` (text) - registered, attended, cancelled
  - `registered_at` (timestamptz)

  ### 4. notifications
  - `id` (uuid, primary key)
  - `title_en` (text)
  - `title_fr` (text)
  - `message_en` (text)
  - `message_fr` (text)
  - `type` (text) - event_update, announcement, reminder, system
  - `priority` (text) - low, medium, high, urgent
  - `target_audience` (text[]) - Array of user roles
  - `target_regions` (text[]) - Array of regions
  - `event_id` (uuid, references events, nullable)
  - `created_by` (uuid, references profiles)
  - `created_at` (timestamptz)

  ### 5. notification_reads
  - `id` (uuid, primary key)
  - `notification_id` (uuid, references notifications)
  - `user_id` (uuid, references profiles)
  - `read_at` (timestamptz)

  ### 6. resources
  - `id` (uuid, primary key)
  - `title_en` (text)
  - `title_fr` (text)
  - `description_en` (text)
  - `description_fr` (text)
  - `type` (text) - presentation, video, document, guide, template
  - `file_url` (text)
  - `thumbnail_url` (text)
  - `category` (text) - business_plan, funding, marketing, legal, technology
  - `uploaded_by` (uuid, references profiles)
  - `download_count` (integer)
  - `created_at` (timestamptz)

  ### 7. feedback_surveys
  - `id` (uuid, primary key)
  - `title_en` (text)
  - `title_fr` (text)
  - `description_en` (text)
  - `description_fr` (text)
  - `event_id` (uuid, references events, nullable)
  - `questions` (jsonb) - Array of question objects with translations
  - `status` (text) - draft, active, closed
  - `created_by` (uuid, references profiles)
  - `created_at` (timestamptz)
  - `closes_at` (timestamptz)

  ### 8. feedback_responses
  - `id` (uuid, primary key)
  - `survey_id` (uuid, references feedback_surveys)
  - `user_id` (uuid, references profiles)
  - `responses` (jsonb) - Question answers
  - `submitted_at` (timestamptz)

  ### 9. messages
  - `id` (uuid, primary key)
  - `sender_id` (uuid, references profiles)
  - `recipient_id` (uuid, references profiles)
  - `content` (text)
  - `read` (boolean)
  - `created_at` (timestamptz)

  ### 10. regional_stats
  - `id` (uuid, primary key)
  - `region` (text)
  - `delegate_id` (uuid, references profiles)
  - `total_participants` (integer)
  - `total_events` (integer)
  - `total_startups` (integer)
  - `period_start` (date)
  - `period_end` (date)
  - `notes` (text)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ## Security
  - Enable RLS on all tables
  - Policies for authenticated users based on roles
  - Delegates can manage their regional data
  - Staff can manage all content
  - Public read access for events and resources
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'entrepreneur',
  region text,
  organization text,
  phone text,
  language_preference text DEFAULT 'en',
  bio text,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create events table
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en text NOT NULL,
  title_fr text NOT NULL,
  description_en text,
  description_fr text,
  event_type text NOT NULL DEFAULT 'workshop',
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  location text NOT NULL,
  region text,
  max_participants integer DEFAULT 0,
  organizer_id uuid REFERENCES profiles(id),
  status text DEFAULT 'scheduled',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view events"
  ON events FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Staff and delegates can create events"
  ON events FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'delegate')
    )
  );

CREATE POLICY "Staff and delegates can update events"
  ON events FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'delegate')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'delegate')
    )
  );

-- Create event_registrations table
CREATE TABLE IF NOT EXISTS event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  status text DEFAULT 'registered',
  registered_at timestamptz DEFAULT now(),
  UNIQUE(event_id, user_id)
);

ALTER TABLE event_registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their registrations"
  ON event_registrations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can register for events"
  ON event_registrations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their registrations"
  ON event_registrations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Delegates can view all registrations"
  ON event_registrations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'delegate')
    )
  );

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en text NOT NULL,
  title_fr text NOT NULL,
  message_en text NOT NULL,
  message_fr text NOT NULL,
  type text DEFAULT 'announcement',
  priority text DEFAULT 'medium',
  target_audience text[] DEFAULT '{}',
  target_regions text[] DEFAULT '{}',
  event_id uuid REFERENCES events(id),
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view relevant notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (
    target_audience = '{}' OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (
        profiles.role = ANY(target_audience) OR
        profiles.region = ANY(target_regions) OR
        target_audience = '{}'
      )
    )
  );

CREATE POLICY "Staff can create notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'staff'
    )
  );

-- Create notification_reads table
CREATE TABLE IF NOT EXISTS notification_reads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid REFERENCES notifications(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  read_at timestamptz DEFAULT now(),
  UNIQUE(notification_id, user_id)
);

ALTER TABLE notification_reads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their notification reads"
  ON notification_reads FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can mark notifications as read"
  ON notification_reads FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create resources table
CREATE TABLE IF NOT EXISTS resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en text NOT NULL,
  title_fr text NOT NULL,
  description_en text,
  description_fr text,
  type text NOT NULL,
  file_url text NOT NULL,
  thumbnail_url text,
  category text NOT NULL,
  uploaded_by uuid REFERENCES profiles(id),
  download_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view resources"
  ON resources FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Staff can create resources"
  ON resources FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'staff'
    )
  );

CREATE POLICY "Staff can update resources"
  ON resources FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'staff'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'staff'
    )
  );

-- Create feedback_surveys table
CREATE TABLE IF NOT EXISTS feedback_surveys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en text NOT NULL,
  title_fr text NOT NULL,
  description_en text,
  description_fr text,
  event_id uuid REFERENCES events(id),
  questions jsonb NOT NULL DEFAULT '[]',
  status text DEFAULT 'draft',
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  closes_at timestamptz
);

ALTER TABLE feedback_surveys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view active surveys"
  ON feedback_surveys FOR SELECT
  TO authenticated
  USING (status = 'active' OR created_by = auth.uid());

CREATE POLICY "Staff can create surveys"
  ON feedback_surveys FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'delegate')
    )
  );

CREATE POLICY "Staff can update surveys"
  ON feedback_surveys FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'delegate')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'delegate')
    )
  );

-- Create feedback_responses table
CREATE TABLE IF NOT EXISTS feedback_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id uuid REFERENCES feedback_surveys(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  responses jsonb NOT NULL,
  submitted_at timestamptz DEFAULT now(),
  UNIQUE(survey_id, user_id)
);

ALTER TABLE feedback_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their responses"
  ON feedback_responses FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can submit responses"
  ON feedback_responses FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Staff can view all responses"
  ON feedback_responses FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'delegate')
    )
  );

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  recipient_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their messages"
  ON messages FOR SELECT
  TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

CREATE POLICY "Users can send messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Recipients can mark messages as read"
  ON messages FOR UPDATE
  TO authenticated
  USING (auth.uid() = recipient_id)
  WITH CHECK (auth.uid() = recipient_id);

-- Create regional_stats table
CREATE TABLE IF NOT EXISTS regional_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  region text NOT NULL,
  delegate_id uuid REFERENCES profiles(id) NOT NULL,
  total_participants integer DEFAULT 0,
  total_events integer DEFAULT 0,
  total_startups integer DEFAULT 0,
  period_start date NOT NULL,
  period_end date NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE regional_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Delegates can view their region stats"
  ON regional_stats FOR SELECT
  TO authenticated
  USING (
    auth.uid() = delegate_id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'staff'
    )
  );

CREATE POLICY "Delegates can create stats"
  ON regional_stats FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = delegate_id AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'delegate'
    )
  );

CREATE POLICY "Delegates can update their stats"
  ON regional_stats FOR UPDATE
  TO authenticated
  USING (auth.uid() = delegate_id)
  WITH CHECK (auth.uid() = delegate_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_events_start_time ON events(start_time);
CREATE INDEX IF NOT EXISTS idx_events_region ON events(region);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);
CREATE INDEX IF NOT EXISTS idx_messages_recipient ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_region ON profiles(region);