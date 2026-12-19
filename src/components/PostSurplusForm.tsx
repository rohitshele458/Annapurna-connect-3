"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  Sparkles,
  Utensils,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { SUPPLIER_TYPES } from "@/lib/types";

interface PostSurplusFormProps {
  onSuccess?: () => void;
  compact?: boolean;
}

export function PostSurplusForm({
  onSuccess,
  compact = false,
}: PostSurplusFormProps) {
  const { user, quickDemoLogin } = useAuth();
  const isMess = user?.role === "MESS";

  const [title, setTitle] = useState("");
  const [servings, setServings] = useState("40");
  const [estimatedKg, setEstimatedKg] = useState("12.8");
  const [messName, setMessName] = useState("");
  const [supplierType, setSupplierType] = useState("Mess");
  const [pickupLocation, setPickupLocation] = useState("");
  const [zone, setZone] = useState("North Campus");
  const [preparedMinutesAgo, setPreparedMinutesAgo] = useState("15");
  const [shelfLifeMinutes, setShelfLifeMinutes] = useState("150");
  const [dietaryTag, setDietaryTag] = useState<"Veg" | "Vegan" | "Jain">("Veg");
  const [allergenNotes, setAllergenNotes] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [signingInDemo, setSigningInDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role === "MESS") {
      setMessName((prev) => prev || user.organizationName);
      setSupplierType(user.supplierType || "Mess");
      setPickupLocation((prev) => prev || user.location);
      setZone(user.zone || "North Campus");
    }
  }, [user]);

  const handleServingsChange = (val: string) => {
    setServings(val);
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) {
      setEstimatedKg((num * 0.32).toFixed(1));
    }
  };

  const expiresPreview = useMemo(() => {
    const ago = Number(preparedMinutesAgo) || 0;
    const shelf = Number(shelfLifeMinutes) || 120;
    const preparedAt = new Date(Date.now() - ago * 60000);
    const expiresAt = new Date(preparedAt.getTime() + shelf * 60000);
    const remainingMins = Math.round((expiresAt.getTime() - Date.now()) / 60000);
    return {
      timeString: expiresAt.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      remainingMins,
    };
  }, [preparedMinutesAgo, shelfLifeMinutes]);

  const handleDemoMessSignIn = async () => {
    setSigningInDemo(true);
    setError(null);
    try {
      await quickDemoLogin("mess");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in.");
    } finally {
      setSigningInDemo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!title.trim() || title.trim().length < 3) {
      setError("Please enter the food item name (at least 3 characters).");
      return;
    }

    const ago = Math.max(0, Number(preparedMinutesAgo) || 0);
    const preparedAt = new Date(Date.now() - ago * 60000).toISOString();

    setSubmitting(true);
    try {
      const res = await fetch("/api/food-listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          servings: Number(servings),
          estimatedKg: Number(estimatedKg),
          messName: messName.trim(),
          supplierType,
          pickupLocation: pickupLocation.trim(),
          zone: zone.trim(),
          preparedAt,
          shelfLifeMinutes: Number(shelfLifeMinutes),
          dietaryTag,
          allergenNotes: allergenNotes.trim() || null,
          description: description.trim() || null,
          imageUrl: imageUrl.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to publish surplus food.");
      }

      setSuccessMsg(
        `"${data.listing.title}" is now live! Pickup QR Code: ${data.listing.pickupQrToken}`
      );
      setTitle("");
      setAllergenNotes("");
      setDescription("");
      setImageUrl("");
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {!isMess && (
        <div className="rounded-2xl border border-orange-200 bg-[#FAF4EE] p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]" />
              <div>
                <p className="text-sm font-extrabold text-[#2B1810]">
                  Bulk Supplier Authentication Required
                </p>
                <p className="text-xs text-[#6B4C3B]">
                  {user
                    ? `Signed in as ${user.role}. Switch to a Bulk Supplier account to post surplus food.`
                    : "Sign in as a verified mess, canteen, restaurant, cafe, or bulk kitchen to publish listings."}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={signingInDemo}
                onClick={handleDemoMessSignIn}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#DC4C07] disabled:opacity-60"
              >
                {signingInDemo ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Demo Supplier Sign-In
              </button>
              <Link
                href="/login/mess"
                className="rounded-xl border border-[#EADFD4] bg-white px-3 py-2 text-xs font-bold text-[#2B1810] hover:border-[#EA580C]"
              >
                Supplier Login
              </Link>
            </div>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="food-title"
              className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
            >
              Food Item Name *
            </label>
            <input
              id="food-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Dal Tadka & Steamed Jeera Rice"
              className="mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm text-[#2B1810] placeholder:text-[#A38777] focus:border-[#EA580C] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="food-servings"
              className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
            >
              Estimated Servings (Feeds X people) *
            </label>
            <input
              id="food-servings"
              type="number"
              min={5}
              max={2000}
              required
              value={servings}
              onChange={(e) => handleServingsChange(e.target.value)}
              className="tabular-nums mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#2B1810] focus:border-[#EA580C] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="food-kg"
              className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
            >
              Estimated Weight (kg)
            </label>
            <input
              id="food-kg"
              type="number"
              step="0.5"
              min={1}
              max={1000}
              value={estimatedKg}
              onChange={(e) => setEstimatedKg(e.target.value)}
              className="tabular-nums mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#2B1810] focus:border-[#EA580C] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="mess-name"
              className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
            >
              Supplier Name *
            </label>
            <input
              id="mess-name"
              type="text"
              required
              value={messName}
              onChange={(e) => setMessName(e.target.value)}
              placeholder="e.g. Hostel-4 Mess / Spice Courtyard Bistro"
              className="mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm text-[#2B1810] focus:border-[#EA580C] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="supplier-type"
              className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
            >
              Supplier Type *
            </label>
            <select
              id="supplier-type"
              value={supplierType}
              onChange={(e) => setSupplierType(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm text-[#2B1810] focus:border-[#EA580C] focus:outline-none"
            >
              {SUPPLIER_TYPES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="pickup-zone"
              className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
            >
              Zone
            </label>
            <select
              id="pickup-zone"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm text-[#2B1810] focus:border-[#EA580C] focus:outline-none"
            >
              <option value="North Campus">North Campus</option>
              <option value="Central Campus">Central Campus</option>
              <option value="South Extension">South Extension</option>
              <option value="East City Hub">East City Hub</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pickup-location"
              className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
            >
              Exact Pickup Location / Entrance *
            </label>
            <input
              id="pickup-location"
              type="text"
              required
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              placeholder="Loading bay, side gate, or service counter"
              className="mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm text-[#2B1810] focus:border-[#EA580C] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="prepared-ago"
              className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
            >
              Prepared Time
            </label>
            <select
              id="prepared-ago"
              value={preparedMinutesAgo}
              onChange={(e) => setPreparedMinutesAgo(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm text-[#2B1810] focus:border-[#EA580C] focus:outline-none"
            >
              <option value="0">Just prepared (0 mins ago)</option>
              <option value="15">15 mins ago</option>
              <option value="30">30 mins ago</option>
              <option value="45">45 mins ago</option>
              <option value="60">1 hour ago</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="shelf-life"
              className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
            >
              Safe Shelf-Life Duration
            </label>
            <select
              id="shelf-life"
              value={shelfLifeMinutes}
              onChange={(e) => setShelfLifeMinutes(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm text-[#2B1810] focus:border-[#EA580C] focus:outline-none"
            >
              <option value="90">1.5 hours (90 mins)</option>
              <option value="120">2 hours (120 mins)</option>
              <option value="150">2.5 hours (150 mins)</option>
              <option value="180">3 hours (180 mins)</option>
              <option value="240">4 hours (240 mins)</option>
            </select>
          </div>
        </div>

        {/* Computed expiry preview */}
        <div className="flex items-center justify-between rounded-xl border border-[#EADFD4] bg-[#FAF4EE] px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#6B4C3B]">
            <Clock className="h-3.5 w-3.5 text-[#EA580C]" />
            Server-verified freshness window:
          </span>
          <span className="tabular-nums font-extrabold text-[#2B1810]">
            {expiresPreview.remainingMins > 0
              ? `Expires at ${expiresPreview.timeString} (${expiresPreview.remainingMins} mins left)`
              : "Invalid window"}
          </span>
        </div>

        {/* Dietary Category */}
        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]">
            Dietary Classification
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {(["Veg", "Vegan", "Jain"] as const).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setDietaryTag(tag)}
                className={`rounded-xl border py-2 text-xs font-bold transition-all ${
                  dietaryTag === tag
                    ? "border-[#EA580C] bg-[#EA580C] text-white shadow-2xs"
                    : "border-[#EADFD4] bg-white text-[#2B1810] hover:bg-[#FAF4EE]"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="allergen-notes"
            className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
          >
            Dietary & Allergen Notes
          </label>
          <input
            id="allergen-notes"
            type="text"
            value={allergenNotes}
            onChange={(e) => setAllergenNotes(e.target.value)}
            placeholder="e.g. Contains ghee/dairy. Nut-free, packed in steel cambros."
            className="mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm text-[#2B1810] placeholder:text-[#A38777] focus:border-[#EA580C] focus:outline-none"
          />
        </div>

        {!compact && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prep-notes"
                className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
              >
                Packaging / Handling Notes (Optional)
              </label>
              <input
                id="prep-notes"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="3 sealed thermal containers, serving ladles included"
                className="mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm text-[#2B1810] placeholder:text-[#A38777] focus:border-[#EA580C] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="photo-url"
                className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
              >
                Photo URL (Optional)
              </label>
              <input
                id="photo-url"
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1.5 w-full rounded-xl border border-[#EADFD4] bg-white px-3.5 py-2.5 text-sm text-[#2B1810] placeholder:text-[#A38777] focus:border-[#EA580C] focus:outline-none"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !isMess}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#DC4C07] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Utensils className="h-4 w-4" />
          )}
          Publish Surplus Food to Live Feed
        </button>
      </form>
    </div>
  );
}
