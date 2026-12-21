create table public.playbook_entries (
  entry_key text primary key check (entry_key ~ '^[a-z][a-z0-9_-]{0,79}$'),
  value text not null check (char_length(value) <= 150000),
  updated_at timestamptz not null default now()
);
alter table public.playbook_entries enable row level security;
revoke all on public.playbook_entries from public, anon, authenticated;
grant select, insert(entry_key,value), update(entry_key,value) on public.playbook_entries to anon;
create policy playbook_local_owner on public.playbook_entries for all to anon
using ((select encode(sha256(convert_to(current_setting('request.headers',true)::json->>'x-playbook-access','UTF8')),'hex'))='6e76352e963cbeb03883ace115079334cbc453f164af6061dce682e2f0be407c');
create function public.playbook_stamp() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end $$;
revoke execute on function public.playbook_stamp() from public, anon, authenticated;
create trigger playbook_stamp before update on public.playbook_entries for each row execute function public.playbook_stamp();
