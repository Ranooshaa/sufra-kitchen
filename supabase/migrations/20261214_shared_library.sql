-- Sufra Kitchen: share the recipe library between families
alter table households add column if not exists library_id uuid;
update households set library_id = id where library_id is null;

create or replace function public.in_my_library(h uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists(
    select 1 from members m join households mh on mh.id = m.household_id
    join households th on th.id = h
    where m.user_id = auth.uid() and coalesce(mh.library_id, mh.id) = coalesce(th.library_id, th.id));
$$;

create or replace function public.library_families() returns table(id uuid, name text, mine boolean) language sql stable security definer set search_path to 'public' as $$
  select th.id, th.name, exists(select 1 from members m2 where m2.household_id = th.id and m2.user_id = auth.uid())
  from households th
  where exists(select 1 from members m join households mh on mh.id = m.household_id
               where m.user_id = auth.uid() and coalesce(mh.library_id, mh.id) = coalesce(th.library_id, th.id))
  order by th.created_at;
$$;
revoke execute on function public.library_families() from anon;
revoke execute on function public.in_my_library(uuid) from anon;

drop policy if exists "library reads recipes" on recipes;
create policy "library reads recipes" on recipes for select using (in_my_library(household_id));
drop policy if exists "library reads photos" on photos;
create policy "library reads photos" on photos for select using (in_my_library(household_id));
drop policy if exists "owner renames household" on households;
create policy "owner renames household" on households for update using (is_owner(id)) with check (is_owner(id));
revoke update on households from authenticated;
grant update (name) on households to authenticated;

create or replace function public.set_library() returns trigger language plpgsql set search_path to 'public' as $$
begin if new.library_id is null then new.library_id := new.id; end if; return new; end $$;
drop trigger if exists households_library on households;
create trigger households_library before insert on households for each row execute function set_library();
