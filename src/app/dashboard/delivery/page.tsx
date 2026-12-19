"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Compass,
  Loader2,
  MapPin,
  Navigation,
  PackageCheck,
  QrCode,
  Radio,
  Sparkles,
  Truck,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { QrPickupScanner } from "@/components/QrPickupScanner";
import { LiveTrackingMap } from "@/components/LiveTrackingMap";
import { DeliveryTimeline } from "@/components/DeliveryTimeline";
import type {
  DeliveryStatus,
  FoodListingDTO,
  RiderLocationDTO,
} from "@/lib/types";

interface DeliveryWithListing {
  id: string;
  foodListingId: string;
  riderId: string | null;
  pickupMode: string;
  status: DeliveryStatus;
  qrVerified: boolean;
  verificationMethod: string | null;
  pickupOtp: string | null;
  pickupLatitude: number | null;
  pickupLongitude: number | null;
  dropoffLatitude: number | null;
  dropoffLongitude: number | null;
  dropoffLocation: string;
  dropoffOrgName: string;
  routeDistanceKm: number;
  etaMinutes: number;
  assignedAt: string;
  arrivedPickupAt: string | null;
  pickedUpAt: string | null;
  arrivedDropAt: string | null;
  deliveredAt: string | null;
  notes: string | null;
  rider?: {
    id: string;
    name: string;
    phone: string;
    organizationName: string;
    vehicleInfo: string | null;
  } | null;
  riderLocation?: RiderLocationDTO | null;
  foodListing: FoodListingDTO;
}

export default function DeliveryDashboardPage() {
  const { user, loading: authLoading, quickDemoLogin } = useAuth();
  const [deliveries, setDeliveries] = useState<DeliveryWithListing[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [shareLiveLocation, setShareLiveLocation] = useState(true);
  const [telemetry, setTelemetry] = useState<{
    etaMinutes: number;
    distanceKm: number;
    nextTurn: string;
  } | null>(null);
  const [otpModalRunId, setOtpModalRunId] = useState<string | null>(null);
  const [otpOrQrInput, setOtpOrQrInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDelivery = user?.role === "DELIVERY";

  const fetchDeliveries = useCallback(async () => {
    if (!isDelivery) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/deliveries?mine=true", {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load deliveries.");
      setDeliveries(data.deliveries || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setLoading(false);
    }
  }, [isDelivery]);

  useEffect(() => {
    fetchDeliveries();
  }, [fetchDeliveries]);

  useEffect(() => {
    if (!isDelivery) return;
    const source = new EventSource("/api/events");
    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.type && parsed.type !== "connected") {
          fetchDeliveries();
        }
      } catch {
        // Ignore
      }
    };
    return () => source.close();
  }, [isDelivery, fetchDeliveries]);

  const activeRuns = deliveries.filter((d) => d.status !== "DELIVERED");
  const completedRuns = deliveries.filter((d) => d.status === "DELIVERED");

  const focusedRun =
    activeRuns.find((r) => r.id === selectedRunId) || activeRuns[0] || null;

  const handleMilestoneUpdate = async (
    deliveryId: string,
    targetStatus: DeliveryStatus,
    extra?: { qrToken?: string; otp?: string }
  ) => {
    setUpdatingId(deliveryId);
    setError(null);
    try {
      const res = await fetch(`/api/deliveries/${deliveryId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: targetStatus,
          ...(extra?.qrToken ? { qrToken: extra.qrToken } : {}),
          ...(extra?.otp ? { otp: extra.otp } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Status update failed.");
      }
      setOtpModalRunId(null);
      setOtpOrQrInput("");
      await fetchDeliveries();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update milestone."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleVerifyPickupSubmit = async (
    e: React.FormEvent,
    deliveryId: string
  ) => {
    e.preventDefault();
    const val = otpOrQrInput.trim();
    if (!val) {
      await handleMilestoneUpdate(deliveryId, "PICKED_UP");
      return;
    }
    if (/^\d{4}$/.test(val)) {
      await handleMilestoneUpdate(deliveryId, "PICKED_UP", { otp: val });
    } else {
      await handleMilestoneUpdate(deliveryId, "PICKED_UP", { qrToken: val });
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#EA580C]" />
      </div>
    );
  }

  if (!isDelivery) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#EADFD4] bg-white p-8 shadow-xs">
          <Truck className="mx-auto h-10 w-10 text-amber-800" />
          <h1 className="mt-4 text-2xl font-extrabold text-[#2B1810]">
            Delivery Partner Dispatch
          </h1>
          <p className="mt-2 text-sm text-[#6B4C3B]">
            Sign in with a Delivery Partner account to share live GPS tracking,
            scan supplier pickup QR codes, and update transit milestones.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={demoLoading}
              onClick={async () => {
                setDemoLoading(true);
                await quickDemoLogin("delivery");
                setDemoLoading(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#DC4C07]"
            >
              <Sparkles className="h-4 w-4" />
              {demoLoading ? "Signing in..." : "1-Click Demo Rider Sign-In"}
            </button>
            <Link
              href="/login/delivery"
              className="rounded-xl border border-[#EADFD4] bg-[#FAF4EE] px-5 py-2.5 text-sm font-bold text-[#2B1810]"
            >
              Go to Delivery Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const assignedQrSuggestions = activeRuns
    .filter(
      (d) =>
        (d.status === "ASSIGNED" || d.status === "ARRIVED_PICKUP") &&
        d.foodListing.pickupQrToken
    )
    .map((d) => ({
      token: d.foodListing.pickupQrToken,
      label: d.foodListing.messName,
    }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#EADFD4] pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              DELIVERY PARTNER FLEET
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
              <Radio className="h-3 w-3" />
              Live GPS Dispatch
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-[#2B1810] sm:text-3xl">
            {user.name} · {user.organizationName}
          </h1>
          <p className="mt-0.5 text-sm text-[#6B4C3B]">
            {user.vehicleInfo || "Rescue Vehicle"} · Base: {user.location}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {focusedRun && (
            <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-2xl border border-[#EADFD4] bg-white px-4 py-2.5 text-xs font-bold text-[#2B1810] shadow-2xs">
              <input
                type="checkbox"
                checked={shareLiveLocation}
                onChange={(e) => setShareLiveLocation(e.target.checked)}
                className="h-4 w-4 accent-[#EA580C]"
              />
              <span>Share Live Location</span>
            </label>
          )}
          <div className="rounded-2xl border border-[#EADFD4] bg-white px-4 py-2.5">
            <p className="text-[10px] font-bold uppercase text-[#7A5B49]">
              Active Runs
            </p>
            <p className="tabular-nums text-xl font-extrabold text-[#EA580C]">
              {activeRuns.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EADFD4] bg-white px-4 py-2.5">
            <p className="text-[10px] font-bold uppercase text-[#7A5B49]">
              Completed
            </p>
            <p className="tabular-nums text-xl font-extrabold text-emerald-700">
              {completedRuns.length}
            </p>
          </div>
        </div>
      </div>

      {/* Full-Width Live Tracking Map for Active Run */}
      <section className="mt-6">
        {loading ? (
          <div className="h-[360px] animate-pulse rounded-3xl border border-[#EADFD4] bg-[#FAF4EE]" />
        ) : !focusedRun ? (
          <div className="rounded-3xl border border-dashed border-[#D8C7B8] bg-[#FAF4EE]/70 p-10 text-center">
            <MapPin className="mx-auto h-10 w-10 text-[#EA580C]/70" />
            <h2 className="mt-3 text-lg font-extrabold text-[#2B1810]">
              No active deliveries
            </h2>
            <p className="mt-1 text-sm text-[#6B4C3B]">
              When an NGO claims a surplus food batch and dispatches a rescue
              run, live two-leg GPS navigation will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="rounded-3xl border border-[#EADFD4] bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                  Active Run Live Navigation
                </p>
                <h2 className="text-xl font-extrabold text-[#2B1810]">
                  {focusedRun.foodListing.title}
                </h2>
              </div>

              {activeRuns.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {activeRuns.map((run) => (
                    <button
                      key={run.id}
                      type="button"
                      onClick={() => setSelectedRunId(run.id)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                        run.id === focusedRun.id
                          ? "border-[#EA580C] bg-[#EA580C] text-white"
                          : "border-[#EADFD4] bg-[#FAF4EE] text-[#2B1810]"
                      }`}
                    >
                      {run.foodListing.messName}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {shareLiveLocation && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs text-blue-950">
                <span className="font-semibold">
                  High-accuracy GPS broadcasting is{" "}
                  <strong>ON</strong> (every 3–5s). Stops automatically when
                  marked Delivered.
                </span>
                <span className="tabular-nums inline-flex items-center gap-1.5 font-bold">
                  <Compass className="h-3.5 w-3.5 text-blue-700" />
                  {telemetry
                    ? `${telemetry.distanceKm} km · ~${telemetry.etaMinutes} min · ${telemetry.nextTurn}`
                    : `${focusedRun.routeDistanceKm} km · ~${focusedRun.etaMinutes} min`}
                </span>
              </div>
            )}

            <LiveTrackingMap
              deliveryId={focusedRun.id}
              mode="rider"
              status={focusedRun.status}
              pickup={{
                name: focusedRun.foodListing.messName,
                type: focusedRun.foodListing.supplierType || "Mess",
                address: focusedRun.foodListing.pickupLocation,
                lat:
                  focusedRun.pickupLatitude ?? focusedRun.foodListing.latitude,
                lng:
                  focusedRun.pickupLongitude ??
                  focusedRun.foodListing.longitude,
              }}
              dropoff={{
                name: focusedRun.dropoffOrgName,
                address: focusedRun.dropoffLocation,
                lat:
                  focusedRun.dropoffLatitude ??
                  focusedRun.foodListing.claimedByNgo?.latitude,
                lng:
                  focusedRun.dropoffLongitude ??
                  focusedRun.foodListing.claimedByNgo?.longitude,
              }}
              initialRiderLocation={focusedRun.riderLocation}
              initialEtaMinutes={focusedRun.etaMinutes}
              initialDistanceKm={focusedRun.routeDistanceKm}
              shareLiveLocation={shareLiveLocation}
              onStatusBroadcast={() => fetchDeliveries()}
              onTrackingTelemetry={(t) =>
                setTelemetry({
                  etaMinutes: t.etaMinutes,
                  distanceKm: t.distanceKm,
                  nextTurn: t.nextTurn,
                })
              }
              heightClass="h-[340px] lg:h-[420px]"
            />
          </div>
        )}
      </section>

      {/* QR Pickup Verification Scanner */}
      <div className="mt-6">
        <QrPickupScanner
          suggestedTokens={assignedQrSuggestions}
          onVerified={fetchDeliveries}
        />
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
          {error}
        </div>
      )}

      {/* Active Run Milestone Cards */}
      {activeRuns.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-extrabold text-[#2B1810]">
            Run Milestones &amp; Route Controls
          </h2>
          <div className="mt-4 space-y-5">
            {activeRuns.map((run) => (
              <div
                key={run.id}
                className="rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#C2410C]">
                        {run.riderId
                          ? run.status.replace("_", " ")
                          : "Open Pool — Accept Run"}
                      </span>
                      <span className="rounded-full border border-[#EADFD4] bg-[#FAF4EE] px-2.5 py-0.5 text-xs font-bold text-[#2B1810]">
                        {run.foodListing.supplierType || "Mess"}
                      </span>
                      {run.qrVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                          <QrCode className="h-3 w-3" />
                          QR / OTP Verified
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-xl font-extrabold text-[#2B1810]">
                      {run.foodListing.title}
                    </h3>
                    <p className="tabular-nums text-xs font-semibold text-[#6B4C3B]">
                      Feeds ~{run.foodListing.servings} people ·{" "}
                      {run.foodListing.estimatedKg} kg ·{" "}
                      {run.foodListing.dietaryTag}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 rounded-2xl bg-[#FAF4EE] px-4 py-2.5 text-xs">
                    <Navigation className="h-4 w-4 text-[#EA580C]" />
                    <div>
                      <p className="tabular-nums font-extrabold text-[#2B1810]">
                        {run.routeDistanceKm} km remaining
                      </p>
                      <p className="tabular-nums text-[#6B4C3B]">
                        ETA ~{run.etaMinutes} mins
                      </p>
                    </div>
                  </div>
                </div>

                {/* Pickup -> Dropoff Route Box */}
                <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-[#EADFD4] bg-[#FFFDF9] p-4 md:grid-cols-2">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                    <div className="text-xs">
                      <p className="font-bold uppercase tracking-wider text-[#7A5B49]">
                        1. Pickup ({run.foodListing.supplierType || "Supplier"})
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#2B1810]">
                        {run.foodListing.messName}
                      </p>
                      <p className="text-[#6B4C3B]">
                        {run.foodListing.pickupLocation} ({run.foodListing.zone})
                      </p>
                      <p className="mt-1 font-mono text-[11px] font-bold text-[#EA580C]">
                        QR: {run.foodListing.pickupQrToken}
                        {run.pickupOtp ? ` · OTP: ${run.pickupOtp}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 border-t border-[#EADFD4] pt-3 md:border-l md:border-t-0 md:pl-4 md:pt-0">
                    <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <div className="text-xs">
                      <p className="font-bold uppercase tracking-wider text-[#7A5B49]">
                        2. Drop-Off (Partner NGO)
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#2B1810]">
                        {run.dropoffOrgName}
                      </p>
                      <p className="text-[#6B4C3B]">{run.dropoffLocation}</p>
                    </div>
                  </div>
                </div>

                {/* 5-Stage Timeline */}
                <div className="mt-5 space-y-4">
                  <DeliveryTimeline status={run.status} />

                  {/* Inline QR / OTP Verification Form when clicking Picked Up */}
                  {otpModalRunId === run.id && (
                    <form
                      onSubmit={(e) => handleVerifyPickupSubmit(e, run.id)}
                      className="flex flex-col gap-2 rounded-2xl border border-orange-200 bg-[#FAF4EE] p-3.5 sm:flex-row sm:items-center"
                    >
                      <input
                        type="text"
                        value={otpOrQrInput}
                        onChange={(e) => setOtpOrQrInput(e.target.value)}
                        placeholder={`Enter QR (${run.foodListing.pickupQrToken}) or 4-digit OTP (${run.pickupOtp || "----"})`}
                        className="flex-1 rounded-xl border border-[#EADFD4] bg-white px-3 py-2 font-mono text-xs text-[#2B1810]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={updatingId === run.id}
                          className="rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-bold text-white hover:bg-[#DC4C07]"
                        >
                          Verify &amp; Mark Picked Up
                        </button>
                        <button
                          type="button"
                          onClick={() => setOtpModalRunId(null)}
                          className="rounded-xl border border-[#EADFD4] bg-white px-3 py-2 text-xs font-bold text-[#6B4C3B]"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Milestone Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#6B4C3B]">
                      <Clock className="h-3.5 w-3.5" />
                      {run.pickedUpAt
                        ? `Picked up at ${new Date(
                            run.pickedUpAt
                          ).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}`
                        : `Assigned at ${new Date(
                            run.assignedAt
                          ).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}`}
                    </span>

                    <div className="flex flex-wrap gap-2">
                      {!run.riderId && run.status === "ASSIGNED" && (
                        <button
                          type="button"
                          disabled={updatingId === run.id}
                          onClick={() =>
                            handleMilestoneUpdate(run.id, "ASSIGNED")
                          }
                          className="rounded-xl border border-[#EA580C] bg-white px-4 py-2 text-xs font-bold text-[#EA580C] hover:bg-orange-50"
                        >
                          Accept Run
                        </button>
                      )}

                      {run.status === "ASSIGNED" && (
                        <button
                          type="button"
                          disabled={updatingId === run.id}
                          onClick={() =>
                            handleMilestoneUpdate(run.id, "ARRIVED_PICKUP")
                          }
                          className="rounded-xl bg-[#2B1810] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#3F2418] disabled:opacity-60"
                        >
                          Arrived at Pickup
                        </button>
                      )}

                      {(run.status === "ASSIGNED" ||
                        run.status === "ARRIVED_PICKUP") && (
                        <button
                          type="button"
                          disabled={updatingId === run.id}
                          onClick={() => setOtpModalRunId(run.id)}
                          className="rounded-xl bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#DC4C07] disabled:opacity-60"
                        >
                          Picked Up (QR / OTP)
                        </button>
                      )}

                      {(run.status === "PICKED_UP" ||
                        run.status === "IN_TRANSIT") && (
                        <button
                          type="button"
                          disabled={updatingId === run.id}
                          onClick={() =>
                            handleMilestoneUpdate(run.id, "ARRIVED_DROP")
                          }
                          className="rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-60"
                        >
                          Arrived at Drop
                        </button>
                      )}

                      {(run.status === "PICKED_UP" ||
                        run.status === "IN_TRANSIT" ||
                        run.status === "ARRIVED_DROP") && (
                        <button
                          type="button"
                          disabled={updatingId === run.id}
                          onClick={() =>
                            handleMilestoneUpdate(run.id, "DELIVERED")
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Delivered
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Completed Runs */}
      {completedRuns.length > 0 && (
        <section className="mt-10 border-t border-[#EADFD4] pt-8">
          <h2 className="text-base font-extrabold text-[#2B1810]">
            Completed Deliveries ({completedRuns.length})
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {completedRuns.map((run) => (
              <div
                key={run.id}
                className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    Delivered to {run.dropoffOrgName}
                  </span>
                  <span className="tabular-nums font-semibold text-[#6B4C3B]">
                    {run.deliveredAt
                      ? new Date(run.deliveredAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "Completed"}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#2B1810]">
                  {run.foodListing.title} (~{run.foodListing.servings} servings)
                </p>
                <p className="mt-0.5 text-[#6B4C3B]">
                  {run.foodListing.messName} ({run.foodListing.supplierType}) →{" "}
                  {run.dropoffLocation}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
