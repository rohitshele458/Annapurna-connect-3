"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BellRing,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Phone,
  PlusCircle,
  QrCode,
  Radio,
  ShieldAlert,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { formatCountdown, useLiveListings } from "@/hooks/useLiveListings";
import { PostSurplusModal } from "@/components/PostSurplusModal";
import { PickupQrBadge } from "@/components/PickupQrBadge";
import { LiveTrackingMap } from "@/components/LiveTrackingMap";
import { DeliveryTimeline } from "@/components/DeliveryTimeline";

function maskPhone(phone: string) {
  if (phone.length <= 6) return phone;
  return `${phone.slice(0, 6)} •••• ${phone.slice(-3)}`;
}

export default function MessDashboardPage() {
  const { user, loading: authLoading, quickDemoLogin } = useAuth();
  const [postOpen, setPostOpen] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [expandedTrackIds, setExpandedTrackIds] = useState<Record<string, boolean>>({});
  const [liveEtas, setLiveEtas] = useState<Record<string, number>>({});

  const isSupplier = user?.role === "MESS";
  const { listings, loading, sseConnected, nowMs, refetch } = useLiveListings({
    status: "ALL",
    mine: true,
    enabled: Boolean(isSupplier),
  });

  if (authLoading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#EA580C]" />
      </div>
    );
  }

  if (!isSupplier) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#EADFD4] bg-white p-8 shadow-xs">
          <Store className="mx-auto h-10 w-10 text-[#EA580C]" />
          <h1 className="mt-4 text-2xl font-extrabold text-[#2B1810]">
            Bulk Supplier Dashboard
          </h1>
          <p className="mt-2 text-sm text-[#6B4C3B]">
            Please sign in with a Bulk Food Supplier account (mess, canteen,
            restaurant, cafe, or banquet kitchen) to post surplus meals, view
            pickup QR codes, and track deliveries live.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={demoLoading}
              onClick={async () => {
                setDemoLoading(true);
                await quickDemoLogin("mess");
                setDemoLoading(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#DC4C07]"
            >
              <Sparkles className="h-4 w-4" />
              {demoLoading ? "Signing in..." : "1-Click Demo Supplier Sign-In"}
            </button>
            <Link
              href="/login/mess"
              className="rounded-xl border border-[#EADFD4] bg-[#FAF4EE] px-5 py-2.5 text-sm font-bold text-[#2B1810]"
            >
              Go to Bulk Supplier Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const availableCount = listings.filter((l) => l.status === "AVAILABLE").length;
  const activeDeliveries = listings.filter(
    (l) => l.delivery && l.delivery.status !== "DELIVERED"
  );
  const deliveredServings = listings
    .filter((l) => l.status === "DELIVERED")
    .reduce((sum, l) => sum + l.servings, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#EADFD4] pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#C2410C]">
              BULK SUPPLIER · {(user.supplierType || "Mess").toUpperCase()}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                sseConnected
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              <Radio className="h-3 w-3" />
              {sseConnected ? "Live Sync" : "Polling"}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-[#2B1810] sm:text-3xl">
            {user.organizationName}
          </h1>
          <p className="mt-0.5 text-sm text-[#6B4C3B]">
            Managed by {user.name} · {user.location} ({user.zone})
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setPostOpen(true)}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#EA580C] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#DC4C07]"
          >
            <PlusCircle className="h-4.5 w-4.5" />
            Post Surplus Batch
          </button>
          <Link
            href="/post"
            className="rounded-2xl border border-[#EADFD4] bg-[#FAF4EE] px-4 py-3 text-sm font-bold text-[#2B1810] hover:border-[#EA580C]"
          >
            Full Post Form
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#EADFD4] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#7A5B49]">
            Live Available Batches
          </p>
          <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#EA580C]">
            {availableCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#EADFD4] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#7A5B49]">
            Active Deliveries Tracked
          </p>
          <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#2B1810]">
            {activeDeliveries.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#EADFD4] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#7A5B49]">
            Servings Delivered Safely
          </p>
          <p className="tabular-nums mt-2 text-3xl font-extrabold text-emerald-700">
            {deliveredServings}
          </p>
        </div>
      </div>

      {/* Empty Active Deliveries Placeholder */}
      {!loading && activeDeliveries.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-[#D8C7B8] bg-[#FAF4EE]/60 p-6 text-center">
          <MapPin className="mx-auto h-7 w-7 text-[#EA580C]/70" />
          <p className="mt-2 text-sm font-extrabold text-[#2B1810]">
            No active deliveries
          </p>
          <p className="mt-0.5 text-xs text-[#6B4C3B]">
            Once an NGO claims one of your surplus batches, live rider tracking
            appears automatically here.
          </p>
        </div>
      )}

      {/* Listings + Track Delivery Panels */}
      <section className="mt-8">
        <h2 className="text-lg font-extrabold text-[#2B1810]">
          Your Posted Surplus Batches &amp; Live Delivery Tracking
        </h2>

        {loading ? (
          <div className="mt-4 space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-2xl border border-[#EADFD4] bg-[#FAF4EE]/60"
              />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#D8C7B8] bg-[#FAF4EE]/60 p-8 text-center">
            <p className="text-sm font-bold text-[#2B1810]">
              No surplus meals posted yet from {user.organizationName}.
            </p>
            <button
              type="button"
              onClick={() => setPostOpen(true)}
              className="mt-3 rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-bold text-white"
            >
              Post Your First Batch
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            {listings.map((item) => {
              const countdown = formatCountdown(item.expiresAt, nowMs);
              const delivery = item.delivery;
              const currentEta = delivery
                ? liveEtas[delivery.id] ?? delivery.etaMinutes
                : 99;
              const isPrePickup =
                delivery &&
                (delivery.status === "ASSIGNED" ||
                  delivery.status === "ARRIVED_PICKUP");
              const riderNearPickup = Boolean(
                isPrePickup && currentEta <= 5
              );
              const pickupDone = Boolean(
                delivery &&
                  ["PICKED_UP", "IN_TRANSIT", "ARRIVED_DROP", "DELIVERED"].includes(
                    delivery.status
                  )
              );
              const showTrackPanel =
                delivery &&
                (expandedTrackIds[item.id] ??
                  delivery.status !== "DELIVERED");

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#EADFD4] bg-white p-5 shadow-2xs"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-[#EADFD4] bg-[#FAF4EE] px-2.5 py-0.5 text-xs font-bold text-[#2B1810]">
                          {item.supplierType || "Mess"}
                        </span>
                        <span className="rounded-full border border-[#EADFD4] bg-white px-2.5 py-0.5 text-xs font-bold text-[#6B4C3B]">
                          {item.dietaryTag}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            item.status === "AVAILABLE"
                              ? "bg-orange-100 text-[#C2410C]"
                              : item.status === "DELIVERED"
                              ? "bg-emerald-100 text-emerald-800"
                              : item.status === "EXPIRED"
                              ? "bg-stone-100 text-stone-600"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {item.status.replace("_", " ")}
                        </span>
                        <span className="tabular-nums text-xs font-bold text-[#6B4C3B]">
                          Feeds ~{item.servings} ({item.estimatedKg} kg)
                        </span>
                      </div>

                      <h3 className="text-lg font-extrabold text-[#2B1810]">
                        {item.title}
                      </h3>
                      <p className="flex items-center gap-1.5 text-xs text-[#6B4C3B]">
                        <MapPin className="h-3.5 w-3.5 text-[#EA580C]" />
                        {item.pickupLocation}
                      </p>
                      {item.allergenNotes && (
                        <p className="flex items-center gap-1.5 text-xs text-amber-800">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          {item.allergenNotes}
                        </p>
                      )}
                    </div>

                    {/* Right handoff status + Pickup QR */}
                    <div className="flex flex-col gap-2.5 rounded-xl border border-[#EADFD4] bg-[#FAF4EE]/70 p-3.5 lg:min-w-[340px]">
                      <PickupQrBadge
                        listingId={item.id}
                        token={item.pickupQrToken}
                        supplierName={item.messName}
                        title={item.title}
                        qrVerifiedAt={item.qrVerifiedAt}
                      />

                      {item.status === "AVAILABLE" ? (
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#6B4C3B]">
                            <Clock className="h-3.5 w-3.5 text-[#EA580C]" />
                            Time Remaining
                          </span>
                          <span
                            className={`tabular-nums font-extrabold ${
                              countdown.urgent
                                ? "text-red-700"
                                : "text-[#2B1810]"
                            }`}
                          >
                            {countdown.expired ? "Expired" : countdown.label}
                          </span>
                        </div>
                      ) : item.status === "EXPIRED" ? (
                        <p className="text-xs font-semibold text-stone-600">
                          Freshness window elapsed before claim.
                        </p>
                      ) : (
                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800">
                              <CheckCircle2 className="h-4 w-4" />
                              {item.claimedByNgo?.organizationName ||
                                "Partner NGO"}
                            </span>
                            {delivery && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedTrackIds((prev) => ({
                                    ...prev,
                                    [item.id]: !showTrackPanel,
                                  }))
                                }
                                className="rounded-lg bg-[#EA580C] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#DC4C07]"
                              >
                                {showTrackPanel ? "Hide Map" : "Track Delivery"}
                              </button>
                            )}
                          </div>

                          {delivery?.rider && (
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[#2B1810]">
                              <span className="inline-flex items-center gap-1.5">
                                <Truck className="h-3.5 w-3.5 text-[#EA580C]" />
                                {delivery.rider.name}
                              </span>
                              <a
                                href={`tel:${delivery.rider.phone}`}
                                className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#EA580C] hover:underline"
                                title="Tap to call rider"
                              >
                                <Phone className="h-3 w-3" />
                                {maskPhone(delivery.rider.phone)}
                              </a>
                            </div>
                          )}

                          {delivery?.pickupOtp && !pickupDone && (
                            <p className="font-mono text-[11px] font-bold text-[#6B4C3B]">
                              Handoff OTP: {delivery.pickupOtp}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Supplier Notifications + Track Delivery Panel */}
                  {delivery && showTrackPanel && (
                    <div className="mt-5 space-y-3 border-t border-[#EADFD4] pt-5">
                      {riderNearPickup && (
                        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900">
                          <BellRing className="h-4 w-4 shrink-0 text-[#EA580C]" />
                          Rider is ~{currentEta} min away — please keep containers
                          ready at {item.pickupLocation}.
                        </div>
                      )}

                      {pickupDone && delivery.status !== "DELIVERED" && (
                        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-900">
                          <QrCode className="h-4 w-4 shrink-0 text-emerald-700" />
                          Pickup complete! Rider is en route to{" "}
                          {delivery.dropoffOrgName}.
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[#EA580C]">
                          Track Delivery
                        </span>
                        <span className="tabular-nums text-xs font-bold text-[#6B4C3B]">
                          Status: {delivery.status.replace("_", " ")}
                        </span>
                      </div>

                      <DeliveryTimeline status={delivery.status} />

                      <LiveTrackingMap
                        deliveryId={delivery.id}
                        mode="supplier"
                        status={delivery.status}
                        pickup={{
                          name: item.messName,
                          type: item.supplierType || "Mess",
                          address: item.pickupLocation,
                          lat: delivery.pickupLatitude ?? item.latitude,
                          lng: delivery.pickupLongitude ?? item.longitude,
                        }}
                        dropoff={{
                          name: delivery.dropoffOrgName,
                          address: delivery.dropoffLocation,
                          lat:
                            delivery.dropoffLatitude ??
                            item.claimedByNgo?.latitude,
                          lng:
                            delivery.dropoffLongitude ??
                            item.claimedByNgo?.longitude,
                        }}
                        initialRiderLocation={delivery.riderLocation}
                        initialEtaMinutes={delivery.etaMinutes}
                        initialDistanceKm={delivery.routeDistanceKm}
                        onStatusBroadcast={() => refetch()}
                        onTrackingTelemetry={(t) =>
                          setLiveEtas((prev) => ({
                            ...prev,
                            [delivery.id]: t.etaMinutes,
                          }))
                        }
                        heightClass="h-[260px]"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <PostSurplusModal
        open={postOpen}
        onClose={() => setPostOpen(false)}
        onSuccess={refetch}
      />
    </div>
  );
}
