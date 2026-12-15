-- Only signed-in users may call the helper; otherwise the Data API exposes it to anonymous callers.
revoke execute on function public.is_template_active(uuid) from public, anon;
grant execute on function public.is_template_active(uuid) to authenticated;
