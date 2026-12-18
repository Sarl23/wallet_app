import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CustomerCardWithTemplate, WalletCard } from "@/lib/types";

// RLS limits the result to the caller's own card (or any card for admins).
export async function getWalletCard(cardId: string): Promise<WalletCard | null> {
  const supabase = await createClient();
  const { data: card } = await supabase
    .from("customer_cards")
    .select("*, template:card_templates(*)")
    .eq("id", cardId)
    .maybeSingle<CustomerCardWithTemplate>();
  if (!card?.template) return null;

  const { data: holder } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", card.customer_id)
    .maybeSingle<{ full_name: string | null; email: string }>();

  return {
    ...card,
    holderName: holder?.full_name || holder?.email || "Customer",
    holderEmail: holder?.email,
  };
}
