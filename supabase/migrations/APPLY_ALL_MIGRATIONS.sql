-- ============================================================================
-- Combined Migration File
-- Apply this file in your Supabase SQL Editor to apply all new migrations
-- ============================================================================

-- Migration: 20251114000000_add_message_deletion_and_admin.sql
-- Add message deletion policy for senders
DROP POLICY IF EXISTS "Senders can delete their own messages" ON messages;
CREATE POLICY "Senders can delete their own messages"
  ON messages FOR DELETE
  TO authenticated
  USING (auth.uid() = sender_id);

-- Add admin role support and create predefined admin account
-- Note: This migration assumes you'll create the admin user manually via Supabase Auth
-- The admin email and password should be: admin@smec.com / admin123

-- Update profiles to support admin role
-- The role field already exists, we just need to ensure admin is a valid role

-- Add RLS policies for admin to manage all content
-- Admin can view all messages
DROP POLICY IF EXISTS "Users can view their messages" ON messages;
CREATE POLICY "Users can view their messages"
  ON messages FOR SELECT
  TO authenticated
  USING (
    auth.uid() = sender_id OR 
    auth.uid() = recipient_id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Admin can delete any message
DROP POLICY IF EXISTS "Senders can delete their own messages" ON messages;
CREATE POLICY "Senders can delete their own messages"
  ON messages FOR DELETE
  TO authenticated
  USING (
    auth.uid() = sender_id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Admin can manage all profiles
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Admin can delete profiles
DROP POLICY IF EXISTS "Admin can delete profiles" ON profiles;
CREATE POLICY "Admin can delete profiles"
  ON profiles FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Admin can manage all events
DROP POLICY IF EXISTS "Staff and delegates can create events" ON events;
CREATE POLICY "Staff, delegates, and admin can create events"
  ON events FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'delegate', 'admin')
    )
  );

DROP POLICY IF EXISTS "Staff and delegates can update events" ON events;
CREATE POLICY "Staff, delegates, and admin can update events"
  ON events FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'delegate', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'delegate', 'admin')
    )
  );

DROP POLICY IF EXISTS "Admin can delete events" ON events;
CREATE POLICY "Admin can delete events"
  ON events FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Admin can manage all resources
DROP POLICY IF EXISTS "Staff can create resources" ON resources;
CREATE POLICY "Staff and admin can create resources"
  ON resources FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'admin')
    )
  );

DROP POLICY IF EXISTS "Staff can update resources" ON resources;
CREATE POLICY "Staff and admin can update resources"
  ON resources FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'admin')
    )
  );

DROP POLICY IF EXISTS "Admin can delete resources" ON resources;
CREATE POLICY "Admin can delete resources"
  ON resources FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Admin can manage all notifications
DROP POLICY IF EXISTS "Staff can create notifications" ON notifications;
CREATE POLICY "Staff and admin can create notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'admin')
    )
  );

DROP POLICY IF EXISTS "Admin can update notifications" ON notifications;
CREATE POLICY "Admin can update notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admin can delete notifications" ON notifications;
CREATE POLICY "Admin can delete notifications"
  ON notifications FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Admin can view all feedback responses
DROP POLICY IF EXISTS "Staff can view all responses" ON feedback_responses;
CREATE POLICY "Staff and admin can view all responses"
  ON feedback_responses FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('staff', 'delegate', 'admin')
    )
  );

-- ============================================================================
-- Migration: 20251114000001_create_admin_account.sql
-- ============================================================================

-- Function to create admin profile (call after creating auth user)
-- Usage: SELECT create_admin_profile('USER_ID_FROM_AUTH_USERS');
CREATE OR REPLACE FUNCTION create_admin_profile(user_id uuid)
RETURNS void AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role, language_preference)
  VALUES (user_id, 'admin@smec.com', 'System Administrator', 'admin', 'en')
  ON CONFLICT (id) DO UPDATE
  SET role = 'admin',
      full_name = 'System Administrator';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- Migration Complete!
-- ============================================================================
-- Next steps:
-- 1. Go to Supabase Dashboard > Authentication > Users
-- 2. Create a new user with email: admin@smec.com, password: admin123
-- 3. Copy the User UID
-- 4. Run: SELECT create_admin_profile('YOUR_USER_ID_HERE');
-- ============================================================================

