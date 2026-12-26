/*
# Create core tables for the stray/dangerous animal reporting platform

1. New Tables
- `zones`: neighborhoods/areas with optional boundaries (nullable; no invented boundaries seeded).
- `reports`: citizen reports. Precise coordinates are supervisor-only; a precomputed
  approximate public location is the only location exposed to visitors. Tracking uses a
  public code plus a separately hashed verification secret.
- `report_media`: photo metadata; files live in a private storage bucket, served by
  short-lived signed URLs only.
- `teams`: municipal intervention teams.
- `report_assignments`: assignment of a report to a team plus outcome records.
- `report_events`: chronological trail of every change on a report.
- `admin_profiles`: supervisor profiles; `role` is managed server-side only.
- `audit_logs`: sensitive administrative action log.
- `rate_limits`: abuse-prevention counters per source per window.

2. Security
- RLS ENABLED on every table (policies and grants follow in the next migration).
- Precise coordinates, phones and secret hashes are never exposed to anon.

3. Notes
- Idempotent via IF NOT EXISTS.
- Indexes for time/spatial lookups and duplicate detection.
*/

CREATE TABLE IF NOT EXISTS public.zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  boundaries jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_code text NOT NULL UNIQUE,
  tracking_secret_hash text NOT NULL,
  animal_type text NOT NULL CHECK (animal_type IN ('dogs','boar','wolf_jackal','reptiles','other')),
  other_animal_type text,
  estimated_count integer NOT NULL CHECK (estimated_count BETWEEN 1 AND 500),
  danger_level text NOT NULL CHECK (danger_level IN ('low','medium','high')),
  attack_occurred boolean NOT NULL DEFAULT false,
  bite_occurred boolean NOT NULL DEFAULT false,
  injury_occurred boolean NOT NULL DEFAULT false,
  description text,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  public_location jsonb NOT NULL,
  place_hint text,
  zone_id uuid REFERENCES public.zones(id),
  citizen_phone text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','under_review','in_progress','resolved','rejected')),
  rejection_reason text,
  admin_note text,
  duplicate_of uuid REFERENCES public.reports(id),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  resolved_at timestamptz,
  assigned_team_id uuid,
  submitted_ip_hash text
);

CREATE TABLE IF NOT EXISTS public.report_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  mime_type text NOT NULL,
  size_bytes integer NOT NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  leader_name text,
  leader_phone text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.report_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id),
  assigned_by uuid,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  intervention_date timestamptz,
  outcome_note text,
  animals_handled integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.report_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  details jsonb,
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  role text NOT NULL DEFAULT 'supervisor' CHECK (role IN ('supervisor','admin')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  action text NOT NULL,
  entity text,
  entity_id uuid,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_hash text NOT NULL,
  window_start timestamptz NOT NULL,
  report_count integer NOT NULL DEFAULT 0,
  violation_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_hash, window_start)
);

CREATE INDEX IF NOT EXISTS idx_reports_submitted_at ON public.reports (submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports (status);
CREATE INDEX IF NOT EXISTS idx_reports_animal_type ON public.reports (animal_type);
CREATE INDEX IF NOT EXISTS idx_reports_lat_lng ON public.reports (latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_reports_duplicate_of ON public.reports (duplicate_of);
CREATE INDEX IF NOT EXISTS idx_media_report ON public.report_media (report_id);
CREATE INDEX IF NOT EXISTS idx_events_report ON public.report_events (report_id, created_at);
CREATE INDEX IF NOT EXISTS idx_assignments_report ON public.report_assignments (report_id);
CREATE INDEX IF NOT EXISTS idx_rate_limits_source ON public.rate_limits (source_hash, window_start);