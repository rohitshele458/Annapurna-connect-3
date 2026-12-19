"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Loader2,
  QrCode,
  ShieldCheck,
} from "lucide-react";

interface QrPickupScannerProps {
  suggestedTokens?: { token: string; label: string }[];
  onVerified: () => void;
}

export function QrPickupScanner({
  suggestedTokens = [],
  onVerified,
}: QrPickupScannerProps) {
  const [manualInput, setManualInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const submitQrVerification = useCallback(
    async (payload: string, method: "QR_SCAN" | "MANUAL_CODE") => {
      setVerifying(true);
      setErrorMsg(null);
      setResultMsg(null);

      try {
        const res = await fetch("/api/deliveries/verify-qr", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            qrPayload: payload,
            verificationMethod: method,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "QR verification failed.");
        }
        setResultMsg(data.message || "Pickup QR verified!");
        setManualInput("");
        onVerified();
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Could not verify QR code."
        );
      } finally {
        setVerifying(false);
      }
    },
    [onVerified]
  );

  const scanFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });
        if (code?.data) {
          stopCamera();
          submitQrVerification(code.data, "QR_SCAN");
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  }, [stopCamera, submitQrVerification]);

  const startCamera = async () => {
    setCameraError(null);
    setErrorMsg(null);
    setResultMsg(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Camera access is unavailable in this browser. Use the manual QR code input below."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setCameraError(
        "Camera permission denied or no camera detected. Use the manual QR code fallback below."
      );
      stopCamera();
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    await submitQrVerification(manualInput.trim(), "MANUAL_CODE");
  };

  return (
    <div className="rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-xs">
      <div className="flex flex-col justify-between gap-3 border-b border-[#EADFD4] pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-[#EA580C]">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#2B1810]">
              QR Pickup Verification at Supplier
            </h2>
            <p className="text-xs text-[#6B4C3B]">
              Scan the supplier&apos;s pickup QR code (or paste the QR token) to
              verify handoff and mark In Transit live.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={cameraActive ? stopCamera : startCamera}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
            cameraActive
              ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
              : "bg-[#2B1810] text-white hover:bg-[#3F2418]"
          }`}
        >
          {cameraActive ? (
            <>
              <CameraOff className="h-4 w-4" />
              Stop Camera
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" />
              Scan with Camera
            </>
          )}
        </button>
      </div>

      {/* Camera Preview */}
      {cameraActive && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-[#EADFD4] bg-[#2B1810] p-2">
          <video
            ref={videoRef}
            playsInline
            muted
            className="mx-auto max-h-64 w-full rounded-xl object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />
          <p className="mt-2 text-center text-xs font-semibold text-orange-100">
            Point camera at the supplier&apos;s Pickup QR Code...
          </p>
        </div>
      )}

      {cameraError && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
          {cameraError}
        </div>
      )}

      {/* Manual QR Payload / Code Fallback */}
      <form
        onSubmit={handleManualSubmit}
        className="mt-4 flex flex-col gap-2.5 sm:flex-row"
      >
        <input
          type="text"
          value={manualInput}
          onChange={(e) => setManualInput(e.target.value)}
          placeholder='Enter QR token (e.g. AC-QR-CLAIM06) or JSON payload...'
          aria-label="Manual QR pickup code input"
          className="flex-1 rounded-xl border border-[#EADFD4] bg-[#FFFDF9] px-3.5 py-2.5 font-mono text-xs text-[#2B1810] placeholder:font-sans placeholder:text-[#A38777] focus:border-[#EA580C] focus:outline-none"
        />
        <button
          type="submit"
          disabled={verifying || !manualInput.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#DC4C07] disabled:opacity-50"
        >
          {verifying ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ShieldCheck className="h-4 w-4" />
          )}
          Verify QR &amp; Mark Picked Up
        </button>
      </form>

      {/* Quick Test Token Chips for Assigned Runs */}
      {suggestedTokens.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-[#7A5B49]">
            Assigned run QR codes (click to fill):
          </span>
          {suggestedTokens.map((item) => (
            <button
              key={item.token}
              type="button"
              onClick={() => setManualInput(item.token)}
              className="rounded-lg border border-[#EADFD4] bg-[#FAF4EE] px-2.5 py-1 font-mono text-[11px] font-bold text-[#2B1810] hover:border-[#EA580C] hover:text-[#EA580C]"
            >
              {item.token} ({item.label})
            </button>
          ))}
        </div>
      )}

      {resultMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{resultMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
