import { redirect } from "next/navigation";
import { claimCard } from "@/app/actions/cards";
import { CardPreview } from "@/components/card-preview";
import { CustomerCardQr } from "@/components/customer-card-qr";
import { SiteHeader } from "@/components/site-header";
import { WalletButtons } from "@/components/wallet-buttons";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CardTemplate, CustomerCardWithTemplate } from "@/lib/types";
import { isAppleWalletConfigured } from "@/lib/wallet/apple";
import { isGoogleWalletConfigured } from "@/lib/wallet/google";

export const metadata = { title: "My cards" };

export default async function DashboardPage() {
  const profile = await requireProfile();
  if (profile.role === "admin") redirect("/admin");

  const supabase = await createClient();
  const [{ data: cards }, { data: templates }] = await Promise.all([
    supabase
      .from("customer_cards")
      .select("*, template:card_templates(*)")
      .eq("customer_id", profile.id)
      .order("created_at", { ascending: false })
      .returns<CustomerCardWithTemplate[]>(),
    supabase
      .from("card_templates")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .returns<CardTemplate[]>(),
  ]);

  // Skip cards whose design is not readable instead of crashing the page.
  const myCards = (cards ?? []).filter((card) => card.template);
  const ownedTemplateIds = new Set(myCards.map((card) => card.template_id));
  const available = (templates ?? []).filter((template) => !ownedTemplateIds.has(template.id));
  const appleEnabled = isAppleWalletConfigured();
  const googleEnabled = isGoogleWalletConfigured();
  const holderName = profile.full_name || profile.email;

  return (
    <>
      <SiteHeader profile={profile} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-6 py-10">
        <section className="flex flex-col gap-4">
          <h1 className="text-2xl font-semibold text-slate-900">My cards</h1>
          {myCards.length === 0 ? (
            <p className="text-slate-600">You have no cards yet. Pick one below to get started.</p>
          ) : (
            <ul className="grid gap-6 md:grid-cols-2">
              {myCards.map((card) => (
                <li key={card.id} className="flex flex-col gap-3">
                  <CardPreview
                    businessName={card.template.business_name}
                    name={card.template.name}
                    rewardDescription={card.template.reward_description}
                    stampsRequired={card.template.stamps_required}
                    stamps={card.stamps}
                    holderName={holderName}
                    backgroundColor={card.template.background_color}
                    foregroundColor={card.template.foreground_color}
                    labelColor={card.template.label_color}
                  />
                  <WalletButtons
                    cardId={card.id}
                    appleEnabled={appleEnabled}
                    googleEnabled={googleEnabled}
                  />
                  <CustomerCardQr cardId={card.id} cardName={card.template.name} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold text-slate-900">Available cards</h2>
          {available.length === 0 ? (
            <p className="text-slate-600">No new cards available right now.</p>
          ) : (
            <ul className="grid gap-6 md:grid-cols-2">
              {available.map((template) => (
                <li key={template.id} className="flex flex-col gap-3">
                  <CardPreview
                    businessName={template.business_name}
                    name={template.name}
                    rewardDescription={template.reward_description}
                    stampsRequired={template.stamps_required}
                    backgroundColor={template.background_color}
                    foregroundColor={template.foreground_color}
                    labelColor={template.label_color}
                  />
                  <form action={claimCard}>
                    <input type="hidden" name="template_id" value={template.id} />
                    <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700">
                      Get this card
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
