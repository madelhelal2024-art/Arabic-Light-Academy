-- DRAFT: review and test on isolated Supabase project before applying.
-- No credentials or real learner records. All client writes denied by default.
begin;
create extension if not exists btree_gist;
create schema if not exists ala_private;
revoke all on schema ala_private from public;
grant usage on schema ala_private to authenticated;

create type public.ala_role as enum ('student','instructor','admin');
create type public.ala_content_state as enum ('draft','published','archived');
create type public.ala_enrollment_state as enum ('active','withdrawn','completed');
create type public.ala_session_state as enum ('scheduled','completed','cancelled');
create type public.ala_attendance_state as enum ('present','absent','excused');

create table public.ala_profiles (
 id uuid primary key references auth.users(id) on delete restrict,
 display_name text not null check(length(display_name) between 1 and 120),
 role public.ala_role not null, enabled boolean not null default false,
 timezone text not null default 'UTC', created_at timestamptz not null default now()
);
create table public.ala_courses (
 id uuid primary key default gen_random_uuid(), title text not null,
 state public.ala_content_state not null default 'draft', created_at timestamptz not null default now()
);
create table public.ala_groups (
 id uuid primary key default gen_random_uuid(), course_id uuid not null references public.ala_courses,
 title text not null, active boolean not null default true, unique(id,course_id)
);
create table public.ala_instructor_assignments (
 group_id uuid not null references public.ala_groups, instructor_id uuid not null references public.ala_profiles,
 can_publish boolean not null default false, active boolean not null default true, primary key(group_id,instructor_id)
);
create table public.ala_enrollments (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.ala_groups,
 student_id uuid not null references public.ala_profiles, state public.ala_enrollment_state not null default 'active',
 started_at timestamptz not null default now(), ended_at timestamptz, unique(id,group_id,student_id),
 check((state='active' and ended_at is null) or (state<>'active' and ended_at is not null))
);
create unique index ala_one_active_enrollment on public.ala_enrollments(group_id,student_id) where state='active';
create table public.ala_modules (
 id uuid primary key default gen_random_uuid(), course_id uuid not null references public.ala_courses,
 title text not null, position int not null check(position>=0), unique(course_id,position), unique(id,course_id)
);
create table public.ala_lessons (
 id uuid primary key default gen_random_uuid(), course_id uuid not null, module_id uuid not null,
 title text not null, content text not null default '', position int not null check(position>=0),
 state public.ala_content_state not null default 'draft', foreign key(module_id,course_id) references public.ala_modules(id,course_id), unique(module_id,position)
);
create table public.ala_sessions (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.ala_groups,
 instructor_id uuid not null references public.ala_profiles, title text not null,
 starts_at timestamptz not null, ends_at timestamptz not null, meeting_url text,
 state public.ala_session_state not null default 'scheduled', updated_at timestamptz not null default now(),
 check(ends_at>starts_at), check(meeting_url is null or meeting_url ~ '^https://'),
 foreign key(group_id,instructor_id) references public.ala_instructor_assignments(group_id,instructor_id),
 exclude using gist (instructor_id with =, tstzrange(starts_at,ends_at,'[)') with &&) where (state<>'cancelled')
);
create table public.ala_attendance (
 session_id uuid not null references public.ala_sessions, student_id uuid not null references public.ala_profiles,
 state public.ala_attendance_state not null, updated_at timestamptz not null default now(), primary key(session_id,student_id)
);
create table public.ala_assignments (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.ala_groups,
 title text not null, instructions text not null default '', due_at timestamptz, allow_late boolean not null default false,
 max_score numeric(8,2) not null check(max_score>0), state public.ala_content_state not null default 'draft'
);
create table public.ala_submissions (
 id uuid primary key default gen_random_uuid(), assignment_id uuid not null references public.ala_assignments,
 student_id uuid not null references public.ala_profiles, attempt int not null check(attempt>0),
 answer text not null default '', submitted_at timestamptz not null default now(),
 late boolean not null default false, unique(assignment_id,student_id,attempt)
);
create table public.ala_feedback (
 submission_id uuid primary key references public.ala_submissions, reviewer_id uuid not null references public.ala_profiles,
 score numeric(8,2) check(score>=0), comment text not null default '', resubmit boolean not null default false,
 reviewed_at timestamptz not null default now()
);
create table public.ala_progress (
 student_id uuid not null references public.ala_profiles, lesson_id uuid not null references public.ala_lessons,
 completed_at timestamptz not null default now(), primary key(student_id,lesson_id)
);
create table public.ala_media_assets (
 id uuid primary key default gen_random_uuid(), lesson_id uuid references public.ala_lessons,
 submission_id uuid references public.ala_submissions, storage_path text not null unique,
 mime_type text not null, size_bytes bigint not null check(size_bytes>0), scan_state text not null default 'pending'
 check(scan_state in ('pending','clean','rejected')), check(num_nonnulls(lesson_id,submission_id)=1)
);
create table public.ala_notifications (
 id uuid primary key default gen_random_uuid(), recipient_id uuid not null references public.ala_profiles,
 event_key text not null, title text not null, target_id uuid, created_at timestamptz not null default now(),
 read_at timestamptz, unique(recipient_id,event_key)
);
create table public.ala_audit_events (
 id bigint generated always as identity primary key, actor_id uuid references public.ala_profiles,
 action text not null, entity_type text not null, entity_id text not null, occurred_at timestamptz not null default now(),
 details jsonb not null default '{}'::jsonb
);
create index ala_groups_course on public.ala_groups(course_id);
create index ala_enrollments_student on public.ala_enrollments(student_id,state,group_id);
create index ala_instructor_groups on public.ala_instructor_assignments(instructor_id,active,group_id);
create index ala_sessions_group on public.ala_sessions(group_id,starts_at);
create index ala_submissions_student on public.ala_submissions(student_id,assignment_id);

-- Narrow SECURITY DEFINER lookup helpers in a non-exposed schema avoid policy recursion.
-- The only identity source is auth.uid(); role and enabled are trusted DB fields.
create function ala_private.current_role() returns public.ala_role language sql stable security definer set search_path='' as $$
 select p.role from public.ala_profiles p where p.id=auth.uid() and p.enabled
 and (p.role<>'admin' or coalesce(auth.jwt()->>'aal','')='aal2')
$$;
create function ala_private.is_admin() returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce(ala_private.current_role()='admin',false)
$$;
create function ala_private.teaches_group(g uuid) returns boolean language sql stable security definer set search_path='' as $$
 select ala_private.current_role()='instructor' and exists(select 1 from public.ala_instructor_assignments a join public.ala_groups x on x.id=a.group_id where a.group_id=g and a.instructor_id=auth.uid() and a.active and x.active)
$$;
create function ala_private.enrolled_group(g uuid) returns boolean language sql stable security definer set search_path='' as $$
 select ala_private.current_role()='student' and exists(select 1 from public.ala_enrollments e join public.ala_groups x on x.id=e.group_id join public.ala_courses c on c.id=x.course_id where e.group_id=g and e.student_id=auth.uid() and e.state='active' and x.active and c.state='published')
$$;
create function ala_private.teaches_course(c uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.ala_groups g where g.course_id=c and ala_private.teaches_group(g.id))
$$;
create function ala_private.enrolled_course(c uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.ala_groups g where g.course_id=c and ala_private.enrolled_group(g.id))
$$;
create function ala_private.teaches_student(s uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.ala_enrollments e where e.student_id=s and e.state='active' and ala_private.teaches_group(e.group_id))
$$;
revoke all on all functions in schema ala_private from public,anon;
grant execute on all functions in schema ala_private to authenticated;
do $$ declare t text; begin
 foreach t in array array['profiles','courses','groups','instructor_assignments','enrollments','modules','lessons','sessions','attendance','assignments','submissions','feedback','progress','media_assets','notifications','audit_events']
 loop
 execute format('alter table public.%I enable row level security','ala_'||t);
 execute format('revoke all on public.%I from public,anon,authenticated','ala_'||t);
 end loop;
end $$;
-- Read-only first slice. Sessions with raw meeting URL and storage metadata remain server-only until safe RPCs.
grant select on public.ala_profiles,public.ala_courses,public.ala_groups,public.ala_instructor_assignments,public.ala_enrollments,public.ala_modules,public.ala_lessons,public.ala_attendance,public.ala_assignments,public.ala_submissions,public.ala_feedback,public.ala_progress,public.ala_notifications,public.ala_audit_events to authenticated;
create policy profiles_read on public.ala_profiles for select to authenticated using (ala_private.is_admin() or (id=auth.uid() and ala_private.current_role() is not null) or (role='student' and ala_private.teaches_student(id)));
create policy courses_read on public.ala_courses for select to authenticated using (ala_private.is_admin() or ala_private.teaches_course(id) or (state='published' and ala_private.enrolled_course(id)));
create policy groups_read on public.ala_groups for select to authenticated using (ala_private.is_admin() or ala_private.teaches_group(id) or ala_private.enrolled_group(id));
create policy instructor_assignments_read on public.ala_instructor_assignments for select to authenticated using (ala_private.is_admin() or (instructor_id=auth.uid() and ala_private.current_role()='instructor' and active));
create policy enrollments_read on public.ala_enrollments for select to authenticated using (ala_private.is_admin() or ala_private.teaches_group(group_id) or (student_id=auth.uid() and ala_private.current_role()='student'));
create policy modules_read on public.ala_modules for select to authenticated using (ala_private.is_admin() or ala_private.teaches_course(course_id) or ala_private.enrolled_course(course_id));
create policy lessons_read on public.ala_lessons for select to authenticated using (ala_private.is_admin() or ala_private.teaches_course(course_id) or (state='published' and ala_private.enrolled_course(course_id)));
create policy assignments_read on public.ala_assignments for select to authenticated using (ala_private.is_admin() or ala_private.teaches_group(group_id) or (state='published' and ala_private.enrolled_group(group_id)));
create policy submissions_read on public.ala_submissions for select to authenticated using (ala_private.is_admin() or (student_id=auth.uid() and ala_private.current_role()='student') or exists(select 1 from public.ala_assignments a where a.id=assignment_id and ala_private.teaches_group(a.group_id)));
create policy feedback_read on public.ala_feedback for select to authenticated using (exists(select 1 from public.ala_submissions s where s.id=submission_id));
create policy progress_read on public.ala_progress for select to authenticated using (ala_private.is_admin() or (student_id=auth.uid() and ala_private.current_role()='student') or (ala_private.teaches_student(student_id) and exists(select 1 from public.ala_lessons l join public.ala_groups g on g.course_id=l.course_id join public.ala_enrollments e on e.group_id=g.id where l.id=lesson_id and e.student_id=public.ala_progress.student_id and e.state='active' and ala_private.teaches_group(g.id))));
-- Attendance remains denied to clients until group/session access RPC is implemented.
create policy notifications_read on public.ala_notifications for select to authenticated using (recipient_id=auth.uid() and ala_private.current_role() is not null);
create policy audit_read on public.ala_audit_events for select to authenticated using (ala_private.is_admin());
commit;
