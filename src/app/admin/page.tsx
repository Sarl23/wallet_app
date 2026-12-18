import Link from "next/link";
import { CardPreview } from "@/components/card-preview";
import { SiteHeader } from "@/components/site-header";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CardTemplate } from "@/lib/types";

export const metadata = { title: "Admin" };

export default async function AdminPage() {
  const profile = await requireAdmin();
  const supabase = await createClient();

  const count = async (table: string, role?: string) => {
    let query = supabase.from(table).select("*", { count: "exact", head: true });
    if (role) query = query.eq("role", role);
    return (await query).count ?? 0;
  };

  const [registeredUsers, customers, issuedCards, { data: templates }] = await Promise.all([
    count("profiles"),
    count("profiles", "customer"),
    count("customer_cards"),
    supabase
      .from("card_templates")
      .select("*")
      .order("created_at", { ascending: false })
      .returns<CardTemplate[]>(),
  ]);

  const templateCounts = await Promise.all(
    (templates ?? []).map(async (template) => {
      const { count: holderCount } = await supabase
        .from("customer_cards")
        .select("*", { count: "exact", head: true })
        .eq("template_id", template.id);
      return [template.id, holderCount ?? 0] as const;
    }),
  );
  const countsByTemplate = new Map<string, number>(templateCounts);

  const stats = [
    { label: "Registered users", value: registeredUsers },
    { label: "Customers", value: customers },
    { label: "Card designs", value: templates?.length ?? 0 },
    { label: "Cards issued", value: issuedCards },
  ];

  return (
    <>
      <SiteHeader profile={profile} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-6 py-10">
        <section className="flex flex-col gap-4">
          <h1 className="text-2xl font-semibold text-slate-900">Admin dashboard</h1>
          <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-4">
                <dt className="text-sm text-slate-600">{stat.label}</dt>
                <dd className="mt-1 text-3xl font-semibold text-slate-900">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-slate-900">Card designs</h2>
            <div className="flex items-center gap-2">
              <Link
                href="/admin/scan"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100"
              >
                Scan card
              </Link>
              <Link
                href="/admin/cards/new"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700"
              >
                New card
              </Link>
            </div>
          </div>
          {!templates?.length ? (
            <p className="text-slate-600">No cards yet. Create the first one.</p>
          ) : (
            <ul className="grid gap-6 md:grid-cols-2">
              {templates.map((template) => {
                const holderCount = countsByTemplate.get(template.id) ?? 0;
                return (
                  <li
                    key={template.id}
                    className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <CardPreview
                      businessName={template.business_name}
                      name={template.name}
                      rewardDescription={template.reward_description}
                      stampsRequired={template.stamps_required}
                      backgroundColor={template.background_color}
                      foregroundColor={template.foreground_color}
                      labelColor={template.label_color}
                    />
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className={
                            template.is_active
                              ? "rounded-full bg-emerald-100 px-2.5 py-0.5 font-medium text-emerald-800"
                              : "rounded-full bg-slate-200 px-2.5 py-0.5 font-medium text-slate-700"
                          }
                        >
                          {template.is_active ? "Active" : "Inactive"}
                        </span>
                        <span className="text-slate-600">
                          {holderCount} {holderCount === 1 ? "customer" : "customers"}
                        </span>
                      </div>
                      <Link
                        href={`/admin/cards/${template.id}`}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-900 transition-colors hover:bg-slate-100"
                      >
                        Manage &amp; share
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
