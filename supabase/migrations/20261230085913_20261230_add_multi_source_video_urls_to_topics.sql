/*
# Add Bunny.net, Vimeo, and YouTube video columns to topics

1. Modified Tables
- `topics`: three new optional text columns, all nullable, so a topic can carry
  any one, two, or all three video sources (or none):
  - `bunny_url` — Bunny.net Stream embed URL (`https://iframe.mediadelivery.net/embed/...`),
    a direct video URL, or the raw `<iframe>` embed snippet pasted by the admin
    (the app extracts the `src` automatically).
  - `vimeo_url` — Vimeo watch URL (`https://vimeo.com/...`) or embed URL
    (`https://player.vimeo.com/video/...`).
  - `youtube_url` — YouTube URL (`https://youtu.be/...`, `https://www.youtube.com/watch?v=...`)
    or embed URL.
2. Security
- No RLS changes: the columns inherit the table's existing row level security
  policies. Grants are re-asserted for the roles already using the table so the
  Data API can read and write the new columns.
3. Notes
- The existing `video_url` column is untouched and keeps working as a fallback.
- Fully idempotent: safe to re-run.
*/

ALTER TABLE topics ADD COLUMN IF NOT EXISTS bunny_url text;
ALTER TABLE topics ADD COLUMN IF NOT EXISTS vimeo_url text;
ALTER TABLE topics ADD COLUMN IF NOT EXISTS youtube_url text;

GRANT SELECT, INSERT, UPDATE, DELETE ON topics TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON topics TO service_role;
