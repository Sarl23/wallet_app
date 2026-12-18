"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addStamp, redeemReward, type StampActionResult } from "@/app/actions/cards";
import { CardPreview } from "@/components/card-preview";
import type { WalletCard } from "@/lib/types";

function formatSyncSuffix(walletSync: StampActionResult["walletSync"]): string {
  if (walletSync === "synced") return " · Google Wallet pass updated.";
  if (walletSync === "failed") return " · Could not sync Google Wallet pass.";
  return "";
}

export function CardValidator({ card }: { card: WalletCard }) {
  const router = useRouter();
  const [result, setResult] = useState<StampActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  const canRedeem = card.stamps >= card.template.stamps_required;
  const remaining = Math.max(card.template.stamps_required - card.stamps, 0);

  const runAction = (action: () => Promise<StampActionResult>) => {
    setResult(null);
    startTransition(async () => {
      const response = await action();
      setResult(response);
      router.refresh();
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[auto_1fr]">
      <div className="flex flex-col items-start gap-4">
        <CardPreview
          businessName={card.template.business_name}
          name={card.template.name}
          rewardDescription={card.template.reward_description}
          stampsRequired={card.template.stamps_required}
          stamps={card.stamps}
          holderName={card.holderName}
          backgroundColor={card.template.background_color}
          foregroundColor={card.template.foreground_color}
          labelColor={card.template.label_color}
        />
        <Link
          href={`/admin/cards/${card.template_id}`}
          className="text-sm text-slate-600 underline transition-colors hover:text-slate-900"
        >
          Manage card design
        </Link>
      </div>

      <section className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Validated card
            </p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">{card.holderName}</h2>
            {card.holderEmail && card.holderEmail !== card.holderName && (
              <p className="text-sm text-slate-600">{card.holderEmail}</p>
            )}
          </div>
          <span
            className={
              card.template.is_active
                ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                : "rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700"
            }
          >
            {card.template.is_active ? "Active" : "Inactive"}
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-medium text-slate-500">Current stamps</dt>
            <dd className="mt-1 text-2xl font-semibold text-slate-900">
              {card.stamps} / {card.template.stamps_required}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-medium text-slate-500">Rewards redeemed</dt>
            <dd className="mt-1 text-2xl font-semibold text-slate-900">{card.rewards_redeemed}</dd>
          </div>
        </dl>

        <div className="rounded-xl border border-slate-200 p-4 text-sm">
          <p className="font-medium text-slate-900">Reward: {card.template.reward_description}</p>
          <p className="mt-1 text-slate-600">
            {canRedeem
              ? "This customer has enough stamps to redeem a reward."
              : `${remaining} more ${remaining === 1 ? "stamp" : "stamps"} needed to unlock the reward.`}
          </p>
        </div>

        {result?.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {result.error}
          </p>
        )}
        {result?.message && (
          <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {result.message}
            {formatSyncSuffix(result.walletSync)}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={pending}
            onClick={() => runAction(() => addStamp(card.id))}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-60"
          >
            {pending ? "Updating…" : "+1 Stamp"}
          </button>
          <button
            type="button"
            disabled={pending || !canRedeem}
            onClick={() => runAction(() => redeemReward(card.id, card.template.stamps_required))}
            className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500"
          >
            Redeem reward
          </button>
          <Link
            href="/admin/scan"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            Scan another card
          </Link>
        </div>
      </section>
    </div>
  );
}
