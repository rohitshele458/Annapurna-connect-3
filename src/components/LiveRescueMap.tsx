"use client";

import React, { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { HeartHandshake, Map as MapIcon, Navigation, Truck, Utensils } from "lucide-react";
import type { FoodListingDTO, MapNgoHubDTO } from "@/lib/types";
import type { RouteMeta } from "./LiveRescueMapInner";

const LiveRescueMapInner = dynamic(() => import("./LiveRescueMapInner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#FAF4EE] text-xs font-semibold text-[#6B4C3B]">
      <MapIcon className="h-6 w-6 animate-pulse text-[#EA580C]" />
      <span>Loading interactive rescue map...</span>
    </div>
  ),
});

interface LiveRescueMapProps {
  listings: FoodListingDTO[];
  ngoHubs: MapNgoHubDTO[];
}

export function LiveRescueMap({
  listings,
  ngoHubs,
}: LiveRescueMapProps) {
  const [tileMode, setTileMode] = useState<"map" | "satellite">("map");
  const [showSuppliers, setShowSuppliers] = useState(true);
  const [showRoute, setShowRoute] = useState(true);
  const [showNgos, setShowNgos] = useState(true);
  const [tilesLoading, setTilesLoading] = useState(true);
  const [scrollZoomEnabled, setScrollZoomEnabled] = useState(false);
  const [routeMeta, setRouteMeta] = useState<RouteMeta | null>(null);

  const handleTilesLoading = useCallback((loading: boolean) => {
    setTilesLoading(loading);
  }, []);

  const handleRouteMeta = useCallback((meta: RouteMeta) => {
    setRouteMeta(meta);
  }, []);

  const handleScrollZoomEnabled = useCallback(() => {
    setScrollZoomEnabled(true);
  }, []);

  return (
    <div className="isolate relative z-0 flex h-[360px] w-full flex-col justify-between gap-3 overflow-hidden rounded-3xl border border-[#EADFD4] bg-gradient-to-br from-[#FAF4EE] via-[#FFFDF9] to-orange-50/60 p-4 shadow-sm lg:h-[540px]">
      {/* Top Header Bar: Live Rescue Map Pill + Map/Satellite Toggle */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#EADFD4] bg-white/95 px-3 py-1 text-[11px] font-bold text-[#2B1810] shadow-2xs">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EA580C] opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#EA580C]" />
          </span>
          Live Rescue Map
        </span>

        <div
          className="inline-flex rounded-full border border-[#EADFD4] bg-white/95 p-0.5 shadow-2xs"
          role="group"
          aria-label="Map layer style"
        >
          <button
            type="button"
            onClick={() => setTileMode("map")}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
              tileMode === "map"
                ? "bg-[#EA580C] text-white"
                : "text-[#6B4C3B] hover:text-[#2B1810]"
            }`}
          >
            Map
          </button>
          <button
            type="button"
            onClick={() => setTileMode("satellite")}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
              tileMode === "satellite"
                ? "bg-[#EA580C] text-white"
                : "text-[#6B4C3B] hover:text-[#2B1810]"
            }`}
          >
            Satellite
          </button>
        </div>
      </div>

      {/* Interactive Leaflet Map Container */}
      <div className="isolate relative z-0 min-h-0 flex-1 overflow-hidden rounded-2xl border border-[#EADFD4] bg-[#FAF4EE]">
        <LiveRescueMapInner
          listings={listings}
          ngoHubs={ngoHubs}
          tileMode={tileMode}
          showSuppliers={showSuppliers}
          showRoute={showRoute}
          showNgos={showNgos}
          onRouteMeta={handleRouteMeta}
          onTilesLoadingChange={handleTilesLoading}
          onScrollZoomEnabled={handleScrollZoomEnabled}
        />

        {/* Tile Loading Skeleton Overlay */}
        {tilesLoading && (
          <div className="pointer-events-none absolute inset-0 z-[450] flex items-center justify-center bg-[#FAF4EE]/75 backdrop-blur-[1px]">
            <div className="flex items-center gap-2 rounded-full border border-[#EADFD4] bg-white px-3.5 py-1.5 text-xs font-bold text-[#2B1810] shadow-xs">
              <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-[#EA580C] border-t-transparent" />
              Loading map tiles...
            </div>
          </div>
        )}

        {/* Floating ETA & Distance Chip + Route Fallback Notice */}
        {showRoute && routeMeta && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-[420] flex flex-col items-start gap-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#EADFD4] bg-white/95 px-3 py-1.5 text-xs font-extrabold text-[#2B1810] shadow-md backdrop-blur-xs">
              <Navigation className="h-3.5 w-3.5 text-[#EA580C]" />
              <span className="tabular-nums">
                ~{routeMeta.etaMinutes} min · {routeMeta.distanceKm} km
              </span>
            </div>
            {routeMeta.isFallback && (
              <span className="rounded-lg border border-amber-200 bg-amber-50/95 px-2.5 py-1 text-[10px] font-semibold text-amber-900 shadow-xs">
                Direct line shown (road routing unavailable)
              </span>
            )}
          </div>
        )}

        {/* Scroll-wheel hint */}
        {!scrollZoomEnabled && (
          <div className="pointer-events-none absolute bottom-3 right-3 z-[420] hidden rounded-full border border-[#EADFD4] bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#6B4C3B] shadow-xs sm:block">
            Click map to enable wheel zoom
          </div>
        )}
      </div>

      {/* Bottom Interactive Legend Strip */}
      <div className="relative z-10 grid grid-cols-3 gap-2 rounded-2xl border border-[#EADFD4] bg-white/95 p-2 shadow-2xs">
        <button
          type="button"
          aria-pressed={showSuppliers}
          onClick={() => setShowSuppliers((v) => !v)}
          className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-all ${
            showSuppliers
              ? "border-orange-200 bg-orange-50/70"
              : "border-transparent bg-transparent opacity-50 hover:opacity-80"
          }`}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EA580C] text-white">
            <Utensils className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold text-[#2B1810]">
              Bulk Supplier Hub
            </p>
            <p className="truncate text-[10px] text-[#6B4C3B]">
              {showSuppliers ? "Layer On" : "Hidden"}
            </p>
          </div>
        </button>

        <button
          type="button"
          aria-pressed={showRoute}
          onClick={() => setShowRoute((v) => !v)}
          className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-all ${
            showRoute
              ? "border-orange-200 bg-orange-50/70"
              : "border-transparent bg-transparent opacity-50 hover:opacity-80"
          }`}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F97316] text-white">
            <Truck className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold text-[#2B1810]">
              Delivery Route
            </p>
            <p className="truncate text-[10px] text-[#6B4C3B]">
              {showRoute ? "Live Rider" : "Hidden"}
            </p>
          </div>
        </button>

        <button
          type="button"
          aria-pressed={showNgos}
          onClick={() => setShowNgos((v) => !v)}
          className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-all ${
            showNgos
              ? "border-emerald-200 bg-emerald-50/70"
              : "border-transparent bg-transparent opacity-50 hover:opacity-80"
          }`}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white">
            <HeartHandshake className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold text-[#2B1810]">
              NGO Hub
            </p>
            <p className="truncate text-[10px] text-[#6B4C3B]">
              {showNgos ? "Layer On" : "Hidden"}
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}
