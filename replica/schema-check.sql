-- schema-check.sql - proves the constraints in schema.sql actually fire.
-- Run against a database that already has schema.sql applied:
--   psql -U postgres -d lektor -v ON_ERROR_STOP=1 -f replica/schema-check.sql

create or replace function expect_fail(label text, stmt text) returns text
language plpgsql as $$
declare ok boolean := false; msg text;
begin
  begin
    execute stmt;
  exception when others then
    ok := true; msg := SQLERRM;
  end;
  if ok then return 'PASS rejected  ' || label || '  (' || msg || ')'; end if;
  return 'FAIL ACCEPTED  ' || label || '  (statement should have failed)';
end $$;

insert into users (email, password_hash, full_name) values ('fixture@example.com', 'x', 'Fixture');
insert into items (type, cefr, difficulty, payload) values ('read_and_select', 'B1', 3, '{}'::jsonb);
insert into attempts (user_id) select id from users where email = 'fixture@example.com';
insert into attempt_items (attempt_id, item_id, position, difficulty_served)
  select a.id, i.id, 1, 3 from attempts a, items i;

select 'PASS inserted  fixtures' as result
union all select '---- scoring arithmetic ----'
union all select expect_fail('overall not the rounded mean',
  $q$insert into scores (attempt_id, overall, reading, writing, speaking, listening, literacy, comprehension, conversation, production, model, prompt_version)
     select id, 105, 105, 110, 100, 115, 108, 110, 108, 105, 'deepseek', 'v1' from attempts$q$)
union all select expect_fail('literacy not read+write over 2',
  $q$insert into scores (attempt_id, overall, reading, writing, speaking, listening, literacy, comprehension, conversation, production, model, prompt_version)
     select id, 110, 105, 110, 100, 115, 100, 110, 108, 105, 'deepseek', 'v1' from attempts$q$)
union all select expect_fail('score outside 10-160',
  $q$insert into scores (attempt_id, overall, reading, writing, speaking, listening, literacy, comprehension, conversation, production, model, prompt_version)
     select id, 110, 5, 110, 100, 115, 108, 60, 108, 105, 'deepseek', 'v1' from attempts$q$)
union all select '---- attempt integrity ----'
union all select expect_fail('two items in one position',
  $q$insert into attempt_items (attempt_id, item_id, position, difficulty_served) select a.id, i.id, 1, 4 from attempts a, items i$q$)
union all select expect_fail('difficulty out of range',
  $q$insert into attempt_items (attempt_id, item_id, position, difficulty_served) select a.id, i.id, 2, 9 from attempts a, items i$q$)
union all select expect_fail('submitted before started',
  $q$update attempts set submitted_at = started_at - interval '1 hour'$q$)
union all select expect_fail('published item with no time',
  $q$update items set status = 'published'$q$)
union all select '---- sharing ----'
union all select expect_fail('slug with a space',
  $q$insert into shares (attempt_id, slug) select id, 'BAD SLUG' from attempts$q$)
union all select expect_fail('same attempt shared twice',
  $q$insert into shares (attempt_id, slug) select id, 'abcdef123456' from attempts; insert into shares (attempt_id, slug) select id, 'abcdef654321' from attempts$q$)
union all select '---- the happy path ----'
union all select '---- the happy path ----';
insert into scores (attempt_id, overall, reading, writing, speaking, listening, literacy, comprehension, conversation, production, model, prompt_version)
  select id, 110, 105, 110, 100, 115, 108, 110, 108, 105, 'deepseek', 'v1' from attempts;
select 'PASS accepted  valid score (overall 110 = round(mean 107.5 / 5) * 5)' as result;
