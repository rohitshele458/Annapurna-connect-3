"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  Compass,
  Loader2,
  MapPin,
  Navigation,
  Play,
  Radio,
  Square,
  WifiOff,
} from "lucide-react";
import type { DeliveryStatus } from "@/lib/types";
import type { TrackingPoint } from "./LiveTrackingMapInner";

const LiveTrackingMapInner = dynamic(() => import("./LiveTrackingMapInner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#FAF4EE] text-xs font-semibold text-[#6B4C3B]">
      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#EA580C]" />
      Loading live tracking map...
    </div>
  ),
});

export interface LiveTrackingMapProps {
  deliveryId: string;
  mode: "rider" | "supplier" | "ngo";
  status: DeliveryStatus;
  pickup: {
    name: string;
    type: string;
    address: string;
    lat?: number | null;
    lng?: number | null;
  };
  dropoff: {
    name: string;
    address: string;
    lat?: number | null;
    lng?: number | null;
  };
  initialRiderLocation?: TrackingPoint | null;
  initialEtaMinutes?: number;
  initialDistanceKm?: number;
  shareLiveLocation?: boolean;
  onStatusBroadcast?: (newStatus: DeliveryStatus) => void;
  onTrackingTelemetry?: (telemetry: {
    etaMinutes: number;
    distanceKm: number;
    nextTurn: string;
    gpsError: string | null;
    riderOnline: boolean;
  }) => void;
  heightClass?: string;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function minDistanceToPolylineKm(
  pt: [number, number],
  poly: [number, number][]
) {
  if (poly.length === 0) return Infinity;
  let min = Infinity;
  for (let i = 0; i < poly.length; i += Math.max(1, Math.floor(poly.length / 25))) {
    const d = haversineKm(pt[0], pt[1], poly[i][0], poly[i][1]);
    if (d < min) min = d;
  }
  return min;
}

function formatNextTurn(step: {
  maneuver?: { type?: string; modifier?: string };
  name?: string;
  distance?: number;
}): string {
  const mType = step.maneuver?.type || "continue";
  const mod = step.maneuver?.modifier ? ` ${step.maneuver.modifier}` : "";
  const road = step.name ? ` onto ${step.name}` : "";
  const dist =
    typeof step.distance === "number"
      ? step.distance >= 1000
        ? `${(step.distance / 1000).toFixed(1)} km`
        : `${Math.round(step.distance)} m`
      : "";
  const verb =
    mType === "turn"
      ? `Turn${mod}`
      : mType === "depart"
      ? "Head"
      : mType === "arrive"
      ? "Arrive at destination"
      : `${mType}${mod}`;
  return `${verb}${road}${dist ? ` · ${dist}` : ""}`.trim();
}

async function fetchOsrmLeg(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): Promise<{
  coords: [number, number][];
  durationMin: number;
  distanceKm: number;
  nextTurn: string;
  isFallback: boolean;
}> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson&steps=true`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error("OSRM failed");
    const data = await res.json();
    const route = data?.routes?.[0];
    const coords: [number, number][] = (
      route?.geometry?.coordinates || []
    ).map(([lng, lat]: [number, number]) => [lat, lng]);
    if (coords.length < 2) throw new Error("No geometry");

    const steps = route?.legs?.[0]?.steps || [];
    const nextStep = steps[1] || steps[0];
    const nextTurn = nextStep
      ? formatNextTurn(nextStep)
      : "Follow marked route";

    return {
      coords,
      durationMin: Math.max(1, Math.round((route.duration || 300) / 60)),
      distanceKm: Math.max(
        0.1,
        Number(((route.distance || 1000) / 1000).toFixed(1))
      ),
      nextTurn,
      isFallback: false,
    };
  } catch {
    const dist = Math.max(
      0.2,
      Number(haversineKm(from.lat, from.lng, to.lat, to.lng).toFixed(1))
    );
    return {
      coords: [
        [from.lat, from.lng],
        [to.lat, to.lng],
      ],
      durationMin: Math.max(2, Math.round((dist / 22) * 60)),
      distanceKm: dist,
      nextTurn: "Head directly toward waypoint",
      isFallback: true,
    };
  }
}

export function LiveTrackingMap({
  deliveryId,
  mode,
  status: initialStatus,
  pickup,
  dropoff,
  initialRiderLocation = null,
  initialEtaMinutes = 15,
  initialDistanceKm = 2.8,
  shareLiveLocation = true,
  onStatusBroadcast,
  onTrackingTelemetry,
  heightClass = "h-[280px]",
}: LiveTrackingMapProps) {
  // Pune fallbacks (VIT Pune Bibwewadi -> Asha Deep Dhankawadi)
  const resolvedPickup = useMemo(
    () => ({
      name: pickup.name,
      type: pickup.type || "Bulk Supplier",
      address: pickup.address,
      lat: typeof pickup.lat === "number" ? pickup.lat : 18.4636,
      lng: typeof pickup.lng === "number" ? pickup.lng : 73.8682,
    }),
    [pickup.name, pickup.type, pickup.address, pickup.lat, pickup.lng]
  );

  const resolvedDropoff = useMemo(
    () => ({
      name: dropoff.name,
      address: dropoff.address,
      lat: typeof dropoff.lat === "number" ? dropoff.lat : 18.4671,
      lng: typeof dropoff.lng === "number" ? dropoff.lng : 73.8532,
    }),
    [dropoff.name, dropoff.address, dropoff.lat, dropoff.lng]
  );

  const [liveStatus, setLiveStatus] = useState<DeliveryStatus>(initialStatus);
  const [riderPoint, setRiderPoint] = useState<TrackingPoint | null>(
    initialRiderLocation
  );
  const [lastUpdateMs, setLastUpdateMs] = useState<number | null>(() =>
    initialRiderLocation?.timestamp
      ? new Date(initialRiderLocation.timestamp).getTime()
      : null
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [leg1Coords, setLeg1Coords] = useState<[number, number][]>([]);
  const [leg2Coords, setLeg2Coords] = useState<[number, number][]>([]);
  const [isFallbackRoute, setIsFallbackRoute] = useState(false);
  const [etaMinutes, setEtaMinutes] = useState<number>(initialEtaMinutes);
  const [distanceKm, setDistanceKm] = useState<number>(initialDistanceKm);
  const [nextTurn, setNextTurn] = useState<string>("Follow active rescue route");
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);

  const lastPostTsRef = useRef<number>(0);
  const simTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rerouteKeyRef = useRef<string>("");
  const onStatusBroadcastRef = useRef(onStatusBroadcast);
  const onTrackingTelemetryRef = useRef(onTrackingTelemetry);

  useEffect(() => {
    onStatusBroadcastRef.current = onStatusBroadcast;
  }, [onStatusBroadcast]);

  useEffect(() => {
    onTrackingTelemetryRef.current = onTrackingTelemetry;
  }, [onTrackingTelemetry]);

  useEffect(() => {
    setLiveStatus(initialStatus);
  }, [initialStatus]);

  useEffect(() => {
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  const isPrePickup =
    liveStatus === "ASSIGNED" || liveStatus === "ARRIVED_PICKUP";
  const isCompleted = liveStatus === "DELIVERED";

  // Subscribe to delivery:{id} SSE room for live rider:location & delivery:status
  useEffect(() => {
    const source = new EventSource(`/api/deliveries/${deliveryId}/stream`);
    source.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.riderLocation) {
          setRiderPoint(msg.riderLocation);
          setLastUpdateMs(
            msg.riderLocation.timestamp
              ? new Date(msg.riderLocation.timestamp).getTime()
              : Date.now()
          );
          if (typeof msg.riderLocation.etaMinutes === "number") {
            setEtaMinutes(msg.riderLocation.etaMinutes);
          }
          if (typeof msg.riderLocation.distanceRemainingKm === "number") {
            setDistanceKm(msg.riderLocation.distanceRemainingKm);
          }
        }
        if (msg.status && msg.type !== "connected") {
          setLiveStatus(msg.status as DeliveryStatus);
          onStatusBroadcastRef.current?.(msg.status as DeliveryStatus);
        }
      } catch {
        // Ignore malformed SSE packets
      }
    };
    return () => source.close();
  }, [deliveryId]);

  // Compute / Re-route OSRM legs (2 legs before pickup, 1 active leg after pickup)
  const computeRoutes = useCallback(
    async (riderOrigin: TrackingPoint | null) => {
      if (isPrePickup) {
        const leg2 = await fetchOsrmLeg(resolvedPickup, resolvedDropoff);
        setLeg2Coords(leg2.coords);

        if (riderOrigin) {
          const leg1 = await fetchOsrmLeg(riderOrigin, resolvedPickup);
          setLeg1Coords(leg1.coords);
          setIsFallbackRoute(leg1.isFallback || leg2.isFallback);
          setEtaMinutes(leg1.durationMin + leg2.durationMin);
          setDistanceKm(
            Number((leg1.distanceKm + leg2.distanceKm).toFixed(1))
          );
          setNextTurn(leg1.nextTurn);
        } else {
          setLeg1Coords([]);
          setIsFallbackRoute(leg2.isFallback);
          setEtaMinutes(leg2.durationMin);
          setDistanceKm(leg2.distanceKm);
          setNextTurn(leg2.nextTurn);
        }
      } else {
        setLeg1Coords([]);
        const origin = riderOrigin ?? resolvedPickup;
        const leg = await fetchOsrmLeg(origin, resolvedDropoff);
        setLeg2Coords(leg.coords);
        setIsFallbackRoute(leg.isFallback);
        setEtaMinutes(isCompleted ? 0 : leg.durationMin);
        setDistanceKm(isCompleted ? 0 : leg.distanceKm);
        setNextTurn(
          isCompleted ? "Delivered to NGO Kitchen" : leg.nextTurn
        );
      }
    },
    [isPrePickup, isCompleted, resolvedPickup, resolvedDropoff]
  );

  // Initial route computation & auto-reroute if rider goes >250m off current polyline
  useEffect(() => {
    const activePoly = isPrePickup && leg1Coords.length >= 2 ? leg1Coords : leg2Coords;
    const offCourse =
      riderPoint &&
      activePoly.length >= 2 &&
      minDistanceToPolylineKm([riderPoint.lat, riderPoint.lng], activePoly) >
        0.25;

    const routeKey = `${deliveryId}-${isPrePickup ? "pre" : "post"}-${isCompleted}`;
    if (rerouteKeyRef.current !== routeKey || offCourse) {
      rerouteKeyRef.current = routeKey;
      computeRoutes(riderPoint);
    }
  }, [
    deliveryId,
    isPrePickup,
    isCompleted,
    riderPoint,
    leg1Coords,
    leg2Coords,
    computeRoutes,
  ]);

  // Delivery Partner live GPS watchPosition (stops automatically once DELIVERED)
  useEffect(() => {
    if (mode !== "rider" || !shareLiveLocation || isCompleted || simulating) {
      return;
    }

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError(
        "Geolocation is unavailable in this browser. Use Simulate Rider for testing."
      );
      return;
    }

    setGpsError(null);

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const heading = pos.coords.heading ?? 0;
        const speed = pos.coords.speed ? pos.coords.speed * 3.6 : 22;
        const timestamp = new Date(pos.timestamp).toISOString();

        setRiderPoint({ lat, lng, heading, speed, timestamp });
        setLastUpdateMs(Date.now());
        setGpsError(null);

        // Throttle network pushes to every 3.5 seconds
        const now = Date.now();
        if (now - lastPostTsRef.current < 3500) return;
        lastPostTsRef.current = now;

        const targetDest = isPrePickup ? resolvedPickup : resolvedDropoff;
        const approxDist = Math.max(
          0.1,
          Number(haversineKm(lat, lng, targetDest.lat, targetDest.lng).toFixed(1))
        );
        const approxEta = Math.max(1, Math.round((approxDist / 22) * 60));

        await fetch(`/api/deliveries/${deliveryId}/location`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deliveryId,
            lat,
            lng,
            heading,
            speed,
            timestamp,
            etaMinutes: approxEta,
            distanceRemainingKm: approxDist,
          }),
        }).catch(() => {});
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            "GPS location permission denied. Allow location access or use Simulate Rider."
          );
        } else {
          setGpsError(
            "Unable to acquire high-accuracy GPS signal. You can use Simulate Rider to test."
          );
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 10000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [
    mode,
    shareLiveLocation,
    isCompleted,
    simulating,
    deliveryId,
    isPrePickup,
    resolvedPickup,
    resolvedDropoff,
  ]);

  // Stop simulation when DELIVERED or unmounted
  const stopSimulation = useCallback(() => {
    if (simTimerRef.current) {
      clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
    setSimulating(false);
  }, []);

  useEffect(() => {
    if (isCompleted) stopSimulation();
  }, [isCompleted, stopSimulation]);

  useEffect(() => {
    return () => stopSimulation();
  }, [stopSimulation]);

  // "Simulate Rider" — replays a fake path along the real OSRM route
  const startSimulation = async () => {
    if (simulating) {
      stopSimulation();
      return;
    }
    setSimulating(true);
    setGpsError(null);

    // Build path: if pre-pickup, start 1.2 km east of pickup -> pickup -> dropoff
    const simStart = isPrePickup
      ? {
          lat: resolvedPickup.lat + 0.008,
          lng: resolvedPickup.lng + 0.009,
        }
      : resolvedPickup;

    const legToRun = await fetchOsrmLeg(
      simStart,
      isPrePickup ? resolvedPickup : resolvedDropoff
    );
    const fullPath =
      isPrePickup && leg2Coords.length >= 2
        ? [...legToRun.coords, ...leg2Coords]
        : legToRun.coords.length >= 2
        ? legToRun.coords
        : [
            [resolvedPickup.lat, resolvedPickup.lng] as [number, number],
            [resolvedDropoff.lat, resolvedDropoff.lng] as [number, number],
          ];

    // Sample up to 18 evenly spaced waypoints
    const stepCount = Math.min(18, Math.max(6, fullPath.length));
    const waypoints: [number, number][] = [];
    for (let i = 0; i < stepCount; i++) {
      const idx = Math.min(
        fullPath.length - 1,
        Math.floor((i / (stepCount - 1)) * (fullPath.length - 1))
      );
      waypoints.push(fullPath[idx]);
    }

    let cursor = 0;
    const pushWaypoint = async () => {
      if (cursor >= waypoints.length) {
        stopSimulation();
        return;
      }
      const [lat, lng] = waypoints[cursor];
      const remainingSteps = waypoints.length - 1 - cursor;
      const distRemaining = Math.max(
        0.1,
        Number(
          haversineKm(
            lat,
            lng,
            resolvedDropoff.lat,
            resolvedDropoff.lng
          ).toFixed(1)
        )
      );
      const etaMin = Math.max(1, Math.round(remainingSteps * 0.7));

      setRiderPoint({
        lat,
        lng,
        heading: 240,
        speed: 28,
        timestamp: new Date().toISOString(),
      });
      setLastUpdateMs(Date.now());
      setEtaMinutes(etaMin);
      setDistanceKm(distRemaining);

      await fetch(`/api/deliveries/${deliveryId}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat,
          lng,
          heading: 240,
          speed: 28,
          etaMinutes: etaMin,
          distanceRemainingKm: distRemaining,
        }),
      }).catch(() => {});

      cursor += 1;
    };

    await pushWaypoint();
    simTimerRef.current = setInterval(pushWaypoint, 2200);
  };

  // Freshness status calculation (Live / Last updated Xs ago / Rider offline)
  const secondsSinceUpdate =
    lastUpdateMs !== null ? Math.max(0, Math.floor((nowMs - lastUpdateMs) / 1000)) : 999;
  const riderOnline = !isCompleted && secondsSinceUpdate <= 30;

  useEffect(() => {
    onTrackingTelemetryRef.current?.({
      etaMinutes,
      distanceKm,
      nextTurn,
      gpsError,
      riderOnline,
    });
  }, [etaMinutes, distanceKm, nextTurn, gpsError, riderOnline]);

  const freshnessBadge = (() => {
    if (isCompleted) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
          Delivered
        </span>
      );
    }
    if (lastUpdateMs === null || secondsSinceUpdate > 30) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-stone-100 px-2.5 py-1 text-[11px] font-bold text-stone-700">
          <WifiOff className="h-3 w-3" />
          Rider offline
        </span>
      );
    }
    if (secondsSinceUpdate >= 10) {
      return (
        <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900">
          <Radio className="h-3 w-3" />
          Last updated {secondsSinceUpdate}s ago
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
        </span>
        Live
      </span>
    );
  })();

  return (
    <div className="space-y-2.5">
      {/* Top Status & Simulate Rider Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {freshnessBadge}
          <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-[#EADFD4] bg-[#FAF4EE] px-2.5 py-1 text-[11px] font-bold text-[#2B1810]">
            <Navigation className="h-3 w-3 text-[#EA580C]" />
            {isCompleted
              ? "Trip complete"
              : `~${etaMinutes} min · ${distanceKm} km`}
          </span>
        </div>

        {!isCompleted && (
          <button
            type="button"
            onClick={startSimulation}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition-colors ${
              simulating
                ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                : "border border-[#EADFD4] bg-white text-[#2B1810] hover:border-[#EA580C] hover:text-[#EA580C]"
            }`}
          >
            {simulating ? (
              <>
                <Square className="h-3 w-3 fill-current" />
                Stop Simulation
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current text-[#EA580C]" />
                Simulate Rider
              </>
            )}
          </button>
        )}
      </div>

      {gpsError && mode === "rider" && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>{gpsError}</span>
        </div>
      )}

      {/* Map Viewport */}
      <div
        className={`isolate relative z-0 w-full overflow-hidden rounded-2xl border border-[#EADFD4] bg-[#FAF4EE] ${heightClass}`}
      >
        <LiveTrackingMapInner
          mode={mode}
          status={liveStatus}
          pickup={resolvedPickup}
          dropoff={resolvedDropoff}
          riderPoint={riderPoint}
          leg1Coords={leg1Coords}
          leg2Coords={leg2Coords}
          isFallbackRoute={isFallbackRoute}
        />

        {/* Next-turn / Route Telemetry Pill */}
        {!isCompleted && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 z-[420] flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-[#EADFD4] bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#2B1810] shadow-sm backdrop-blur-xs">
              <Compass className="h-3.5 w-3.5 shrink-0 text-[#EA580C]" />
              <span className="truncate">{nextTurn}</span>
            </div>
            {isFallbackRoute && (
              <span className="rounded-lg border border-amber-200 bg-amber-50/95 px-2 py-1 text-[10px] font-semibold text-amber-900">
                Direct path fallback
              </span>
            )}
          </div>
        )}
      </div>

      {/* Compact Waypoint Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B4C3B]">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3 w-3 text-[#EA580C]" />
          <strong className="text-[#2B1810]">{resolvedPickup.name}</strong> →{" "}
          <strong className="text-emerald-800">{resolvedDropoff.name}</strong>
        </span>
        {simulating && (
          <span className="font-bold text-[#EA580C]">
            Simulating live OSRM GPS path...
          </span>
        )}
      </div>
    </div>
  );
}
