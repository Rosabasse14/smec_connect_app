-- Table to allow users to hide/delete conversations from their view without deleting messages

CREATE TABLE IF NOT EXISTS conversation_hides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  other_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  hidden_at timestamptz DEFAULT now(),
  UNIQUE(user_id, other_id)
);

ALTER TABLE conversation_hides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own hides"
  ON conversation_hides FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can hide conversations"
  ON conversation_hides FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unhide conversations"
  ON conversation_hides FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

