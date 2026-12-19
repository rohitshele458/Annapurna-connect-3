"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  HeartHandshake,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  X,
} from "lucide-react";
import type { FoodListingDTO } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { formatCountdown } from "@/hooks/useLiveListings";

interface ClaimPickupModalProps {
  listing: FoodListingDTO | null;
  nowMs: number;
  onClose: () => void;
  onSuccess: () => void;
}

export function ClaimPickupModal({
  listing,
  nowMs,
  onClose,
  onSuccess,
}: ClaimPickupModalProps) {
  const { user, quickDemoLogin } = useAuth();
  const [pickupMode, setPickupMode] = useState<
    "DELIVERY_PARTNER" | "NGO_SELF_PICKUP"
  >("DELIVERY_PARTNER");
  const [assignImmediately, setAssignImmediately] = useState(true);
  const [claimNotes, setClaimNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [signingInDemo, setSigningInDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [claimedResult, setClaimedResult] = useState<string | null>(null);

  if (!listing) return null;

  const countdown = formatCountdown(listing.expiresAt, nowMs);
  const isNgo = user?.role === "NGO";

  const handleDemoNgoSignIn = async () => {
    setSigningInDemo(true);
    setError(null);
    try {
      await quickDemoLogin("ngo");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed.");
    } finally {
      setSigningInDemo(false);
    }
  };

  const handleConfirmClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/food-listings/${listing.id}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickupMode,
          assignImmediately,
          claimNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to claim this batch.");
      }

      setClaimedResult(
        data.delivery?.rider
          ? `Claim confirmed! Assigned to ${data.delivery.rider.name} (${data.delivery.rider.organizationName}).`
          : "Claim confirmed! Pickup run posted to delivery partners."
      );
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Claim request failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#2B1810]/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-modal-title"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-[#EADFD4] bg-[#FFFDF9] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#EADFD4] bg-[#FAF4EE] px-6 py-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#EA580C]">
              <HeartHandshake className="h-3.5 w-3.5" />
              Claim Surplus Pickup
            </span>
            <h2
              id="claim-modal-title"
              className="mt-1 text-xl font-extrabold text-[#2B1810]"
            >
              {listing.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#6B4C3B] transition-colors hover:bg-white hover:text-[#2B1810]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {/* Batch Summary */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#EADFD4] bg-white p-4 text-xs">
            <div className="flex items-center gap-2 text-[#2B1810]">
              <Users className="h-4 w-4 text-[#EA580C]" />
              <span className="tabular-nums font-bold">
                Feeds ~{listing.servings} ({listing.estimatedKg} kg)
              </span>
            </div>
            <div className="flex items-center justify-end gap-1.5 font-bold text-[#EA580C]">
              <Clock className="h-4 w-4" />
              <span className="tabular-nums">
                {countdown.expired ? "Expired" : countdown.label}
              </span>
            </div>
            <div className="col-span-2 flex items-start gap-2 border-t border-[#EADFD4] pt-2.5 text-[#6B4C3B]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8A6B58]" />
              <span>
                <strong className="text-[#2B1810]">{listing.messName}</strong>{" "}
                <span className="rounded bg-[#FAF4EE] px-1.5 py-0.5 text-[10px] font-bold text-[#6B4C3B]">
                  {listing.supplierType || "Mess"}
                </span>{" "}
                — {listing.pickupLocation} ({listing.distanceKm} km)
              </span>
            </div>
          </div>

          {claimedResult ? (
            <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="mt-2 text-base font-extrabold text-emerald-950">
                Surplus Batch Reserved
              </h3>
              <p className="mt-1 text-sm text-emerald-800">{claimedResult}</p>
              <div className="mt-4 flex justify-center gap-3">
                <Link
                  href="/dashboard/ngo"
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Track in NGO Dashboard
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-900"
                >
                  Done
                </button>
              </div>
            </div>
          ) : !isNgo ? (
            <div className="mt-5 rounded-2xl border border-orange-200 bg-[#FAF4EE] p-5">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]" />
                <div>
                  <h3 className="text-sm font-extrabold text-[#2B1810]">
                    Partner NGO Sign-In Required
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B4C3B]">
                    {user
                      ? `You are currently signed in as ${user.role} (${user.organizationName}). Only verified NGO accounts can claim surplus batches.`
                      : "Sign in with a verified NGO account to claim this surplus batch and dispatch a pickup."}
                  </p>
                </div>
              </div>

              {error && (
                <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  disabled={signingInDemo}
                  onClick={handleDemoNgoSignIn}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#DC4C07] disabled:opacity-60"
                >
                  {signingInDemo ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  1-Click Demo NGO Sign-In
                </button>
                <Link
                  href="/login/ngo"
                  className="inline-flex flex-1 items-center justify-center rounded-xl border border-[#EADFD4] bg-white px-4 py-2.5 text-xs font-bold text-[#2B1810] hover:border-[#EA580C]"
                >
                  Go to NGO Login Page
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleConfirmClaim} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]">
                  Pickup Logistics Mode
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPickupMode("DELIVERY_PARTNER")}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs transition-all ${
                      pickupMode === "DELIVERY_PARTNER"
                        ? "border-[#EA580C] bg-orange-50/70 font-bold text-[#2B1810]"
                        : "border-[#EADFD4] bg-white text-[#6B4C3B]"
                    }`}
                  >
                    <Truck className="h-4 w-4 shrink-0 text-[#EA580C]" />
                    <div>
                      <p className="font-bold">Request Rider</p>
                      <p className="text-[11px] font-normal">
                        Partner fleet pickup
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPickupMode("NGO_SELF_PICKUP")}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs transition-all ${
                      pickupMode === "NGO_SELF_PICKUP"
                        ? "border-[#EA580C] bg-orange-50/70 font-bold text-[#2B1810]"
                        : "border-[#EADFD4] bg-white text-[#6B4C3B]"
                    }`}
                  >
                    <HeartHandshake className="h-4 w-4 shrink-0 text-emerald-700" />
                    <div>
                      <p className="font-bold">NGO Self-Pickup</p>
                      <p className="text-[11px] font-normal">
                        Collect directly
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {pickupMode === "DELIVERY_PARTNER" && (
                <label className="flex items-center gap-2.5 rounded-xl border border-[#EADFD4] bg-[#FAF4EE]/60 px-3.5 py-2.5 text-xs text-[#2B1810]">
                  <input
                    type="checkbox"
                    checked={assignImmediately}
                    onChange={(e) => setAssignImmediately(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#EA580C]"
                  />
                  <span>
                    Auto-assign nearest available delivery rider immediately
                  </span>
                </label>
              )}

              <div>
                <label
                  htmlFor="claim-notes"
                  className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
                >
                  Drop-off & Container Notes (Optional)
                </label>
                <textarea
                  id="claim-notes"
                  rows={2}
                  value={claimNotes}
                  onChange={(e) => setClaimNotes(e.target.value)}
                  placeholder={`Drop-off at ${user.organizationName} (${user.location})...`}
                  className="mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm text-[#2B1810] placeholder:text-[#A38777] focus:border-[#EA580C] focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[#EADFD4] bg-white px-4 py-2.5 text-xs font-bold text-[#6B4C3B] hover:bg-[#FAF4EE]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || countdown.expired}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#DC4C07] disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirm Claim Pickup
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
