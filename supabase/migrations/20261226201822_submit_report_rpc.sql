/*
# Server-side report submission RPC + citizen tracking lookup

1. New Functions
- `public.submit_report(...)`: SECURITY DEFINER, callable by anon only.
  Performs server-side validation, hourly abuse-rate limiting, generates the
  public tracking code plus a separate verification secret (returned once),
  computes an approximate public location (coordinates rounded to 2 decimals,
  roughly 1.1 km precision), and inserts the report. Returns tracking info or
  a stable error key - never internal database details.
- `public.track_report(p_tracking_code, p_secret)`: SECURITY DEFINER, callable
  by anon only. Verifies the secret against the stored hash and returns only
  citizen-safe tracking fields (status, dates, admin note). No phone, no exact
  coordinates, no internal ids.

2. Security changes
- EXECUTE granted to anon on both functions; revoked from PUBLIC.
- rate_limits table is only touched inside these SECURITY DEFINER functions;
  clients have no grants on it.
- A fixed application pepper is combined with the secret before hashing so a
  leaked database dump does not immediately expose tracking secrets.

3. Notes
- Abuse limit: 3 reports per source per rolling hour window row.
- The secret is generated server-side so the client never controls it.
*/

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.submit_report(
  p_animal_type text,
  p_other_animal_type text,
  p_estimated_count integer,
  p_danger_level text,
  p_attack boolean,
  p_bite boolean,
  p_injury boolean,
  p_description text,
  p_latitude double precision,
  p_longitude double precision,
  p_place_hint text,
  p_zone_id uuid,
  p_phone text,
  p_source_hash text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_report_id uuid;
  v_tracking_code text;
  v_secret text;
  v_secret_hash text;
  v_window_start timestamptz;
  v_existing integer;
BEGIN
  -- server-side validation
  IF p_animal_type IS NULL OR p_animal_type NOT IN ('dogs','boar','wolf_jackal','reptiles','other') THEN
    RETURN jsonb_build_object('error', 'invalid_animal_type');
  END IF;
  IF p_animal_type = 'other' AND (p_other_animal_type IS NULL OR btrim(p_other_animal_type) = '') THEN
    RETURN jsonb_build_object('error', 'missing_other_type');
  END IF;
  IF p_estimated_count IS NULL OR p_estimated_count < 1 OR p_estimated_count > 500 THEN
    RETURN jsonb_build_object('error', 'invalid_count');
  END IF;
  IF p_danger_level NOT IN ('low','medium','high') THEN
    RETURN jsonb_build_object('error', 'invalid_danger_level');
  END IF;
  IF p_latitude IS NULL OR p_longitude IS NULL
     OR p_latitude < 20 OR p_latitude > 40 OR p_longitude < -12 OR p_longitude > 12 THEN
    RETURN jsonb_build_object('error', 'invalid_location');
  END IF;

  -- abuse prevention: max 3 reports per source per hour window
  v_window_start := date_trunc('hour', now());
  SELECT report_count INTO v_existing
  FROM public.rate_limits
  WHERE source_hash = coalesce(p_source_hash, 'unknown')
    AND window_start = v_window_start;

  IF v_existing IS NOT NULL AND v_existing >= 3 THEN
    RETURN jsonb_build_object('error', 'rate_limited');
  END IF;

  INSERT INTO public.rate_limits (source_hash, window_start, report_count)
  VALUES (coalesce(p_source_hash, 'unknown'), v_window_start, 1)
  ON CONFLICT (source_hash, window_start)
  DO UPDATE SET report_count = public.rate_limits.report_count + 1;

  -- generate tracking credentials server-side
  v_tracking_code := upper(substring(encode(gen_random_bytes(8), 'hex') from 1 for 6)) || '-' ||
                     upper(substring(encode(gen_random_bytes(8), 'hex') from 1 for 6));
  v_secret := substring(encode(gen_random_bytes(24), 'hex') from 1 for 32);
  v_secret_hash := encode(digest(v_secret || 'iqqli-municipality-pepper', 'sha256'), 'hex');

  INSERT INTO public.reports (
    tracking_code, tracking_secret_hash, animal_type, other_animal_type,
    estimated_count, danger_level, attack_occurred, bite_occurred,
    injury_occurred, description, latitude, longitude, public_location,
    place_hint, zone_id, citizen_phone
  ) VALUES (
    v_tracking_code, v_secret_hash, p_animal_type, p_other_animal_type,
    p_estimated_count, p_danger_level, coalesce(p_attack, false), coalesce(p_bite, false),
    coalesce(p_injury, false), left(p_description, 2000), p_latitude, p_longitude,
    jsonb_build_object('lat', round(p_latitude::numeric, 2), 'lng', round(p_longitude::numeric, 2)),
    left(p_place_hint, 300), p_zone_id, left(p_phone, 20)
  ) RETURNING id INTO v_report_id;

  INSERT INTO public.report_events (report_id, event_type, details)
  VALUES (v_report_id, 'submitted', jsonb_build_object('source', 'citizen_form'));

  RETURN jsonb_build_object(
    'ok', true,
    'tracking_code', v_tracking_code,
    'tracking_secret', v_secret,
    'submitted_at', now()
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.track_report(
  p_tracking_code text,
  p_secret text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_report public.reports%ROWTYPE;
  v_expected text;
BEGIN
  IF p_tracking_code IS NULL OR p_secret IS NULL THEN
    RETURN jsonb_build_object('error', 'not_found');
  END IF;

  v_expected := encode(digest(p_secret || 'iqqli-municipality-pepper', 'sha256'), 'hex');

  SELECT * INTO v_report
  FROM public.reports
  WHERE tracking_code = upper(btrim(p_tracking_code))
    AND tracking_secret_hash = v_expected;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'not_found');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'tracking_code', v_report.tracking_code,
    'animal_type', v_report.animal_type,
    'other_animal_type', v_report.other_animal_type,
    'danger_level', v_report.danger_level,
    'status', v_report.status,
    'place_hint', v_report.place_hint,
    'public_location', v_report.public_location,
    'admin_note', v_report.admin_note,
    'submitted_at', v_report.submitted_at,
    'updated_at', v_report.updated_at
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.submit_report(text, text, integer, text, boolean, boolean, boolean, text, double precision, double precision, text, uuid, text, text) FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_report(text, text, integer, text, boolean, boolean, boolean, text, double precision, double precision, text, uuid, text, text) TO anon;

REVOKE EXECUTE ON FUNCTION public.track_report(text, text) FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.track_report(text, text) TO anon;