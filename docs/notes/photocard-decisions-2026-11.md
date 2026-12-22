# Photo Card decisions, 16-22 Nov 2026 (in date order; a later entry wins where they differ)

(Moved from the Claude Project into the repo on 22 Dec 2026. Built as N151-N162. The database record is `sql/2026-11-16_photocard_database.sql`; the card ID record is `sql/2026-11-22_photocard_content_id.sql`.)

## 16 Nov 2026 - first design
Replaces the older "Phase A/B, generated in browser" plan for the first version. Browser-side card generation stays a possible later phase.

### Type and where it lives
- Content type `PHOTO CARD`. Same `contents` table and the same content-ID system. The main rundown got a switch Videos | Photo Cards | All (replaced by the type tabs on 22 Dec 2026, N197).
- Photo Cards view: "my work" for designers, waiting list (Requested), filter by channel. Channel = page (no separate page concept).

### Pipeline
Draft -> Requested -> Designing -> In Review -> Approved (= Ready to Publish) -> Scheduled (optional) -> Published.
- Draft: writer picks channel + template and fills the template fields. "Submit to Design" is blocked until all required fields are filled.
- Requested: waiting list for designers. Designing: a designer presses "I'm taking it" (first come); a Manager can change it. In Review: designer presses "Made".
- Approved: by the requesting writer, or Manager / Owner / holders of "Approve Photo Cards". The designer cannot approve his own card.
- Correction: reviewer must write a reason; the card goes back to Designing with the same designer; corrections are counted.
- Approved shows both "Mark as Scheduled" and "Publish"; Scheduled shows one-click "Confirm Published". Publish rights = the video rule (Publisher role tick holders and Managers); an empty Publisher field is filled with the person who presses Publish.

### Permissions (ticks)
Request Photo Cards; Approve Photo Cards; Manage Photo Card Templates (Owner/Manager always). Designer = Graphic Designer role. For each new can_* tick remember: ACCESS_LIST, guard_team_members self-change list, team_members_external_rules (external people must not hold them), normalizeMember.

### Templates
Per channel: template number, name, list of fields, optional sample picture. Field types: short text, long text, image link, date. Optional max length per text field; required or not per field. "Date shown on the card" is just a date field. Field values are stored per card (JSON), so later template changes do not break old cards. Images are LINKS for now (http/https only).

### Tabs (no Post-production tab)
Left column: channel, publish time, template number, platforms, sponsors. Editorial: the information that goes on the card, ONE caption, sources, instructions for the designer. Production: designer name, folder where the finished card is, designer's notes. Publish: publisher, platforms, upload time, caption, hashtags, link to another content. QC & Audit and Credits as before. Finished card files stay on the shared drive, not in the app.

### Tracking and reports
Phase 1: store names and times at every step (requester + time, designer + time taken, Made time, approver + time, corrections, publisher, publish time and platform), all as Excel export columns. Phase 2 (later): a Photo Card report page (per day/period, per channel, per designer, per writer, average time request to publish).

## 18 Nov 2026 - workflow decisions (override 16 Nov)
- BREAKING is removed completely from the app: no toggle, no template flag, no badge, no pin, no "Skip review", no "Not approved" mark. Urgency is decided by people outside the app. (DB columns is_emergency / review_skipped stay but are unused.)
- REVIEW STAYS ("wrong things can go out"): Draft -> Requested -> Designing -> In Review -> Ready to Publish -> (Scheduled) -> Published. Hold/Drop stay Manager-only.
- Request form has no date/time field. scheduled_publish_time = creation moment; the real time is recorded at publish (went_live_at). Open cards (Requested..Scheduled) are pinned at the top of their channel from the request day until Published (not for future days); they obey channel, status and search filters. "Did it go out?" is off for ALL cards.
- Photo Card Desk got a section "Ready to publish" for Publisher-role holders and Managers.
- Step numbers: N156 remove Breaking + Desk "Ready to publish" + publish-check off; N157 form without time + open cards carried over; N158 real-time refresh (built as N159); then report page, card preview for approval (kept 7 days after Published/Dropped), in-app editor.

### Standing rule from 18 Nov
For every feature or idea he raises, Claude explains real-world use, problems, solutions and honest limits BEFORE any prompt or code.

### Report page (decided 18 Nov, not built)
Owner/Managers see the full report; designers only their own row (via My Work). Excel download (one sheet per section). "Requested" counted by request time; "published" and averages by real publish time. Limit: made_at is overwritten after each correction, so design time = taken -> LAST made.

### Idea 1: in-app photo card editor (paused)
Owner/Manager uploads PNG layers made in Photoshop and arranges the layer structure of a template; designers change text and picture on a canvas and export. Default Bengali font Noto Serif Bengali. Desktop: drag to move/scale the picture. Phone: Scale Up/Down and 4 arrow buttons in a console panel. Library: Konva (react-konva 19.x) preferred over Fabric.js; Polotno is commercial, Penpot is a separate design server, miniPaint has no templates, Photopea is not open source. Template data: canvas size, ordered layers (static PNG, image slot with clip/mask, text box with font/size/colour/align/box/auto-shrink/simple stroke+shadow, overlay PNG). Blend modes and Photoshop shadows must be baked into the PNG (Photoshop: File > Export > Layers to Files, untrimmed). Assets (fonts, layer PNGs) are permanent (own bucket). Fonts load with the FontFace API. Phases: E1 admin side, E2 canvas editor, E3 export with metadata and file naming, E4 preview upload + 7-day cleanup.

### Idea 2: card preview for approval + auto-delete
Do NOT store images in database rows; use Supabase Storage and keep only a path; compress in the browser (about 1080 px JPEG/WebP, ~150-300 KB). Supabase (Nov 2026): Free 1 GB, Pro 100 GB included then $0.0213/GB-month. Files MUST be deleted through the Storage API remove() (up to 1000 objects per call), not by deleting rows from storage.objects. Owner decision: keep previews 7 days (after Published or Dropped; unfinished cards are not deleted). A scheduled job (Vercel Cron or Supabase Edge Function) clears them. About 100 cards/day x 250 KB = 25 MB/day.

### Export, metadata, file name
72 PPI, sRGB, one-click download with ALL metadata embedded (title, description, author, keywords, template designer, card maker). File name = content ID. Honest notes: PPI is only a label; platforms re-compress and strip metadata, so metadata lives only in our archive copy; a browser canvas export has no metadata or ICC profile, so EXIF/XMP/IPTC and an sRGB profile must be injected by our own code or a small library; JPEG is the most widely searchable and accepted. Open: one file with full metadata or also a clean "post" copy; daily counter for names.

## 19 Nov 2026 - drawer layout and template tracking
- Drawer for cards: Production tab hidden for cards until the in-app canvas exists (then it returns as "Design"); no Production notes, no History & Workflow. Publish tab: remove the "Real upload time" strip (the side panel shows "Published at"); Card folder moves to the Publish tab; compact caption + hashtags with one "Copy caption + hashtags" button. Credits tab for cards: Requested by, Designed by, Approved by, Published by, Template by, plus the copyable credit line.
- Template tracking: a graphic designer sends a PSD; the owner renames the file and restructures layers. Every template needs two file names (source file name as received and current file name) plus the original designer's name. Only holders of the tick (label "Graphic Template Management", DB column can_manage_photo_templates) upload/update templates. The app stores names only, not PSD files.
- Editor readiness rules (from N157 on): card text lives ONLY in `contents.card_fields` keyed by stable template field keys; other facts stay where they are (title = slug_name, caption = post_caption, hashtags, content_uid, channel, graphic_designer, requested_by, card_source, template_id); time logic only through pure helpers in lib/core.js (isOpenCard, cardOpenDays, cardEffectiveTime, openCardInRange); scheduled_publish_time of a card = creation moment, real publish time = went_live_at. Future editor tables: card_fonts, card_layers, card_designs, an exports/preview record; export file name = content ID; storage cleanup through the Storage API.

## 21-22 Nov 2026 - editor status and card ID
- Card editor is PAUSED by the owner. Nothing is half-built: no E1 SQL was run, no bucket or column added. Resume from E1. Four E1 questions still await answers: jsonb `design` column + canvas size on photo_card_templates; WebP vs original PNG; text-box/photo-slot placement moved to E2; public-read `card-assets` bucket with org-scoped write via i_can_manage_photo_templates(), 8 MB per file. Meanwhile designers use Photoshop and paste the folder link in the Publish tab "Card folder".
- Built and tested: N159 real-time (5535f3e), N160 Templates page (d3aad53), N161 card drawer tidy (4d5f342), N162 card ID (8281f4b).
- Card content ID (SQL run live 22 Nov 2026): `WAVECARD-YYYYMMDD_0001` (creation day, Asia/Dhaka, own daily counter shared by all channels; counter key `card:<org>` in content_uid_counters). Videos keep `WAVECON-YYYYMMDD_0001`. Trigger assign_content_uid picks the prefix by content_type.
- Editor decisions: start with E1 (layer PNG upload, canvas size, layer order, text boxes, template design data, storage bucket), then E2 canvas (Design tab returns; desktop mouse + phone console), E3 export, E4 preview + 7-day cleanup. Library Konva. Layers: Owner/Manager and holders of the template tick upload and arrange; other designers only change editable layers (text, photo slot); locked layers (logo, frame) are fixed. Start with only the font Noto Serif Bengali (OFL); font upload later. Designer photos compressed in the browser to about 2000 px on the longest side, kept 7 days. Export: ONE JPEG with all metadata, sRGB, 72 PPI, file name = content ID (`WAVECARD-20261122_0001.jpg`); re-export keeps the same name. Storage cleanup via remove(), never SQL. Free plan 1 GB.
