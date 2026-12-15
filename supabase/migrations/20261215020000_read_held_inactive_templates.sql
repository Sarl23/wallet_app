-- Customers keep reading the design of a card they hold after an admin deactivates it.

-- SECURITY DEFINER so the card_templates policy does not recurse into customer_cards' policies.
create function public.holds_template(target_template_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.customer_cards
    where template_id = target_template_id and customer_id = (select auth.uid())
  );
$$;

drop policy "Authenticated users read active templates, admins read all" on public.card_templates;

create policy "Users read active or held templates, admins read all"
  on public.card_templates for select to authenticated
  using (is_active or public.is_admin() or public.holds_template(id));
