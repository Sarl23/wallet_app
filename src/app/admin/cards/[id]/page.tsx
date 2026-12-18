import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteCardButton } from "@/components/delete-card-button";
import { ShareCardPanel } from "@/components/share-card-panel";
import { SiteHeader } from "@/components/site-header";
import { TemplateForm } from "@/components/template-form";
import { requireAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/server";
import type { CardTemplate } from "@/lib/types";

export const metadata = { title: "Manage card" };

type CardHolderRow = {
  id: string;
  stamps: number;
  rewards_redeemed: number;
  created_at: string;
  customer: {
    id: string;
    full_name: string | null;
    email: string;
  } | null;
};

export default async function AdminCardDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const profile = await requireAdmin();
  const supabase = await createClient();

  const [{ data: template }, { data: holders, count: holdersCount }] = await Promise.all([
    supabase.from("card_templates").select("*").eq("id", id).maybeSingle<CardTemplate>(),
    supabase
      .from("customer_cards")
      .select("id, stamps, rewards_redeemed, created_at, customer:profiles(id, full_name, email)", {
        count: "exact",
      })
      .eq("template_id", id)
      .order("created_at", { ascending: false })
      .returns<CardHolderRow[]>(),
  ]);

  if (!template) notFound();

  const registeredCustomers = holders ?? [];
  const totalRegistered = holdersCount ?? registeredCustomers.length;
  const createdDate = new Date(template.created_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <>
      <SiteHeader profile={profile} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link href="/admin" className="text-sm text-slate-600 underline">
              Back to dashboard
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold text-slate-900">{template.name}</h1>
              <span
                className={
                  template.is_active
                    ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                    : "rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                }
              >
                {template.is_active ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {template.business_name} · Created {createdDate}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-3">
            <p className="text-xs font-medium text-slate-500">Registered customers</p>
            <p className="mt-0.5 text-2xl font-semibold text-slate-900">{totalRegistered}</p>
          </div>
        </div>

        <ShareCardPanel
          templateId={template.id}
          cardName={template.name}
          isActive={template.is_active}
        />

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">Card settings</h2>
          <TemplateForm template={template} />
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Registered customers ({totalRegistered})
            </h2>
            {totalRegistered > registeredCustomers.length && (
              <p className="text-xs text-slate-500">
                Showing latest {registeredCustomers.length} of {totalRegistered}
              </p>
            )}
          </div>
          {registeredCustomers.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">
              No customers have registered for this card yet. Share the link or QR code above to get
              started.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 uppercase">
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Email</th>
                    <th className="py-2 pr-4">Stamps</th>
                    <th className="py-2 pr-4">Rewards</th>
                    <th className="py-2 pr-4">Registered</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registeredCustomers.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">
                        {row.customer?.full_name || "—"}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600">{row.customer?.email || "—"}</td>
                      <td className="py-2.5 pr-4 text-slate-700">
                        {row.stamps} / {template.stamps_required}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-700">{row.rewards_redeemed}</td>
                      <td className="py-2.5 pr-4 text-slate-500">
                        {new Date(row.created_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>
                      <td className="py-2.5 text-right">
                        <Link
                          href={`/admin/scan?card=${row.id}`}
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-900 transition-colors hover:bg-slate-100"
                        >
                          Validate
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <DeleteCardButton
          templateId={template.id}
          cardName={template.name}
          issuedCount={totalRegistered}
        />
      </main>
    </>
  );
}
