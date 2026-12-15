import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-slate-50 p-6 text-center">
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
        Loyalty cards that live in your phone&apos;s wallet
      </h1>
      <p className="max-w-xl text-lg text-slate-600">
        Create custom reward cards, hand them to your customers and let them add the card to Apple
        Wallet or Google Wallet.
      </p>
      <div className="flex gap-3">
        <Link
          href="/signup"
          className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
        >
          Get started
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-100"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}
