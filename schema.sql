create table public.kanban_workspace (
 id integer primary key check (id=1),
 data jsonb not null check (jsonb_typeof(data->'boards')='array' and jsonb_array_length(data->'boards')>0),
 revision uuid not null default gen_random_uuid(),
 updated_at timestamptz not null default now()
);
alter table public.kanban_workspace enable row level security;
revoke all on public.kanban_workspace from public, anon, authenticated;
grant select, update(data,revision) on public.kanban_workspace to anon;
create policy kanban_owner on public.kanban_workspace for all to anon
using ((select encode(sha256(convert_to(current_setting('request.headers',true)::json->>'x-kanban-access','UTF8')),'hex'))='6e76352e963cbeb03883ace115079334cbc453f164af6061dce682e2f0be407c');
create function public.kanban_stamp() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end $$;
revoke execute on function public.kanban_stamp() from public, anon, authenticated;
create trigger kanban_stamp before update on public.kanban_workspace for each row execute function public.kanban_stamp();
alter table public.kanban_workspace add column members jsonb not null default '[{"id":"u1","name":"Owner","color":"#6C5CE7"}]';
insert into public.kanban_workspace(id,data) values(1,'{"theme":"light","me":"u1","activeBoardId":"b_1","boards":[{"id":"b_1","name":"My board","published":false,"tasks":[],"activity":[],"columns":[{"id":"c_1","title":"To Do"},{"id":"c_2","title":"In Progress"},{"id":"c_3","title":"Done"}]}]}');
