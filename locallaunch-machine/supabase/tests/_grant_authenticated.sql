-- Run AFTER supabase/migrations/0001_init.sql against the test database —
-- grants the stub "authenticated" role table access on the now-existing
-- public schema tables, matching what Supabase grants its real
-- "authenticated" role. RLS policies still govern which ROWS are visible;
-- this only grants the ability to attempt the operation at all.
grant select, insert, update, delete on all tables in schema public to authenticated;
