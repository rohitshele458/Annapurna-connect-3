"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Leaf,
  MapPin,
  PackageCheck,
  QrCode,
  ShieldAlert,
  Store,
  Truck,
  Users,
} from "lucide-react";
import type { FoodListingDTO } from "@/lib/types";
import { formatCountdown } from "@/hooks/useLiveListings";

interface FoodCardProps {
  listing: FoodListingDTO;
  nowMs: number;
  onClaimClick?: (listing: FoodListingDTO) => void;
  showClaimButton?: boolean;
}

export function FoodCard({
  listing,
  nowMs,
  onClaimClick,
  showClaimButton = true,
}: FoodCardProps) {
  const countdown = formatCountdown(listing.expiresAt, nowMs);
  const isLocallyExpired =
    listing.status === "EXPIRED" ||
    (listing.status === "AVAILABLE" && countdown.expired);
  const effectiveStatus = isLocallyExpired ? "EXPIRED" : listing.status;

  const dietaryStyles: Record<string, string> = {
    Veg: "bg-lime-50 text-lime-800 border-lime-200",
    Vegan: "bg-emerald-50 text-emerald-800 border-emerald-200",
    Jain: "bg-amber-50 text-amber-800 border-amber-200",
  };

  const statusBadge = (() => {
    switch (effectiveStatus) {
      case "AVAILABLE":
        if (countdown.urgent) {
          return (
            <span className="animate-pulse-urgent inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              Urgent Pickup
            </span>
          );
        }
        if (countdown.warning) {
          return (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
              <Clock className="h-3.5 w-3.5" />
              Expiring Soon
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-bold text-[#EA580C]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#EA580C]" />
            Available
          </span>
        );
      case "CLAIMED":
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
            <PackageCheck className="h-3.5 w-3.5" />
            Claimed
          </span>
        );
      case "IN_TRANSIT":
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900">
            <Truck className="h-3.5 w-3.5" />
            In Transit
          </span>
        );
      case "DELIVERED":
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Delivered
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-100 px-2.5 py-1 text-xs font-bold text-stone-600">
            Expired
          </span>
        );
    }
  })();

  const timerBoxStyle =
    effectiveStatus !== "AVAILABLE"
      ? "border-[#EADFD4] bg-[#FAF4EE] text-[#6B4C3B]"
      : countdown.urgent
      ? "border-red-200 bg-red-50 text-red-700"
      : countdown.warning
      ? "border-amber-200 bg-amber-50 text-amber-900"
      : "border-orange-200 bg-[#FAF4EE] text-[#2B1810]";

  return (
    <article
      className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        effectiveStatus === "EXPIRED"
          ? "border-stone-200 opacity-75"
          : countdown.urgent && effectiveStatus === "AVAILABLE"
          ? "border-red-200 ring-1 ring-red-100"
          : "border-[#EADFD4]"
      }`}
    >
      <div>
        {/* Top Row: Dietary + Status */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
              dietaryStyles[listing.dietaryTag] ||
              "bg-[#FAF4EE] text-[#2B1810] border-[#EADFD4]"
            }`}
          >
            <Leaf className="h-3 w-3" />
            {listing.dietaryTag}
          </span>
          {statusBadge}
        </div>

        {/* Title & Description */}
        <h3 className="mt-3 text-lg font-extrabold leading-snug text-[#2B1810]">
          {listing.title}
        </h3>
        {listing.description && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6B4C3B]">
            {listing.description}
          </p>
        )}

        {/* Quantity Highlight */}
        <div className="mt-4 flex items-center justify-between rounded-xl bg-[#FAF4EE] px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-[#2B1810]">
            <Users className="h-4 w-4 text-[#EA580C]" />
            <span className="tabular-nums text-sm font-bold">
              Feeds ~{listing.servings} people
            </span>
          </div>
          <span className="tabular-nums rounded-md bg-white px-2 py-0.5 text-xs font-bold text-[#6B4C3B] shadow-2xs">
            ~{listing.estimatedKg} kg
          </span>
        </div>

        {/* Supplier & Pickup Location */}
        <div className="mt-3.5 space-y-1.5 text-xs text-[#6B4C3B]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Store className="h-3.5 w-3.5 shrink-0 text-[#EA580C]" />
              <span className="font-semibold text-[#2B1810]">
                {listing.messName}
              </span>
            </div>
            <span className="rounded-md border border-[#EADFD4] bg-[#FAF4EE] px-2 py-0.5 text-[10px] font-bold text-[#6B4C3B]">
              {listing.supplierType || "Mess"}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8A6B58]" />
            <span>
              {listing.pickupLocation} ·{" "}
              <strong className="tabular-nums text-[#2B1810]">
                {listing.distanceKm} km
              </strong>{" "}
              ({listing.zone})
            </span>
          </div>
          {listing.allergenNotes && (
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
              <span className="line-clamp-1">{listing.allergenNotes}</span>
            </div>
          )}
        </div>
      </div>

      {/* Footer: Countdown & Action */}
      <div className="mt-4 space-y-3 border-t border-[#EADFD4] pt-3.5">
        {effectiveStatus === "AVAILABLE" ? (
          <div
            className={`flex items-center justify-between rounded-xl border px-3 py-2 ${timerBoxStyle}`}
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
              <Clock className="h-3.5 w-3.5" />
              Freshness window
            </span>
            <span className="tabular-nums text-sm font-extrabold tracking-tight">
              Expires in {countdown.label}
            </span>
          </div>
        ) : effectiveStatus === "EXPIRED" ? (
          <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-600">
            <span>Safety window elapsed</span>
            <span>Auto-expired</span>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-semibold text-emerald-900">
                {listing.claimedByNgo?.organizationName || "Claimed by NGO"}
              </span>
              <span className="shrink-0 font-bold text-emerald-700">
                {listing.delivery?.status === "PICKED_UP"
                  ? "Picked Up · En Route"
                  : listing.delivery?.status === "DELIVERED"
                  ? "Delivered to NGO"
                  : "Assigned"}
              </span>
            </div>
            {(listing.qrVerifiedAt || listing.delivery?.qrVerified) && (
              <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-800">
                <QrCode className="h-3 w-3" />
                QR Pickup Verified at Supplier
              </div>
            )}
          </div>
        )}

        {showClaimButton && effectiveStatus === "AVAILABLE" && (
          <button
            type="button"
            onClick={() => onClaimClick?.(listing)}
            className="w-full rounded-xl bg-[#EA580C] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#DC4C07] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/40"
          >
            Claim Pickup
          </button>
        )}
      </div>
    </article>
  );
}
