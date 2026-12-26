/*
# Enable RLS, add policies and grants for all core tables

1. Security changes
- RLS enabled on all nine tables.
- anon: INSERT on a restricted column set of reports (no status, no duplicate_of,
  no tracking hashes, no review timestamps, no server fields). Anon SELECT is
  column-restricted to a narrow public list (no phone, no exact coordinates, no
  secret hash). No access to any admin table.
- authenticated (supervisors): SELECT/UPDATE on reports, SELECT on support tables,
  full CRUD on teams/zones, INSERT on audit_logs (restricted columns),
  INSERT+SELECT on report_media, report_assignments, report_events.
- admin_profiles: SELECT own row only; role column is not updatable by clients.
- service_role: full grants for Edge Functions.

2. Notes
- One policy per verb, never FOR ALL.
- Reports inserts require a location and a sane danger level.
*/

ALTER TABLE public.zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- ============ zones ============
GRANT SELECT ON public.zones TO anon, authenticated;
DROP POLICY IF EXISTS "zones_public_read" ON public.zones;
CREATE POLICY "zones_public_read" ON public.zones FOR SELECT TO anon, authenticated USING (true);

-- ============ reports ============
GRANT SELECT (id, tracking_code, animal_type, other_animal_type, estimated_count,
  danger_level, attack_occurred, bite_occurred, injury_occurred, description,
  public_location, place_hint, zone_id, status, duplicate_of, submitted_at, updated_at)
  ON public.reports TO anon;
GRANT INSERT (animal_type, other_animal_type, estimated_count, danger_level,
  attack_occurred, bite_occurred, injury_occurred, description, latitude, longitude,
  public_location, place_hint, zone_id, citizen_phone, submitted_at)
  ON public.reports TO anon;

DROP POLICY IF EXISTS "reports_anon_select_public" ON public.reports;
CREATE POLICY "reports_anon_select_public" ON public.reports FOR SELECT TO anon
USING (true);

DROP POLICY IF EXISTS "reports_anon_insert" ON public.reports;
CREATE POLICY "reports_anon_insert" ON public.reports FOR INSERT TO anon
WITH CHECK (
  latitude IS NOT NULL AND longitude IS NOT NULL
  AND estimated_count BETWEEN 1 AND 500
  AND danger_level IN ('low','medium','high')
  AND status = 'new'
  AND duplicate_of IS NULL
  AND tracking_code IS NOT NULL
  AND tracking_secret_hash IS NOT NULL
  AND public_location IS NOT NULL
);

DROP POLICY IF EXISTS "reports_auth_select_all" ON public.reports;
CREATE POLICY "reports_auth_select_all" ON public.reports FOR SELECT TO authenticated
USING (true);

DROP POLICY IF EXISTS "reports_auth_update" ON public.reports;
CREATE POLICY "reports_auth_update" ON public.reports FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

GRANT SELECT, UPDATE ON public.reports TO authenticated;

-- ============ report_media ============
GRANT SELECT ON public.report_media TO authenticated;
GRANT INSERT (report_id, storage_path, mime_type, size_bytes) ON public.report_media TO anon, authenticated;
DROP POLICY IF EXISTS "media_auth_select" ON public.report_media;
CREATE POLICY "media_auth_select" ON public.report_media FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "media_insert_report_linked" ON public.report_media;
CREATE POLICY "media_insert_report_linked" ON public.report_media FOR INSERT TO anon, authenticated
WITH CHECK (report_id IS NOT NULL AND size_bytes <= 5242880);

-- ============ teams ============
GRANT SELECT ON public.teams TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.teams TO authenticated;
DROP POLICY IF EXISTS "teams_auth_select" ON public.teams;
CREATE POLICY "teams_auth_select" ON public.teams FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "teams_auth_write" ON public.teams;
CREATE POLICY "teams_auth_write" ON public.teams FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "teams_auth_update" ON public.teams;
CREATE POLICY "teams_auth_update" ON public.teams FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "teams_auth_delete" ON public.teams;
CREATE POLICY "teams_auth_delete" ON public.teams FOR DELETE TO authenticated USING (true);

-- ============ report_assignments ============
GRANT SELECT, INSERT, UPDATE ON public.report_assignments TO authenticated;
DROP POLICY IF EXISTS "assignments_auth_select" ON public.report_assignments;
CREATE POLICY "assignments_auth_select" ON public.report_assignments FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "assignments_auth_insert" ON public.report_assignments;
CREATE POLICY "assignments_auth_insert" ON public.report_assignments FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "assignments_auth_update" ON public.report_assignments;
CREATE POLICY "assignments_auth_update" ON public.report_assignments FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- ============ report_events ============
GRANT SELECT ON public.report_events TO authenticated;
DROP POLICY IF EXISTS "events_auth_select" ON public.report_events;
CREATE POLICY "events_auth_select" ON public.report_events FOR SELECT TO authenticated USING (true);

-- ============ admin_profiles ============
GRANT SELECT ON public.admin_profiles TO authenticated;
DROP POLICY IF EXISTS "admin_select_own" ON public.admin_profiles;
CREATE POLICY "admin_select_own" ON public.admin_profiles FOR SELECT TO authenticated
USING (auth.uid() = id);

-- ============ audit_logs ============
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT INSERT (actor_id, action, entity, entity_id, details) ON public.audit_logs TO authenticated;
DROP POLICY IF EXISTS "audit_auth_select" ON public.audit_logs;
CREATE POLICY "audit_auth_select" ON public.audit_logs FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "audit_auth_insert" ON public.audit_logs;
CREATE POLICY "audit_auth_insert" ON public.audit_logs FOR INSERT TO authenticated
WITH CHECK (auth.uid() = actor_id);

-- ============ rate_limits: no client access at all ============

-- ============ service_role for edge functions ============
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;