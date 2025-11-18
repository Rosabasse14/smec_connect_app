ALTER TABLE profiles ADD COLUMN IF NOT EXISTS disabled boolean DEFAULT false;

-- Update profiles SELECT policy to hide disabled users for normal accounts
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
CREATE POLICY "Users can view profiles (non-disabled)"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    disabled = false OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- Allow admins to delete profiles (soft delete via update; hard delete is unsafe due to FKs)
CREATE POLICY IF NOT EXISTS "Admin can update profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- Broaden event delete policy to include admin
DROP POLICY IF EXISTS "Staff can delete events" ON events;
CREATE POLICY "Staff and admin can delete events"
  ON events FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role IN ('staff','admin')
    )
  );

CREATE INDEX IF NOT EXISTS idx_profiles_disabled ON profiles(disabled);