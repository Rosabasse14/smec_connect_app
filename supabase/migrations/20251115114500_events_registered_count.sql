ALTER TABLE events ADD COLUMN IF NOT EXISTS registered_count integer DEFAULT 0;

CREATE OR REPLACE FUNCTION public.update_event_registered_count_on_insert()
RETURNS trigger AS $$
BEGIN
  IF NEW.status = 'registered' THEN
    UPDATE events SET registered_count = COALESCE(registered_count,0) + 1 WHERE id = NEW.event_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.update_event_registered_count_on_update()
RETURNS trigger AS $$
BEGIN
  IF OLD.status <> 'registered' AND NEW.status = 'registered' THEN
    UPDATE events SET registered_count = COALESCE(registered_count,0) + 1 WHERE id = NEW.event_id;
  ELSIF OLD.status = 'registered' AND NEW.status <> 'registered' THEN
    UPDATE events SET registered_count = GREATEST(COALESCE(registered_count,0) - 1, 0) WHERE id = NEW.event_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.update_event_registered_count_on_delete()
RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'registered' THEN
    UPDATE events SET registered_count = GREATEST(COALESCE(registered_count,0) - 1, 0) WHERE id = OLD.event_id;
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_event_reg_insert ON event_registrations;
CREATE TRIGGER trg_event_reg_insert
AFTER INSERT ON event_registrations
FOR EACH ROW EXECUTE FUNCTION public.update_event_registered_count_on_insert();

DROP TRIGGER IF EXISTS trg_event_reg_update ON event_registrations;
CREATE TRIGGER trg_event_reg_update
AFTER UPDATE OF status ON event_registrations
FOR EACH ROW EXECUTE FUNCTION public.update_event_registered_count_on_update();

DROP TRIGGER IF EXISTS trg_event_reg_delete ON event_registrations;
CREATE TRIGGER trg_event_reg_delete
AFTER DELETE ON event_registrations
FOR EACH ROW EXECUTE FUNCTION public.update_event_registered_count_on_delete();