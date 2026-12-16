-- Replace the marker with base64 of the private converter output. Never check in the rendered statement.
-- Lock the same revision as academy_commit. Fail closed on identity conflicts or retries.
do $import$
declare
  batch jsonb := convert_from(decode('__BASE64_JSON__','base64'),'UTF8')::jsonb;
  owner_id uuid;
  stamp timestamptz := now();
  last_position int;
begin
  select id into strict owner_id from public.academy_profiles where role='admin' and enabled;
  update academy_private.version set revision=revision+1 where id;
  if not found then raise exception 'Missing academy revision'; end if;
  if jsonb_array_length(batch)=0 or exists (
    select 1 from jsonb_array_elements(batch) v
    where not (v->>'kind' in ('course','quiz') and v->>'status'='Draft'
      or v->>'kind'='lesson' and v->>'status' in ('Draft','Published')
      or v->>'kind'='quiz-key' and v->>'status'='Private')
    or (v->>'kind'<>'course' and not exists (
      select 1 from jsonb_array_elements(batch) c where c->>'kind'='course' and c->>'id'=v->>'course'))
  ) then raise exception 'Invalid draft batch'; end if;
  select coalesce(max(position),0) into last_position from public.academy_records;
  insert into public.academy_records(id,kind,data,position)
  select (v->>'id')::uuid,v->>'kind',v || jsonb_build_object('author',owner_id,'created',stamp,'updated',stamp,'origin','arabiclightacademy.com'), last_position+n
  from jsonb_array_elements(batch) with ordinality a(v,n);
end $import$;
