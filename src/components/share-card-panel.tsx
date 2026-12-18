"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function ShareCardPanel({
  templateId,
  cardName,
  isActive,
}: {
  templateId: string;
  cardName: string;
  isActive: boolean;
}) {
  const [shareState, setShareState] = useState({ url: "", qrDataUrl: "" });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const url = `${window.location.origin}/cards/${templateId}`;
    let cancelled = false;

    QRCode.toDataURL(url, {
      width: 280,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((qrDataUrl) => {
        if (!cancelled) setShareState({ url, qrDataUrl });
      })
      .catch(() => {
        if (!cancelled) setShareState({ url, qrDataUrl: "" });
      });

    return () => {
      cancelled = true;
    };
  }, [templateId]);

  const { url: shareUrl, qrDataUrl } = shareState;

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const slug = cardName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold text-slate-900">Share this card</h2>
      <p className="mt-1 text-sm text-slate-600">
        Customers can scan the QR code or open the link to sign up, claim the card, and add it to
        Apple Wallet or Google Wallet.
      </p>
      {!isActive && (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          This card is currently inactive. Activate it below before sharing so new customers can
          claim it.
        </p>
      )}
      <div className="mt-5 flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-44 w-44 items-center justify-center rounded-xl border border-slate-200 bg-white p-2">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`QR code for ${cardName}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-400">Generating QR…</span>
            )}
          </div>
          {qrDataUrl && (
            <a
              href={qrDataUrl}
              download={`qr-${slug || templateId}.png`}
              className="text-xs font-medium text-slate-700 underline hover:text-slate-900"
            >
              Download QR (PNG)
            </a>
          )}
        </div>
        <div className="flex w-full flex-1 flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Shareable link
            <input
              type="text"
              readOnly
              value={shareUrl || `/cards/${templateId}`}
              onFocus={(event) => event.currentTarget.select()}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!shareUrl}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-60"
            >
              {copied ? "Copied!" : "Copy link"}
            </button>
            <a
              href={`/cards/${templateId}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              Open link
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
