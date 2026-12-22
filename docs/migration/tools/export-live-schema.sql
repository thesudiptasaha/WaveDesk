-- ============================================================================
-- WaveDesk: export of the LIVE database structure (read-only, safe to run)
-- Purpose: so the documentation (and the later Django / Rust backend) is built from the real
-- database, not from memory. It reads ONLY structure (table and column names, functions, triggers,
-- row rules). It reads NO rows of data, NO passwords, NO keys.
--
-- How to use (Supabase > SQL Editor):
--   1) Paste QUERY 1, press Run. In the result there is ONE cell called "schema_json".
--      Click the cell, copy its whole content, save it as a text file named  live-schema-public.json
--   2) Paste QUERY 2, press Run. Same: save the cell as  live-schema-storage.json
--   3) Give both files to Claude (attach in chat, or put them in the repo folder docs/migration/live/).
-- Nothing in the database is changed by these queries.
-- ============================================================================

-- ======================= QUERY 1: the public schema ==========================
select jsonb_pretty(jsonb_build_object(
  'exported_at', now(),
  'tables', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'table', c.relname,
      'rls_enabled', c.relrowsecurity,
      'rls_forced', c.relforcerowsecurity,
      'columns', (
        select jsonb_agg(jsonb_build_object(
          'name', a.attname,
          'type', format_type(a.atttypid, a.atttypmod),
          'not_null', a.attnotnull,
          'default', pg_get_expr(d.adbin, d.adrelid),
          'identity', nullif(a.attidentity::text, ''),
          'generated', nullif(a.attgenerated::text, '')
        ) order by a.attnum)
        from pg_attribute a
        left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
        where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
      ),
      'constraints', (
        select coalesce(jsonb_agg(jsonb_build_object('name', k.conname, 'type', k.contype::text, 'definition', pg_get_constraintdef(k.oid)) order by k.conname), '[]'::jsonb)
        from pg_constraint k where k.conrelid = c.oid
      ),
      'indexes', (
        select coalesce(jsonb_agg(i.indexdef order by i.indexname), '[]'::jsonb)
        from pg_indexes i where i.schemaname = 'public' and i.tablename = c.relname
      ),
      'triggers', (
        select coalesce(jsonb_agg(pg_get_triggerdef(t.oid) order by t.tgname), '[]'::jsonb)
        from pg_trigger t where t.tgrelid = c.oid and not t.tgisinternal
      ),
      'policies', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'name', p.policyname, 'command', p.cmd, 'roles', p.roles, 'permissive', p.permissive,
          'using', p.qual, 'with_check', p.with_check) order by p.policyname), '[]'::jsonb)
        from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname
      )
    ) order by c.relname), '[]'::jsonb)
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  ),
  'views', (
    select coalesce(jsonb_agg(jsonb_build_object('view', v.viewname, 'definition', v.definition) order by v.viewname), '[]'::jsonb)
    from pg_views v where v.schemaname = 'public'
  ),
  'functions', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'name', p.proname,
      'arguments', pg_get_function_identity_arguments(p.oid),
      'returns', pg_get_function_result(p.oid),
      'security_definer', p.prosecdef,
      'source', pg_get_functiondef(p.oid)
    ) order by p.proname, pg_get_function_identity_arguments(p.oid)), '[]'::jsonb)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and not exists (select 1 from pg_depend dep where dep.objid = p.oid and dep.deptype = 'e')
  ),
  'enums', (
    select coalesce(jsonb_agg(jsonb_build_object('type', t.typname, 'values', (select jsonb_agg(e.enumlabel order by e.enumsortorder) from pg_enum e where e.enumtypid = t.oid)) order by t.typname), '[]'::jsonb)
    from pg_type t join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typtype = 'e'
  ),
  'sequences', (
    select coalesce(jsonb_agg(s.sequencename order by s.sequencename), '[]'::jsonb)
    from pg_sequences s where s.schemaname = 'public'
  ),
  'extensions', (
    select coalesce(jsonb_agg(e.extname order by e.extname), '[]'::jsonb) from pg_extension e
  ),
  'realtime_tables', (
    select coalesce(jsonb_agg(pt.schemaname || '.' || pt.tablename order by pt.tablename), '[]'::jsonb)
    from pg_publication_tables pt where pt.pubname = 'supabase_realtime'
  )
)) as schema_json;

-- ================== QUERY 2: storage buckets and their row rules =============
select jsonb_pretty(jsonb_build_object(
  'buckets', (
    select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'public', b.public, 'file_size_limit', b.file_size_limit, 'allowed_mime_types', b.allowed_mime_types) order by b.id), '[]'::jsonb)
    from storage.buckets b
  ),
  'storage_policies', (
    select coalesce(jsonb_agg(jsonb_build_object('name', p.policyname, 'command', p.cmd, 'roles', p.roles, 'using', p.qual, 'with_check', p.with_check) order by p.policyname), '[]'::jsonb)
    from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects'
  )
)) as storage_json;
