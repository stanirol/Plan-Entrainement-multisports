-- Multisport : stockage privé des plans par compte.
-- À exécuter une seule fois dans Supabase > SQL Editor > New query.
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nom text not null default 'Mon plan',
  date_course date,
  parametres jsonb not null default '{}'::jsonb,
  plan jsonb not null default '[]'::jsonb,
  journal jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists plans_user_updated_idx
  on public.plans (user_id, updated_at desc);

alter table public.plans enable row level security;
grant select, insert, update, delete on public.plans to authenticated;

-- Les comptes ne peuvent accéder qu'à leurs propres plans.
drop policy if exists "Lire ses plans" on public.plans;
create policy "Lire ses plans" on public.plans
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Créer ses plans" on public.plans;
create policy "Créer ses plans" on public.plans
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Modifier ses plans" on public.plans;
create policy "Modifier ses plans" on public.plans
  for update to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Supprimer ses plans" on public.plans;
create policy "Supprimer ses plans" on public.plans
  for delete to authenticated using (auth.uid() = user_id);
