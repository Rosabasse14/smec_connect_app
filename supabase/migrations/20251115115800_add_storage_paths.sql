ALTER TABLE resources ADD COLUMN IF NOT EXISTS file_path text;
ALTER TABLE verification_documents ADD COLUMN IF NOT EXISTS file_path text;