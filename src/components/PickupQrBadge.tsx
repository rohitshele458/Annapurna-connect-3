"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, QrCode, X } from "lucide-react";

interface PickupQrBadgeProps {
  listingId: string;
  token: string;
  supplierName: string;
  title: string;
  qrVerifiedAt?: string | null;
}

export function PickupQrBadge({
  listingId,
  token,
  supplierName,
  title,
  qrVerifiedAt,
}: PickupQrBadgeProps) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [modalOpen, setModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const payload = JSON.stringify({
    type: "annapurna_pickup",
    token,
    listingId,
  });

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, {
      width: 220,
      margin: 1,
      color: { dark: "#2B1810", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [payload]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EADFD4] bg-white px-3 py-2">
        <div className="flex items-center gap-2">
          <QrCode className="h-4 w-4 text-[#EA580C]" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A5B49]">
              Pickup QR Code
            </p>
            <p className="font-mono text-xs font-extrabold text-[#2B1810]">
              {token}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {qrVerifiedAt && (
            <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
              QR Verified
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg border border-[#EADFD4] bg-[#FAF4EE] px-2 py-1 text-[11px] font-bold text-[#2B1810] hover:border-[#EA580C]"
          >
            {copied ? (
              <Check className="h-3 w-3 text-emerald-700" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-lg bg-[#2B1810] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#3F2418]"
          >
            Show QR
          </button>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#2B1810]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#EADFD4] bg-[#FFFDF9] p-6 text-center shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                <QrCode className="h-4 w-4" />
                Supplier Handoff QR
              </span>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[#6B4C3B] hover:bg-[#FAF4EE]"
                aria-label="Close QR modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3 className="mt-2 text-base font-extrabold text-[#2B1810]">
              {title}
            </h3>
            <p className="text-xs text-[#6B4C3B]">{supplierName}</p>

            <div className="mx-auto mt-4 inline-flex rounded-2xl border border-[#EADFD4] bg-white p-3 shadow-xs">
              {dataUrl ? (
                <img
                  src={dataUrl}
                  alt={`Pickup QR code ${token}`}
                  className="h-48 w-48"
                />
              ) : (
                <div className="flex h-48 w-48 items-center justify-center text-xs text-[#6B4C3B]">
                  Generating QR...
                </div>
              )}
            </div>

            <p className="mt-3 font-mono text-sm font-extrabold text-[#2B1810]">
              {token}
            </p>
            <p className="mt-1 text-[11px] text-[#6B4C3B]">
              Rider scans this QR at pickup to verify handoff & update live
              status to Picked Up at Supplier.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
