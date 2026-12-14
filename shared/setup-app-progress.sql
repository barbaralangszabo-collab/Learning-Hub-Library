-- Piece of Cake Learning Hub – app progress and "My difficult words"
-- Run this once in Supabase: SQL Editor → New query → paste everything → Run.
-- It only ADDS two tables and five functions; nothing that already exists is changed.
-- Safe to run again.

do $$
declare id_type text;
begin
  select format_type(a.atttypid, a.atttypmod) into id_type
  from pg_attribute a
  where a.attrelid = 'public.students'::regclass and a.attname = 'id';

  execute format($f$
    create table if not exists public.app_progress (
      student_id  %s not null references public.students(id) on delete cascade,
      app         text not null,
      unit        text not null,
      app_title   text,
      unit_title  text,
      app_url     text,
      units_total int,
      score       int,
      total       int,
      done        boolean not null default false,
      updated_at  timestamptz not null default now(),
      primary key (student_id, app, unit)
    )$f$, id_type);

  execute format($f$
    create table if not exists public.difficult_words (
      student_id  %s not null references public.students(id) on delete cascade,
      word        text not null,
      meaning     text,
      example     text,
      app         text,
      app_title   text,
      created_at  timestamptz not null default now(),
      primary key (student_id, word)
    )$f$, id_type);
end $$;

alter table public.app_progress    enable row level security;
alter table public.difficult_words enable row level security;

-- the teacher can read everything (student view in the hub); students only go through the functions below
drop policy if exists app_progress_teacher_read on public.app_progress;
create policy app_progress_teacher_read on public.app_progress for select using (public.is_teacher());
drop policy if exists difficult_words_teacher_read on public.difficult_words;
create policy difficult_words_teacher_read on public.difficult_words for select using (public.is_teacher());

-- a student is identified by the secret token in their personal hub link
create or replace function public.lh_progress_save(
  p_token text, p_app text, p_unit text, p_app_title text, p_unit_title text,
  p_app_url text, p_units_total int, p_score int, p_total int, p_done boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_sid public.students.id%type;
begin
  select id into v_sid from public.students where token::text = p_token;
  if v_sid is null or coalesce(p_app,'') = '' or coalesce(p_unit,'') = '' then return; end if;
  insert into public.app_progress as ap (student_id, app, unit, app_title, unit_title, app_url, units_total, score, total, done, updated_at)
  values (v_sid, left(p_app,120), left(p_unit,120), left(p_app_title,200), left(p_unit_title,200), left(p_app_url,300),
          p_units_total, p_score, p_total, coalesce(p_done,false), now())
  on conflict (student_id, app, unit) do update set
    app_title   = coalesce(excluded.app_title, ap.app_title),
    unit_title  = coalesce(excluded.unit_title, ap.unit_title),
    app_url     = coalesce(excluded.app_url, ap.app_url),
    units_total = coalesce(excluded.units_total, ap.units_total),
    score       = greatest(coalesce(ap.score,0), coalesce(excluded.score,0)),
    total       = coalesce(excluded.total, ap.total),
    done        = ap.done or excluded.done,
    updated_at  = now();
end $$;

create or replace function public.lh_progress_get(p_token text)
returns json language sql security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
           'app', ap.app, 'unit', ap.unit, 'app_title', ap.app_title, 'unit_title', ap.unit_title,
           'app_url', ap.app_url, 'units_total', ap.units_total, 'score', ap.score, 'total', ap.total,
           'done', ap.done, 'updated_at', ap.updated_at) order by ap.updated_at desc), '[]'::json)
  from public.app_progress ap join public.students s on s.id = ap.student_id
  where s.token::text = p_token;
$$;

create or replace function public.lh_words_add(
  p_token text, p_word text, p_meaning text, p_example text, p_app text, p_app_title text)
returns void language plpgsql security definer set search_path = public as $$
declare v_sid public.students.id%type;
begin
  select id into v_sid from public.students where token::text = p_token;
  if v_sid is null or coalesce(trim(p_word),'') = '' then return; end if;
  if (select count(*) from public.difficult_words where student_id = v_sid) >= 1000 then return; end if;
  insert into public.difficult_words (student_id, word, meaning, example, app, app_title)
  values (v_sid, left(trim(p_word),120), left(p_meaning,400), left(p_example,400), left(p_app,120), left(p_app_title,200))
  on conflict (student_id, word) do update set
    meaning = coalesce(excluded.meaning, difficult_words.meaning),
    example = coalesce(excluded.example, difficult_words.example),
    app = excluded.app, app_title = excluded.app_title;
end $$;

create or replace function public.lh_words_remove(p_token text, p_word text)
returns void language sql security definer set search_path = public as $$
  delete from public.difficult_words dw using public.students s
  where s.id = dw.student_id and s.token::text = p_token and dw.word = p_word;
$$;

create or replace function public.lh_words_get(p_token text)
returns json language sql security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
           'word', dw.word, 'meaning', dw.meaning, 'example', dw.example,
           'app', dw.app, 'app_title', dw.app_title, 'created_at', dw.created_at) order by dw.created_at desc), '[]'::json)
  from public.difficult_words dw join public.students s on s.id = dw.student_id
  where s.token::text = p_token;
$$;

grant execute on function public.lh_progress_save(text,text,text,text,text,text,int,int,int,boolean) to anon, authenticated;
grant execute on function public.lh_progress_get(text) to anon, authenticated;
grant execute on function public.lh_words_add(text,text,text,text,text,text) to anon, authenticated;
grant execute on function public.lh_words_remove(text,text) to anon, authenticated;
grant execute on function public.lh_words_get(text) to anon, authenticated;
