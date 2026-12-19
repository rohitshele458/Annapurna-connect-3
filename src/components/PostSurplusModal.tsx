"use client";

import React from "react";
import { Utensils, X } from "lucide-react";
import { PostSurplusForm } from "./PostSurplusForm";

interface PostSurplusModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function PostSurplusModal({
  open,
  onClose,
  onSuccess,
}: PostSurplusModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#2B1810]/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-modal-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#EADFD4] bg-[#FFFDF9] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EADFD4] bg-[#FAF4EE] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EA580C] text-white">
              <Utensils className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="post-modal-title"
                className="text-lg font-extrabold text-[#2B1810]"
              >
                Post Surplus Cooked Food
              </h2>
              <p className="text-xs text-[#6B4C3B]">
                Immediately notifies nearby NGOs &amp; delivery riders with a pickup QR code
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post surplus modal"
            className="rounded-lg p-1.5 text-[#6B4C3B] transition-colors hover:bg-white hover:text-[#2B1810]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <PostSurplusForm
            compact
            onSuccess={() => {
              onSuccess();
              setTimeout(onClose, 900);
            }}
          />
        </div>
      </div>
    </div>
  );
}
