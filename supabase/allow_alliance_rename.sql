grant update(name) on table public.alliances to authenticated;
create policy "Members can rename their own alliance" on public.alliances
for update to authenticated
using (exists(select 1 from public.alliance_members m where m.alliance_id=alliances.id and m.user_id=(select auth.uid())))
with check (exists(select 1 from public.alliance_members m where m.alliance_id=alliances.id and m.user_id=(select auth.uid())));