-- Initial schema: user profiles with roles, card templates and issued customer cards.

create type public.user_role as enum ('admin', 'customer');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create table public.card_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  business_name text not null,
  description text,
  reward_description text not null,
  stamps_required integer not null default 10 check (stamps_required between 1 and 50),
  background_color text not null default '#1e293b' check (background_color ~ '^#[0-9a-fA-F]{6}$'),
  foreground_color text not null default '#ffffff' check (foreground_color ~ '^#[0-9a-fA-F]{6}$'),
  label_color text not null default '#94a3b8' check (label_color ~ '^#[0-9a-fA-F]{6}$'),
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.customer_cards (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.card_templates (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  stamps integer not null default 0 check (stamps >= 0),
  rewards_redeemed integer not null default 0 check (rewards_redeemed >= 0),
  created_at timestamptz not null default now(),
  unique (template_id, customer_id)
);

create index customer_cards_customer_id_idx on public.customer_cards (customer_id);

-- SECURITY DEFINER so RLS policies can check the caller's role without recursing into profiles' own policies.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Every new auth user gets a customer profile; admins are promoted manually.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.card_templates enable row level security;
alter table public.customer_cards enable row level security;

-- No insert/update policies on profiles: rows come from the trigger and roles cannot be self-assigned.
create policy "Users read own profile, admins read all"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());

create policy "Authenticated users read active templates, admins read all"
  on public.card_templates for select to authenticated
  using (is_active or public.is_admin());

create policy "Admins insert templates"
  on public.card_templates for insert to authenticated
  with check (public.is_admin());

create policy "Admins update templates"
  on public.card_templates for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins delete templates"
  on public.card_templates for delete to authenticated
  using (public.is_admin());

create policy "Customers read own cards, admins read all"
  on public.customer_cards for select to authenticated
  using (customer_id = (select auth.uid()) or public.is_admin());

-- Customers can only claim a fresh card for themselves; stamps are managed by admins.
create policy "Customers claim cards for themselves"
  on public.customer_cards for insert to authenticated
  with check (customer_id = (select auth.uid()) and stamps = 0 and rewards_redeemed = 0);

create policy "Admins update cards"
  on public.customer_cards for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.card_templates to authenticated;
grant select, insert, update on public.customer_cards to authenticated;
