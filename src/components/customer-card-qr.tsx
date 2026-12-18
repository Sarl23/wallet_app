"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function CustomerCardQr({ cardId, cardName }: { cardId: string; cardName: string }) {
  const [open, setOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    QRCode.toDataURL(cardId, {
      width: 240,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });

    return () => {
      cancelled = true;
    };
  }, [open, cardId]);

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setOpen((visible) => !visible)}
        aria-expanded={open}
        className="self-start rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 transition-colors hover:bg-slate-100"
      >
        {open ? "Hide QR code" : "Show QR code"}
      </button>
      {open && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex h-44 w-44 items-center justify-center rounded-lg border border-slate-100 bg-white p-2">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`Member QR code for ${cardName}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-400">Generating QR…</span>
            )}
          </div>
          <p className="text-center text-xs text-slate-600">
            Show this QR code to the cashier to collect stamps or redeem rewards.
          </p>
          <p className="font-mono text-[11px] break-all text-slate-400 select-all">{cardId}</p>
        </div>
      )}
    </div>
  );
}
