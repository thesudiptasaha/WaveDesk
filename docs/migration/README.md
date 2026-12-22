# WaveDesk migration pack (for the future Rust / Django backend)

Written 22 Dec 2026. WaveDesk today = Next.js frontend + Supabase (Postgres, RLS, triggers, Realtime, Storage, Auth) + Vercel. The goal is a backend in Rust and/or Django. This folder is everything a developer (or a future Claude) needs to rebuild the backend without reading the whole code.

## Read in this order
1. `decisions-log.md` — why things are the way they are; working rules.
2. `feature-catalog.md` — every page and feature, who sees it, where the code is. This is the acceptance checklist.
3. `business-rules.md` — statuses, who may do what, permissions, roles, calculations, DB-trigger rules, reports, time zone. **The most important file.**
4. `api-contract.md` — every call the browser makes today and the proposed REST/WebSocket endpoint; migration order and risks.
5. `data-model.md` — exact database structure, GENERATED from the live export of 22 Dec 2026 (`live/live-schema-public.json`): 20 tables with columns, constraints, indexes, row rules, triggers, all function names and the realtime tables. Function source text is in the JSON. Storage buckets (avatars, documents) and their policies are at the end of the file.
6. `docs/architecture-django-transition.md` — Django/Rust architecture reasoning.
7. Source of truth in code: `lib/core.js` (rules), `utils/constants.js`, `utils/features.js`, `services/*` (all data access), `sql/*.sql` (every database change, each marked "already run live").

## Pending (needs the owner once)
The base tables were created before the `sql/` folder existed, so no file replays the whole database. To capture the exact live structure the owner runs the two queries in `tools/export-live-schema.sql` in the Supabase SQL Editor (read-only) and saves the results as `docs/migration/live/live-schema-public.json` and `live-schema-storage.json`. After that `data-model.md` is generated from those files (tables, columns, constraints, indexes, triggers, policies, functions source, enums, realtime tables, storage buckets).

## Tests that already describe behaviour
`tests/n*.mjs` (pure-logic tests, run with `node tests/<file>`): sidebar, post table, setup tabs, Dhaka clock, production table, crew notices etc. They are good seeds for the new backend's rule tests.

## Summary in Bengali (সংক্ষেপে)
এই ফোল্ডারে ওয়েভডেস্কের পুরো নিয়ম, ফিচার, API কল ও সিদ্ধান্ত লেখা আছে, যাতে পরে রাস্ট বা জ্যাংগোতে ব্যাকএন্ড বানানো যায়। সবচেয়ে জরুরি ফাইল `business-rules.md`। ডেটাবেসের নিখুঁত কাঠামোর জন্য মালিককে একবার `tools/export-live-schema.sql` চালিয়ে ফলাফল দুটি JSON ফাইলে দিতে হবে।
