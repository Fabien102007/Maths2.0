-- Mathevo — schéma Supabase initial.
-- À exécuter dans Supabase SQL Editor avant d'activer la synchronisation.
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_progress enable row level security;
drop policy if exists "Users can read their own progress" on public.user_progress;
drop policy if exists "Users can insert their own progress" on public.user_progress;
drop policy if exists "Users can update their own progress" on public.user_progress;
drop policy if exists "Users read their own progress" on public.user_progress;
create policy "Users read their own progress" on public.user_progress for select using (auth.uid() = user_id);
drop policy if exists "Users insert their own progress" on public.user_progress;
create policy "Users insert their own progress" on public.user_progress for insert with check (auth.uid() = user_id);
drop policy if exists "Users update their own progress" on public.user_progress;
create policy "Users update their own progress" on public.user_progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.user_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status text not null default 'inactive',
  price_id text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.user_subscriptions enable row level security;
drop policy if exists "Users read their own subscription" on public.user_subscriptions;
create policy "Users read their own subscription" on public.user_subscriptions for select using (auth.uid() = user_id);
-- Personne ne peut s'attribuer Premium depuis le navigateur : seul le serveur (service role) écrit ici.
revoke insert, update, delete, truncate on public.user_subscriptions from anon, authenticated;

create table if not exists public.beta_feedback (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  category text not null,
  rating integer check (rating between 1 and 5),
  message text not null,
  created_at timestamptz not null default now()
);
alter table public.beta_feedback enable row level security;
-- Les retours sont insérés par le Worker avec la clé service role, jamais depuis le navigateur.

-- Quota des messages gratuits du tuteur IA.
-- La table et les fonctions ne sont accessibles qu'au serveur (clé service role) :
-- sans cela, un élève pourrait remettre son compteur à zéro depuis le navigateur.
create table if not exists public.ai_message_usage (
  user_id uuid primary key references auth.users(id) on delete cascade,
  messages_used integer not null default 0 check (messages_used >= 0),
  updated_at timestamptz not null default now()
);
alter table public.ai_message_usage enable row level security;
revoke all on public.ai_message_usage from anon, authenticated;

-- Réserve un message de façon atomique. Renvoie le nombre de messages utilisés après réservation,
-- ou NULL si le quota (20 par défaut, à garder identique à FREE_MESSAGES dans worker.js) est atteint.
create or replace function public.reserve_ai_message(p_user_id uuid, p_limit integer default 20)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into public.ai_message_usage (user_id, messages_used)
  values (p_user_id, 0)
  on conflict (user_id) do nothing;

  update public.ai_message_usage
     set messages_used = messages_used + 1, updated_at = now()
   where user_id = p_user_id and messages_used < p_limit
  returning messages_used into v_count;

  return v_count; -- NULL si aucune ligne mise à jour : quota épuisé
end;
$$;

-- Restitue un message réservé quand l'appel à l'IA a échoué (jamais en dessous de zéro).
create or replace function public.release_ai_message(p_user_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.ai_message_usage
     set messages_used = greatest(messages_used - 1, 0), updated_at = now()
   where user_id = p_user_id;
$$;

-- Réservé au serveur : ni anon ni authenticated ne peuvent appeler ces fonctions.
revoke all on function public.reserve_ai_message(uuid, integer) from public, anon, authenticated;
revoke all on function public.release_ai_message(uuid) from public, anon, authenticated;
grant execute on function public.reserve_ai_message(uuid, integer) to service_role;
grant execute on function public.release_ai_message(uuid) to service_role;
grant select, insert, update on public.ai_message_usage to service_role;
