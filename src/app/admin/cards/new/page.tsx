import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { TemplateForm } from "@/components/template-form";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "New card" };

export default async function NewCardPage() {
  const profile = await requireAdmin();

  return (
    <>
      <SiteHeader profile={profile} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10">
        <div>
          <Link href="/admin" className="text-sm text-slate-600 underline">
            Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">New card</h1>
        </div>
        <TemplateForm />
      </main>
    </>
  );
}
