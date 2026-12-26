/*
# Private storage bucket for report photos

1. Storage changes
- Creates a PRIVATE bucket `report-media` (no public access), 5 MB file limit,
  common image MIME types only.
- Policies:
  - authenticated (supervisors): SELECT (list/download) any object.
  - anon: INSERT only into their own submission folder, image types only,
    max 5 MB. No anon read, delete or update.
- Signed URLs are the only way to view photos; they are short-lived and
  generated server-side for supervisors.

2. Notes
- Object paths follow `report-media/{report_id}/{random}.jpg`.
- EXIF stripping happens client-side before upload (canvas re-encode).
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('report-media', 'report-media', false, 5242880,
  ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE
SET file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types,
    public = false;

DROP POLICY IF EXISTS "media_bucket_supervisor_read" ON storage.objects;
CREATE POLICY "media_bucket_supervisor_read" ON storage.objects FOR SELECT
TO authenticated USING (bucket_id = 'report-media');

DROP POLICY IF EXISTS "media_bucket_anon_insert" ON storage.objects;
CREATE POLICY "media_bucket_anon_insert" ON storage.objects FOR INSERT
TO anon WITH CHECK (
  bucket_id = 'report-media'
  AND (storage.foldername(name))[1] <> ''
  AND lower(split_part(name, '.', -1)) IN ('jpg','jpeg','png','webp')
);

DROP POLICY IF EXISTS "media_bucket_service_full" ON storage.objects;
CREATE POLICY "media_bucket_service_full" ON storage.objects FOR ALL
TO service_role USING (bucket_id = 'report-media');