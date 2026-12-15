-- The dashboard hides inactive designs, but claims must be rejected by the database too.

-- SECURITY DEFINER so the check does not depend on the caller's read access to card_templates.
create function public.is_template_active(target_template_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.card_templates where id = target_template_id and is_active
  );
$$;

drop policy "Customers claim cards for themselves" on public.customer_cards;

create policy "Customers claim active cards for themselves"
  on public.customer_cards for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and stamps = 0
    and rewards_redeemed = 0
    and public.is_template_active(template_id)
  );
