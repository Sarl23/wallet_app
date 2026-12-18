import Link from "next/link";
import { CardValidator } from "@/components/card-validator";
import { QrScanner } from "@/components/qr-scanner";
import { SiteHeader } from "@/components/site-header";
import { requireAdmin } from "@/lib/auth";
import { getWalletCard } from "@/lib/cards";
import { isUuid } from "@/lib/navigation";

export const metadata = { title: "Scan customer card" };

export default async function AdminScanPage({
  searchParams,
}: {
  searchParams: Promise<{ card?: string }>;
}) {
  const profile = await requireAdmin();
  const { card: cardIdParam } = await searchParams;
  const cardId = cardIdParam?.trim();

  const card = cardId && isUuid(cardId) ? await getWalletCard(cardId) : null;
  const notFoundMessage =
    cardId && !card
      ? "No customer card matched that QR code or ID. Check the code and try again."
      : null;

  return (
    <>
      <SiteHeader profile={profile} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10">
        <div>
          <Link
            href="/admin"
            className="text-sm text-slate-600 underline transition-colors hover:text-slate-900"
          >
            Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">Validate customer card</h1>
        </div>

        {notFoundMessage && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {notFoundMessage}
          </p>
        )}

        {card ? <CardValidator card={card} /> : <QrScanner />}
      </main>
    </>
  );
}
