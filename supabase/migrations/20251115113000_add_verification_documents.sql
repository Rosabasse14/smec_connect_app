-- Verification documents per role

CREATE TABLE IF NOT EXISTS verification_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  role text NOT NULL,
  doc_type text NOT NULL,
  file_url text NOT NULL,
  status text DEFAULT 'pending', -- pending, approved, rejected
  uploaded_at timestamptz DEFAULT now(),
  reviewed_by uuid REFERENCES profiles(id),
  reviewed_at timestamptz
);

ALTER TABLE verification_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Users can view own verification docs"
  ON verification_documents FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can add verification docs"
  ON verification_documents FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Staff can review verification docs"
  ON verification_documents FOR UPDATE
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

CREATE POLICY IF NOT EXISTS "Users can delete own verification docs"
  ON verification_documents FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);