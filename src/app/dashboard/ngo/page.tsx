"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BellRing,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HeartHandshake,
  Loader2,
  MapPin,
  Radio,
  Sparkles,
  Truck,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { formatCountdown, useLiveListings } from "@/hooks/useLiveListings";
import { FoodCard } from "@/components/FoodCard";
import { ClaimPickupModal } from "@/components/ClaimPickupModal";
import { LiveTrackingMap } from "@/components/LiveTrackingMap";
import { DeliveryTimeline } from "@/components/DeliveryTimeline";
import type { FoodListingDTO } from "@/lib/types";

export default function NgoDashboardPage() {
  const { user, loading: authLoading, quickDemoLogin } = useAuth();
  const [demoLoading, setDemoLoading] = useState(false);
  const [selectedForClaim, setSelectedForClaim] =
    useState<FoodListingDTO | null>(null);

  const [impactTargetId, setImpactTargetId] = useState<string | null>(null);
  const [mealsServedInput, setMealsServedInput] = useState("");
  const [impactNotesInput, setImpactNotesInput] = useState("");
  const [savingImpact, setSavingImpact] = useState(false);
  const [impactFeedback, setImpactFeedback] = useState<string | null>(null);
  const [liveEtas, setLiveEtas] = useState<Record<string, number>>({});

  const isNgo = user?.role === "NGO";

  const availableFeed = useLiveListings({
    status: "AVAILABLE",
    enabled: Boolean(isNgo),
  });
  const myClaimsFeed = useLiveListings({
    status: "ALL",
    mine: true,
    enabled: Boolean(isNgo),
  });

  if (authLoading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#EA580C]" />
      </div>
    );
  }

  if (!isNgo) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#EADFD4] bg-white p-8 shadow-xs">
          <HeartHandshake className="mx-auto h-10 w-10 text-emerald-700" />
          <h1 className="mt-4 text-2xl font-extrabold text-[#2B1810]">
            NGO Partner Dashboard
          </h1>
          <p className="mt-2 text-sm text-[#6B4C3B]">
            Sign in with a verified NGO account to browse available pickups,
            track incoming deliveries live, and log community meals served.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={demoLoading}
              onClick={async () => {
                setDemoLoading(true);
                await quickDemoLogin("ngo");
                setDemoLoading(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#DC4C07]"
            >
              <Sparkles className="h-4 w-4" />
              {demoLoading ? "Signing in..." : "1-Click Demo NGO Sign-In"}
            </button>
            <Link
              href="/login/ngo"
              className="rounded-xl border border-[#EADFD4] bg-[#FAF4EE] px-5 py-2.5 text-sm font-bold text-[#2B1810]"
            >
              Go to NGO Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalClaimedMeals = myClaimsFeed.listings.reduce(
    (sum, item) => sum + (item.impactMealsLogged ?? item.servings),
    0
  );
  const incomingDeliveries = myClaimsFeed.listings.filter(
    (item) => item.delivery && item.delivery.status !== "DELIVERED"
  );

  const handleSaveImpact = async (e: React.FormEvent, listingId: string) => {
    e.preventDefault();
    setSavingImpact(true);
    setImpactFeedback(null);
    try {
      const res = await fetch(`/api/food-listings/${listingId}/impact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          impactMealsLogged: Number(mealsServedInput),
          impactNotes: impactNotesInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save impact.");
      setImpactFeedback("Confirmed received & meal distribution impact logged!");
      setImpactTargetId(null);
      setMealsServedInput("");
      setImpactNotesInput("");
      myClaimsFeed.refetch();
    } catch (err) {
      setImpactFeedback(
        err instanceof Error ? err.message : "Could not log impact."
      );
    } finally {
      setSavingImpact(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#EADFD4] pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              VERIFIED NGO PORTAL
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF4EE] px-2.5 py-1 text-[11px] font-bold text-[#6B4C3B]">
              <Radio className="h-3 w-3 text-emerald-600" />
              {availableFeed.sseConnected ? "Live Dispatch Feed" : "Syncing"}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-[#2B1810] sm:text-3xl">
            {user.organizationName}
          </h1>
          <p className="mt-0.5 text-sm text-[#6B4C3B]">
            Coordinator: {user.name} · Drop-off Kitchen: {user.location}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#EADFD4] bg-white px-4 py-3">
            <p className="text-[11px] font-bold uppercase text-[#7A5B49]">
              Incoming Deliveries
            </p>
            <p className="tabular-nums text-2xl font-extrabold text-[#EA580C]">
              {incomingDeliveries.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EADFD4] bg-white px-4 py-3">
            <p className="text-[11px] font-bold uppercase text-[#7A5B49]">
              Meals Rescued
            </p>
            <p className="tabular-nums text-2xl font-extrabold text-emerald-700">
              {totalClaimedMeals}
            </p>
          </div>
        </div>
      </div>

      {/* Section 1: Incoming Delivery + Live Tracking */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[#2B1810]">
            Incoming Delivery &amp; Claimed Batches
          </h2>
          {impactFeedback && (
            <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
              {impactFeedback}
            </span>
          )}
        </div>

        {myClaimsFeed.loading ? (
          <div className="mt-4 h-28 animate-pulse rounded-2xl bg-[#FAF4EE]" />
        ) : myClaimsFeed.listings.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#D8C7B8] bg-[#FAF4EE]/60 p-8 text-center">
            <MapPin className="mx-auto h-7 w-7 text-emerald-700/70" />
            <p className="mt-2 text-sm font-extrabold text-[#2B1810]">
              No active deliveries
            </p>
            <p className="mt-1 text-xs text-[#6B4C3B]">
              Claim an available surplus batch below to track the rider live
              toward {user.organizationName}.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            {myClaimsFeed.listings.map((item) => {
              const delivery = item.delivery;
              const countdown = formatCountdown(
                item.expiresAt,
                myClaimsFeed.nowMs
              );
              const currentEta = delivery
                ? liveEtas[delivery.id] ?? delivery.etaMinutes
                : 99;
              const riderNearby = Boolean(
                delivery &&
                  delivery.status !== "DELIVERED" &&
                  (delivery.status === "ARRIVED_DROP" ||
                    ((delivery.status === "PICKED_UP" ||
                      delivery.status === "IN_TRANSIT") &&
                      currentEta <= 5))
              );

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#EADFD4] bg-white p-5 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        {item.status.replace("_", " ")}
                      </span>
                      <span className="rounded-full border border-[#EADFD4] bg-[#FAF4EE] px-2 py-0.5 text-[10px] font-bold text-[#2B1810]">
                        {item.supplierType || "Mess"}
                      </span>
                      <span className="tabular-nums inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-[#C2410C]">
                        <Clock className="h-3 w-3" />
                        {countdown.expired
                          ? "Window closed"
                          : `Fresh: ${countdown.label}`}
                      </span>
                    </div>
                    <span className="tabular-nums text-xs font-bold text-[#6B4C3B]">
                      ~{item.servings} servings · {item.estimatedKg} kg
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-lg font-extrabold text-[#2B1810]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#6B4C3B]">
                    From <strong>{item.messName}</strong> ({item.pickupLocation})
                  </p>

                  {riderNearby && (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-900">
                      <BellRing className="h-4 w-4 shrink-0 text-emerald-700" />
                      {delivery?.status === "ARRIVED_DROP"
                        ? "Rider has arrived at your drop-off gate!"
                        : `Rider is nearby (~${currentEta} min away) with your batch!`}
                    </div>
                  )}

                  {delivery && (
                    <div className="mt-4 space-y-3 rounded-2xl border border-[#EADFD4] bg-[#FFFDF9] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-extrabold text-[#2B1810]">
                          <Truck className="h-4 w-4 text-[#EA580C]" />
                          Incoming Delivery:{" "}
                          {delivery.status === "DELIVERED"
                            ? "Delivered to NGO Kitchen"
                            : delivery.status === "ARRIVED_DROP"
                            ? "Arrived at NGO Gate"
                            : delivery.status === "IN_TRANSIT" ||
                              delivery.status === "PICKED_UP"
                            ? "Picked Up at Supplier — En Route"
                            : delivery.status === "ARRIVED_PICKUP"
                            ? "Rider at Supplier Pickup"
                            : "Assigned — En Route to Supplier"}
                        </span>
                        <span className="tabular-nums font-bold text-[#EA580C]">
                          {delivery.status === "DELIVERED"
                            ? "Completed"
                            : `Live ETA: ~${currentEta} min · ${delivery.routeDistanceKm} km`}
                        </span>
                      </div>

                      <DeliveryTimeline status={delivery.status} />

                      {delivery.status !== "DELIVERED" && (
                        <LiveTrackingMap
                          deliveryId={delivery.id}
                          mode="ngo"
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
                            lat: delivery.dropoffLatitude ?? user.latitude,
                            lng: delivery.dropoffLongitude ?? user.longitude,
                          }}
                          initialRiderLocation={delivery.riderLocation}
                          initialEtaMinutes={delivery.etaMinutes}
                          initialDistanceKm={delivery.routeDistanceKm}
                          onStatusBroadcast={() => myClaimsFeed.refetch()}
                          onTrackingTelemetry={(t) =>
                            setLiveEtas((prev) => ({
                              ...prev,
                              [delivery.id]: t.etaMinutes,
                            }))
                          }
                          heightClass="h-[260px]"
                        />
                      )}
                    </div>
                  )}

                  {/* Confirm Received / Log Meals Served */}
                  <div className="mt-4 border-t border-[#EADFD4] pt-3">
                    {item.impactMealsLogged ? (
                      <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <div>
                          <p className="tabular-nums font-bold">
                            Received &amp; Logged: {item.impactMealsLogged}{" "}
                            meals served
                          </p>
                          {item.impactNotes && (
                            <p className="mt-0.5 text-emerald-800">
                              {item.impactNotes}
                            </p>
                          )}
                        </div>
                      </div>
                    ) : impactTargetId === item.id ? (
                      <form
                        onSubmit={(e) => handleSaveImpact(e, item.id)}
                        className="space-y-2.5 rounded-xl bg-[#FAF4EE] p-3"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            type="number"
                            min={1}
                            required
                            value={mealsServedInput}
                            onChange={(e) =>
                              setMealsServedInput(e.target.value)
                            }
                            placeholder={`Meals served (est. ${item.servings})`}
                            className="tabular-nums rounded-lg border border-[#EADFD4] bg-white px-2.5 py-1.5 text-xs text-[#2B1810] sm:w-44"
                          />
                          <input
                            type="text"
                            value={impactNotesInput}
                            onChange={(e) =>
                              setImpactNotesInput(e.target.value)
                            }
                            placeholder="Community site / distribution notes"
                            className="flex-1 rounded-lg border border-[#EADFD4] bg-white px-2.5 py-1.5 text-xs text-[#2B1810]"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setImpactTargetId(null)}
                            className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#6B4C3B]"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={savingImpact}
                            className="rounded-lg bg-emerald-700 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-800"
                          >
                            {savingImpact ? "Saving..." : "Confirm & Save"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setImpactTargetId(item.id);
                          setMealsServedInput(String(item.servings));
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#EADFD4] bg-[#FAF4EE] px-3.5 py-2 text-xs font-bold text-[#2B1810] hover:border-emerald-600 hover:text-emerald-800"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5 text-emerald-700" />
                        Confirm Received / Log Meals Served
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Available Pickups inside NGO Portal */}
      <section
        id="available-pickups"
        className="scroll-mt-20 mt-12 border-t border-[#EADFD4] pt-8"
      >
        <h2 className="text-lg font-extrabold text-[#2B1810]">
          Available Pickups ({availableFeed.listings.length})
        </h2>
        <p className="mt-1 text-xs text-[#6B4C3B]">
          Live surplus batches ready to claim for your community kitchen.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {availableFeed.listings.map((item) => (
            <FoodCard
              key={item.id}
              listing={item}
              nowMs={availableFeed.nowMs}
              onClaimClick={(selected) => setSelectedForClaim(selected)}
            />
          ))}
        </div>
      </section>

      <ClaimPickupModal
        listing={selectedForClaim}
        nowMs={availableFeed.nowMs}
        onClose={() => setSelectedForClaim(null)}
        onSuccess={() => {
          availableFeed.refetch();
          myClaimsFeed.refetch();
        }}
      />
    </div>
  );
}
