"use client";

import { useState, useTransition } from "react";
import { deleteTemplate } from "@/app/actions/cards";

export function DeleteCardButton({
  templateId,
  cardName,
  issuedCount,
}: {
  templateId: string;
  cardName: string;
  issuedCount: number;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      try {
        await deleteTemplate(templateId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not delete card.");
      }
    });
  };

  return (
    <section className="rounded-2xl border border-red-200 bg-white p-6">
      <h2 className="text-lg font-semibold text-red-700">Danger zone</h2>
      <p className="mt-1 text-sm text-slate-600">
        Permanently delete <span className="font-medium text-slate-900">{cardName}</span>.
        {issuedCount > 0 && (
          <>
            {" "}
            This will also remove{" "}
            <span className="font-medium text-slate-900">
              {issuedCount} issued customer {issuedCount === 1 ? "card" : "cards"}
            </span>
            .
          </>
        )}
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
          >
            Delete card
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={handleDelete}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
            >
              {pending ? "Deleting…" : "Confirm delete"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirming(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              Cancel
            </button>
          </>
        )}
      </div>
    </section>
  );
}
