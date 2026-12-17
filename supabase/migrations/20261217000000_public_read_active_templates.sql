-- Allow unauthenticated visitors opening a shared QR/link to preview active card designs before signing up.

grant select on public.card_templates to anon;

create policy "Anyone reads active templates"
  on public.card_templates for select to anon
  using (is_active);
