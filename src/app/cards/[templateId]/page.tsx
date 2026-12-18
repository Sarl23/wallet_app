import Link from "next/link";
import { notFound } from "next/navigation";
import { claimCard } from "@/app/actions/cards";
import { CardPreview } from "@/components/card-preview";
import { CustomerCardQr } from "@/components/customer-card-qr";
import { SiteHeader } from "@/components/site-header";
import { WalletButtons } from "@/components/wallet-buttons";
import { getProfile } from "@/lib/auth";
import { isUuid } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/server";
import type { CardTemplate, CustomerCard } from "@/lib/types";
import { isAppleWalletConfigured } from "@/lib/wallet/apple";
import { isGoogleWalletConfigured } from "@/lib/wallet/google";

export const metadata = { title: "Get loyalty card" };

export default async function SharedCardPage({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  const { templateId } = await params;
  if (!isUuid(templateId)) notFound();

  const [profile, supabase] = await Promise.all([getProfile(), createClient()]);

  const { data: template } = await supabase
    .from("card_templates")
    .select("*")
    .eq("id", templateId)
    .maybeSingle<CardTemplate>();

  if (profile?.role === "admin") {
    return (
      <>
        <SiteHeader profile={profile} />
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-6 px-6 py-10">
          {template ? (
            <>
              <CardPreview
                businessName={template.business_name}
                name={template.name}
                rewardDescription={template.reward_description}
                stampsRequired={template.stamps_required}
                backgroundColor={template.background_color}
                foregroundColor={template.foreground_color}
                labelColor={template.label_color}
              />
              <p className="text-center text-sm text-slate-600">
                You are signed in as an admin. Customers who scan this QR code or open this link can
                register and add this card to their wallet.
              </p>
              <Link
                href={`/admin/cards/${template.id}`}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
              >
                Manage card
              </Link>
            </>
          ) : (
            <div className="flex flex-col items-center gap-4 text-center">
              <h1 className="text-2xl font-semibold text-slate-900">Card not found</h1>
              <Link href="/admin" className="text-sm font-medium text-slate-900 underline">
                Back to admin dashboard
              </Link>
            </div>
          )}
        </main>
      </>
    );
  }

  if (profile?.role === "customer") {
    const { data: customerCard } = await supabase
      .from("customer_cards")
      .select("*")
      .eq("template_id", templateId)
      .eq("customer_id", profile.id)
      .maybeSingle<CustomerCard>();

    const holderName = profile.full_name || profile.email;
    const appleEnabled = isAppleWalletConfigured();
    const googleEnabled = isGoogleWalletConfigured();

    return (
      <>
        <SiteHeader profile={profile} />
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-6 px-6 py-10">
          {!template ? (
            <div className="flex flex-col items-center gap-4 text-center">
              <h1 className="text-2xl font-semibold text-slate-900">Card unavailable</h1>
              <p className="text-sm text-slate-600">
                This loyalty card is no longer active or does not exist.
              </p>
              <Link href="/dashboard" className="text-sm font-medium text-slate-900 underline">
                Go to my cards
              </Link>
            </div>
          ) : customerCard ? (
            <>
              <div className="text-center">
                <h1 className="text-2xl font-semibold text-slate-900">Your card is ready</h1>
                <p className="mt-1 text-sm text-slate-600">
                  Add it to Apple Wallet or Google Wallet to keep it handy.
                </p>
              </div>
              <CardPreview
                businessName={template.business_name}
                name={template.name}
                rewardDescription={template.reward_description}
                stampsRequired={template.stamps_required}
                stamps={customerCard.stamps}
                holderName={holderName}
                backgroundColor={template.background_color}
                foregroundColor={template.foreground_color}
                labelColor={template.label_color}
              />
              <WalletButtons
                cardId={customerCard.id}
                appleEnabled={appleEnabled}
                googleEnabled={googleEnabled}
              />
              <CustomerCardQr cardId={customerCard.id} cardName={template.name} />
              <Link href="/dashboard" className="text-sm text-slate-600 underline">
                View all my cards
              </Link>
            </>
          ) : !template.is_active ? (
            <div className="flex flex-col items-center gap-4 text-center">
              <h1 className="text-2xl font-semibold text-slate-900">Card inactive</h1>
              <p className="text-sm text-slate-600">
                This card is not accepting new members right now.
              </p>
              <Link href="/dashboard" className="text-sm font-medium text-slate-900 underline">
                Go to my cards
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center">
                <h1 className="text-2xl font-semibold text-slate-900">{template.business_name}</h1>
                {template.description && (
                  <p className="mt-1 text-sm text-slate-600">{template.description}</p>
                )}
              </div>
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
                <button className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-700">
                  Get this card
                </button>
              </form>
              <Link href="/dashboard" className="text-sm text-slate-600 underline">
                Back to my cards
              </Link>
            </>
          )}
        </main>
      </>
    );
  }

  // Unauthenticated visitor landing from a shared QR code or link.
  if (!template) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-slate-50 px-6 py-10 text-center">
        <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Wallet App</p>
        <h1 className="text-2xl font-semibold text-slate-900">Card unavailable</h1>
        <p className="max-w-md text-sm text-slate-600">
          This loyalty card is no longer active or does not exist.
        </p>
        <Link
          href="/login"
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-100"
        >
          Sign in to your account
        </Link>
      </main>
    );
  }

  const nextPath = `/cards/${templateId}`;
  const signupHref = `/signup?next=${encodeURIComponent(nextPath)}`;
  const loginHref = `/login?next=${encodeURIComponent(nextPath)}`;

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-slate-50 px-6 py-10">
      <div className="text-center">
        <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Wallet App</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">{template.business_name}</h1>
        <p className="mt-1 max-w-md text-sm text-slate-600">
          {template.description ||
            "Create a free account to claim this loyalty card and add it to Apple Wallet or Google Wallet."}
        </p>
      </div>
      <CardPreview
        businessName={template.business_name}
        name={template.name}
        rewardDescription={template.reward_description}
        stampsRequired={template.stamps_required}
        backgroundColor={template.background_color}
        foregroundColor={template.foreground_color}
        labelColor={template.label_color}
      />
      <div className="flex flex-col items-center gap-3 sm:flex-row">
        <Link
          href={signupHref}
          className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
        >
          Sign up to get this card
        </Link>
        <Link
          href={loginHref}
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-100"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}
