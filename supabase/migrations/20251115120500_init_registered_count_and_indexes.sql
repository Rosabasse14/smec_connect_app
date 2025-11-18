-- Initialize registered_count for existing events
UPDATE events e
SET registered_count = COALESCE((
  SELECT COUNT(*) FROM event_registrations r
  WHERE r.event_id = e.id AND r.status = 'registered'
), 0);

-- Helpful indexes for performance
CREATE INDEX IF NOT EXISTS idx_event_registrations_event_status
  ON event_registrations(event_id, status);

CREATE INDEX IF NOT EXISTS idx_verification_documents_user_status
  ON verification_documents(user_id, status);

-- Optional: enforce allowed statuses via check constraints (idempotent pattern)
ALTER TABLE event_registrations
  ADD CONSTRAINT event_registrations_status_check
  CHECK (status IN ('registered','attended','cancelled'))
  NOT VALID;
ALTER TABLE event_registrations VALIDATE CONSTRAINT event_registrations_status_check;