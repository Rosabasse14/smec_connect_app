-- Allow admins to hard delete profiles
CREATE POLICY IF NOT EXISTS "Admin can delete profiles"
  ON profiles FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- Ensure related data is removed or detached safely when a profile is deleted
-- Resources: fully cascade
ALTER TABLE resources DROP CONSTRAINT IF EXISTS resources_uploaded_by_fkey;
ALTER TABLE resources
  ADD CONSTRAINT resources_uploaded_by_fkey
  FOREIGN KEY (uploaded_by) REFERENCES profiles(id) ON DELETE CASCADE;

-- Notifications: keep notifications but detach creator
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_created_by_fkey;
ALTER TABLE notifications
  ADD CONSTRAINT notifications_created_by_fkey
  FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL;

-- Feedback surveys: keep surveys but detach creator
ALTER TABLE feedback_surveys DROP CONSTRAINT IF EXISTS feedback_surveys_created_by_fkey;
ALTER TABLE feedback_surveys
  ADD CONSTRAINT feedback_surveys_created_by_fkey
  FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL;

-- Events: keep events but detach organizer
ALTER TABLE events DROP CONSTRAINT IF EXISTS events_organizer_id_fkey;
ALTER TABLE events
  ADD CONSTRAINT events_organizer_id_fkey
  FOREIGN KEY (organizer_id) REFERENCES profiles(id) ON DELETE SET NULL;