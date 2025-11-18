INSERT INTO storage.buckets (id, name, public)
VALUES ('resources', 'resources', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('verification_docs', 'verification_docs', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY IF NOT EXISTS "Public read on resources buckets"
ON storage.objects FOR SELECT TO public
USING (bucket_id IN ('resources','verification_docs'));

CREATE POLICY IF NOT EXISTS "Authenticated upload to buckets"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id IN ('resources','verification_docs') AND owner = auth.uid());

CREATE POLICY IF NOT EXISTS "Owner update objects"
ON storage.objects FOR UPDATE TO authenticated
USING (owner = auth.uid()) WITH CHECK (owner = auth.uid());

CREATE POLICY IF NOT EXISTS "Owner delete objects"
ON storage.objects FOR DELETE TO authenticated
USING (owner = auth.uid());