-- Update resources schema and policies to allow non-students to manage their uploads

-- Add availability flag
ALTER TABLE resources ADD COLUMN IF NOT EXISTS available boolean DEFAULT true;

-- Allow non-student roles to insert resources
DROP POLICY IF EXISTS "Staff can create resources" ON resources;
CREATE POLICY "Non-students can create resources"
  ON resources FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('entrepreneur','delegate','mentor','sponsor','staff','media')
    )
  );

-- Allow owners (and staff) to update their resources
DROP POLICY IF EXISTS "Staff can update resources" ON resources;
CREATE POLICY "Owners and staff can update resources"
  ON resources FOR UPDATE
  TO authenticated
  USING (
    uploaded_by = auth.uid() OR EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'staff'
    )
  )
  WITH CHECK (
    uploaded_by = auth.uid() OR EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'staff'
    )
  );

-- Allow owners (and staff) to delete their resources
DROP POLICY IF EXISTS "Owners and staff can delete resources" ON resources;
CREATE POLICY "Owners and staff can delete resources"
  ON resources FOR DELETE
  TO authenticated
  USING (
    uploaded_by = auth.uid() OR EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'staff'
    )
  );

-- Provide RPC for download count increment if missing
CREATE OR REPLACE FUNCTION public.increment_download_count(resource_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE resources SET download_count = COALESCE(download_count,0) + 1 WHERE id = resource_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

