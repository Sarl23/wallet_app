"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import { isUuid } from "@/lib/navigation";

export function QrScanner() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualId, setManualId] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    requestIdRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (mountedRef.current) {
      setScanning(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is not supported in this browser. Use the manual input below.");
      return;
    }

    const requestId = ++requestIdRef.current;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });

      const video = videoRef.current;
      if (!mountedRef.current || requestId !== requestIdRef.current || !video) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        return;
      }

      streamRef.current = stream;
      setScanning(true);
      video.srcObject = stream;
      await video.play();

      const scanFrame = () => {
        const currentVideo = videoRef.current;
        const canvas = canvasRef.current;
        if (!currentVideo || !canvas || !streamRef.current) return;

        if (currentVideo.readyState === currentVideo.HAVE_ENOUGH_DATA) {
          canvas.width = currentVideo.videoWidth;
          canvas.height = currentVideo.videoHeight;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(currentVideo, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: "dontInvert",
            });
            if (decoded?.data) {
              const candidate = decoded.data.trim();
              if (isUuid(candidate)) {
                stopCamera();
                router.push(`/admin/scan?card=${encodeURIComponent(candidate)}`);
                return;
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      stopCamera();
      setCameraError("Could not access the camera. Allow camera permission or enter the card ID.");
    }
  };

  const handleManualSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = manualId.trim();
    if (!isUuid(trimmed)) {
      setManualError("Enter a valid card ID (UUID).");
      return;
    }
    setManualError(null);
    stopCamera();
    router.push(`/admin/scan?card=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Camera scanner</h2>
          <p className="mt-1 text-sm text-slate-600">
            Point the camera at the QR code on the customer&apos;s Google Wallet, Apple Wallet, or
            web card.
          </p>
        </div>

        <div className="relative flex aspect-square w-full max-w-xs items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
          <video
            ref={videoRef}
            playsInline
            muted
            className={scanning ? "h-full w-full object-cover" : "hidden"}
          />
          {!scanning && (
            <p className="px-4 text-center text-sm text-slate-400">Camera preview will appear here</p>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {cameraError && (
          <p role="alert" className="text-sm text-red-600">
            {cameraError}
          </p>
        )}

        <div className="flex gap-3">
          {!scanning ? (
            <button
              type="button"
              onClick={startCamera}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700"
            >
              Start camera
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              Stop camera
            </button>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Manual lookup</h2>
          <p className="mt-1 text-sm text-slate-600">
            Paste or enter the customer&apos;s card ID if you don&apos;t have a camera available.
          </p>
        </div>
        <form onSubmit={handleManualSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Card ID
            <input
              type="text"
              value={manualId}
              onChange={(event) => {
                setManualId(event.target.value);
                if (manualError) setManualError(null);
              }}
              placeholder="00000000-0000-0000-0000-000000000000"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
          </label>
          {manualError && (
            <p role="alert" className="text-sm text-red-600">
              {manualError}
            </p>
          )}
          <button
            type="submit"
            className="self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700"
          >
            Look up card
          </button>
        </form>
      </section>
    </div>
  );
}
