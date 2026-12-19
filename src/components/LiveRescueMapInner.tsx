"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { FoodListingDTO, MapNgoHubDTO } from "@/lib/types";
import { formatCountdown } from "@/hooks/useLiveListings";

export interface RouteMeta {
  etaMinutes: number;
  distanceKm: string;
  isFallback: boolean;
  supplierName: string;
  ngoName: string;
}

interface LiveRescueMapInnerProps {
  listings: FoodListingDTO[];
  ngoHubs: MapNgoHubDTO[];
  tileMode: "map" | "satellite";
  showSuppliers: boolean;
  showRoute: boolean;
  showNgos: boolean;
  onRouteMeta: (meta: RouteMeta) => void;
  onTilesLoadingChange: (loading: boolean) => void;
  onScrollZoomEnabled: () => void;
}

const FALLBACK_SUPPLIER = {
  id: "fallback-vit-pune",
  name: "VIT Pune Annapurna Mess",
  type: "Mess",
  address: "VIT Pune Campus, Upper Indira Nagar, Bibwewadi, Pune",
  lat: 18.4636,
  lng: 73.8682,
  quantityLabel: "~90 kg · 280 servings",
  freshnessLabel: "Expires in 01:45:00",
};

const FALLBACK_NGO = {
  id: "fallback-ngo-pune",
  name: "Asha Deep Community Kitchen",
  type: "Verified NGO Hub",
  address: "14 Seva Marg, Dhankawadi, Pune",
  lat: 18.4671,
  lng: 73.8532,
  quantityLabel: "Serving ~200 meals/day",
  freshnessLabel: "Active Receiving Kitchen",
};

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

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function createPopupHtml(params: {
  name: string;
  type: string;
  address: string;
  quantity: string;
  freshness: string;
  accentColor: string;
}) {
  return `
    <div class="annapurna-popup-card">
      <span class="annapurna-popup-badge" style="background:${params.accentColor}1A;color:${params.accentColor};border:1px solid ${params.accentColor}33;">
        ${escapeHtml(params.type)}
      </span>
      <h4 class="annapurna-popup-title">${escapeHtml(params.name)}</h4>
      <p class="annapurna-popup-address">${escapeHtml(params.address)}</p>
      <div class="annapurna-popup-meta">
        <div>
          <span class="annapurna-popup-label">Quantity</span>
          <strong class="annapurna-popup-value">${escapeHtml(params.quantity)}</strong>
        </div>
        <div>
          <span class="annapurna-popup-label">Freshness</span>
          <strong class="annapurna-popup-value">${escapeHtml(params.freshness)}</strong>
        </div>
      </div>
    </div>
  `;
}

function makeMarkerIcon(kind: "supplier" | "ngo" | "rider") {
  if (kind === "supplier") {
    return L.divIcon({
      className: "annapurna-custom-marker",
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      popupAnchor: [0, -18],
      html: `
        <div style="width:36px;height:36px;border-radius:9999px;background:#EA580C;border:2.5px solid #FFFFFF;box-shadow:0 4px 12px rgba(43,24,16,0.28);display:flex;align-items:center;justify-content:center;color:#FFFFFF;">
          <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>
          </svg>
        </div>
      `,
    });
  }

  if (kind === "ngo") {
    return L.divIcon({
      className: "annapurna-custom-marker",
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      popupAnchor: [0, -18],
      html: `
        <div style="width:36px;height:36px;border-radius:9999px;background:#059669;border:2.5px solid #FFFFFF;box-shadow:0 4px 12px rgba(43,24,16,0.28);display:flex;align-items:center;justify-content:center;color:#FFFFFF;">
          <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
            <path d="M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66"/>
          </svg>
        </div>
      `,
    });
  }

  return L.divIcon({
    className: "annapurna-custom-marker",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
    html: `
      <div style="width:34px;height:34px;border-radius:9999px;background:#F97316;border:2.5px solid #FFFFFF;box-shadow:0 4px 14px rgba(234,88,12,0.45);display:flex;align-items:center;justify-content:center;color:#FFFFFF;">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>
        </svg>
      </div>
    `,
  });
}

export default function LiveRescueMapInner({
  listings,
  ngoHubs,
  tileMode,
  showSuppliers,
  showRoute,
  showNgos,
  onRouteMeta,
  onTilesLoadingChange,
  onScrollZoomEnabled,
}: LiveRescueMapInnerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const supplierLayerRef = useRef<L.LayerGroup | null>(null);
  const ngoLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const fittedKeyRef = useRef<string>("");
  const onRouteMetaRef = useRef(onRouteMeta);
  const onTilesLoadingRef = useRef(onTilesLoadingChange);
  const onScrollZoomRef = useRef(onScrollZoomEnabled);

  useEffect(() => {
    onRouteMetaRef.current = onRouteMeta;
  }, [onRouteMeta]);

  useEffect(() => {
    onTilesLoadingRef.current = onTilesLoadingChange;
  }, [onTilesLoadingChange]);

  useEffect(() => {
    onScrollZoomRef.current = onScrollZoomEnabled;
  }, [onScrollZoomEnabled]);

  const [routeCoords, setRouteCoords] = useState<[number, number][]>([]);

  // Prepare normalized supplier & NGO nodes (stable across 1s ticks)
  const supplierNodes = useMemo(() => {
    const valid = listings.filter(
      (l) =>
        typeof l.latitude === "number" &&
        typeof l.longitude === "number" &&
        l.status !== "EXPIRED"
    );

    if (valid.length === 0) {
      return [
        {
          ...FALLBACK_SUPPLIER,
          earliestExpiresAt: null as string | null,
          status: "AVAILABLE",
        },
      ];
    }

    const grouped = new Map<
      string,
      {
        id: string;
        name: string;
        type: string;
        address: string;
        lat: number;
        lng: number;
        totalKg: number;
        totalServings: number;
        earliestExpiresAt: string;
        status: string;
      }
    >();

    for (const item of valid) {
      const key = `${item.messName}-${item.latitude}-${item.longitude}`;
      const existing = grouped.get(key);
      if (!existing) {
        grouped.set(key, {
          id: item.id,
          name: item.messName,
          type: item.supplierType || "Mess",
          address: item.pickupLocation,
          lat: item.latitude as number,
          lng: item.longitude as number,
          totalKg: item.estimatedKg,
          totalServings: item.servings,
          earliestExpiresAt: item.expiresAt,
          status: item.status,
        });
      } else {
        existing.totalKg += item.estimatedKg;
        existing.totalServings += item.servings;
        if (
          new Date(item.expiresAt).getTime() <
          new Date(existing.earliestExpiresAt).getTime()
        ) {
          existing.earliestExpiresAt = item.expiresAt;
        }
      }
    }

    return Array.from(grouped.values()).map((g) => ({
      id: g.id,
      name: g.name,
      type: `${g.type} · Bulk Supplier`,
      address: g.address,
      lat: g.lat,
      lng: g.lng,
      quantityLabel: `${Math.round(g.totalKg * 10) / 10} kg (~${g.totalServings} meals)`,
      freshnessLabel: FALLBACK_SUPPLIER.freshnessLabel,
      earliestExpiresAt: g.earliestExpiresAt as string | null,
      status: g.status,
    }));
  }, [listings]);

  const ngoNodes = useMemo(() => {
    if (ngoHubs.length === 0) {
      return [FALLBACK_NGO];
    }
    return ngoHubs.map((hub) => {
      const assignedBatches = listings.filter(
        (l) => l.claimedByNgoId === hub.id
      );
      const totalKg = assignedBatches.reduce(
        (sum, b) => sum + b.estimatedKg,
        0
      );
      return {
        id: hub.id,
        name: hub.organizationName,
        type: "Verified NGO Hub",
        address: hub.location,
        lat: hub.latitude,
        lng: hub.longitude,
        quantityLabel:
          totalKg > 0
            ? `${Math.round(totalKg * 10) / 10} kg claimed`
            : "Ready for surplus intake",
        freshnessLabel:
          assignedBatches.some((b) => b.status === "IN_TRANSIT")
            ? "Receiving Active Delivery"
            : "Accepting Pickups",
      };
    });
  }, [ngoHubs, listings]);

  // Select active route endpoints (prefer IN_TRANSIT or CLAIMED batch, else top supplier -> first NGO)
  const routeEndpoints = useMemo(() => {
    const activeBatch =
      listings.find(
        (l) =>
          l.status === "IN_TRANSIT" &&
          l.latitude &&
          l.longitude &&
          l.claimedByNgo?.latitude &&
          l.claimedByNgo?.longitude
      ) ||
      listings.find(
        (l) =>
          l.status === "CLAIMED" &&
          l.latitude &&
          l.longitude &&
          l.claimedByNgo?.latitude &&
          l.claimedByNgo?.longitude
      );

    if (activeBatch && activeBatch.claimedByNgo) {
      return {
        from: {
          lat: activeBatch.latitude as number,
          lng: activeBatch.longitude as number,
          name: activeBatch.messName,
        },
        to: {
          lat: activeBatch.claimedByNgo.latitude as number,
          lng: activeBatch.claimedByNgo.longitude as number,
          name: activeBatch.claimedByNgo.organizationName,
        },
        riderInfo: {
          name: activeBatch.delivery?.rider?.name || "Vikram Singh (Active Rider)",
          type: activeBatch.delivery?.rider?.vehicleInfo || "Delivery Partner",
          address: `${activeBatch.messName} → ${activeBatch.claimedByNgo.organizationName}`,
          quantity: `${activeBatch.estimatedKg} kg (${activeBatch.title})`,
          expiresAt: activeBatch.expiresAt,
          status: activeBatch.status,
        },
      };
    }

    const sup = supplierNodes[0] || FALLBACK_SUPPLIER;
    const ngo = ngoNodes[0] || FALLBACK_NGO;
    return {
      from: { lat: sup.lat, lng: sup.lng, name: sup.name },
      to: { lat: ngo.lat, lng: ngo.lng, name: ngo.name },
      riderInfo: {
        name: "GreenWheel Campus Dispatch",
        type: "Delivery Rider Route",
        address: `${sup.name} → ${ngo.name}`,
        quantity: sup.quantityLabel,
        expiresAt:
          "earliestExpiresAt" in sup ? sup.earliestExpiresAt : null,
        status: "AVAILABLE",
      },
    };
  }, [listings, supplierNodes, ngoNodes]);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [18.495, 73.862],
      zoom: 12,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    supplierLayerRef.current = L.layerGroup().addTo(map);
    ngoLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);

    map.on("click", () => {
      if (!map.scrollWheelZoom.enabled()) {
        map.scrollWheelZoom.enable();
        onScrollZoomRef.current();
      }
    });

    mapRef.current = map;
    const resizeTimer = setTimeout(() => map.invalidateSize(), 150);

    return () => {
      clearTimeout(resizeTimer);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch between Map (OSM) and Satellite (Esri) tiles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    onTilesLoadingRef.current(true);

    const url =
      tileMode === "satellite"
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

    const attribution =
      tileMode === "satellite"
        ? "Tiles &copy; Esri"
        : "&copy; OpenStreetMap contributors";

    const layer = L.tileLayer(url, {
      attribution,
      maxZoom: 19,
    });

    const handleLoaded = () => onTilesLoadingRef.current(false);
    layer.on("load", handleLoaded);
    layer.on("tileerror", handleLoaded);
    layer.addTo(map);
    tileLayerRef.current = layer;

    const safetyTimeout = setTimeout(() => onTilesLoadingRef.current(false), 2500);
    return () => {
      clearTimeout(safetyTimeout);
      layer.off("load", handleLoaded);
      layer.off("tileerror", handleLoaded);
    };
  }, [tileMode]);

  // Fetch OSRM real-road route geometry when endpoints change
  const endpointsKey = `${routeEndpoints.from.lat.toFixed(4)},${routeEndpoints.from.lng.toFixed(4)}->${routeEndpoints.to.lat.toFixed(4)},${routeEndpoints.to.lng.toFixed(4)}`;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const { from, to } = routeEndpoints;
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;

    fetch(osrmUrl, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("OSRM error");
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        const route = data?.routes?.[0];
        const coords: [number, number][] = (
          route?.geometry?.coordinates || []
        ).map(([lng, lat]: [number, number]) => [lat, lng]);

        if (coords.length < 2) throw new Error("Empty geometry");

        setRouteCoords(coords);
        onRouteMetaRef.current({
          etaMinutes: Math.max(4, Math.round((route.duration || 600) / 60)),
          distanceKm: ((route.distance || 2000) / 1000).toFixed(1),
          isFallback: false,
          supplierName: from.name,
          ngoName: to.name,
        });
      })
      .catch(() => {
        if (!active) return;
        const straight: [number, number][] = [
          [from.lat, from.lng],
          [to.lat, to.lng],
        ];
        const distKm = Math.max(
          0.5,
          haversineKm(from.lat, from.lng, to.lat, to.lng)
        );
        setRouteCoords(straight);
        onRouteMetaRef.current({
          etaMinutes: Math.max(5, Math.round((distKm / 22) * 60)),
          distanceKm: distKm.toFixed(1),
          isFallback: true,
          supplierName: from.name,
          ngoName: to.name,
        });
      })
      .finally(() => {
        clearTimeout(timeout);
      });

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpointsKey]);

  // Sync Supplier Markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = supplierLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (!showSuppliers) return;

    const icon = makeMarkerIcon("supplier");
    for (const node of supplierNodes) {
      const marker = L.marker([node.lat, node.lng], { icon });
      marker.bindPopup(
        () => {
          const freshness =
            node.status === "IN_TRANSIT"
              ? "QR Verified · In Transit"
              : node.earliestExpiresAt
              ? (() => {
                  const cd = formatCountdown(node.earliestExpiresAt, Date.now());
                  return cd.expired
                    ? "Batch Delivered / Closed"
                    : `Expires in ${cd.label}`;
                })()
              : node.freshnessLabel;
          return createPopupHtml({
            name: node.name,
            type: node.type,
            address: node.address,
            quantity: node.quantityLabel,
            freshness,
            accentColor: "#EA580C",
          });
        },
        { className: "annapurna-popup", maxWidth: 270 }
      );
      marker.addTo(layer);
    }
  }, [supplierNodes, showSuppliers]);

  // Sync NGO Markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = ngoLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (!showNgos) return;

    const icon = makeMarkerIcon("ngo");
    for (const node of ngoNodes) {
      const marker = L.marker([node.lat, node.lng], { icon });
      marker.bindPopup(
        createPopupHtml({
          name: node.name,
          type: node.type,
          address: node.address,
          quantity: node.quantityLabel,
          freshness: node.freshnessLabel,
          accentColor: "#059669",
        }),
        { className: "annapurna-popup", maxWidth: 270 }
      );
      marker.addTo(layer);
    }
  }, [ngoNodes, showNgos]);

  // Sync Route Polyline + Animated Rider Marker
  useEffect(() => {
    const map = mapRef.current;
    const layer = routeLayerRef.current;
    if (!map || !layer) return;

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    layer.clearLayers();
    riderMarkerRef.current = null;

    if (!showRoute || routeCoords.length < 2) return;

    // Soft glow base line
    L.polyline(routeCoords, {
      color: "#FDBA74",
      weight: 8,
      opacity: 0.45,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(layer);

    // Animated dashed orange route line (5px weight)
    L.polyline(routeCoords, {
      color: "#EA580C",
      weight: 5,
      opacity: 0.95,
      dashArray: "12 10",
      lineCap: "round",
      lineJoin: "round",
      className: "annapurna-route-flow",
    }).addTo(layer);

    const riderIcon = makeMarkerIcon("rider");
    const startCoord = routeCoords[0];
    const riderMarker = L.marker(startCoord, {
      icon: riderIcon,
      zIndexOffset: 500,
    });
    riderMarker.bindPopup(
      () => {
        const freshness =
          routeEndpoints.riderInfo.expiresAt
            ? (() => {
                const cd = formatCountdown(
                  routeEndpoints.riderInfo.expiresAt,
                  Date.now()
                );
                return routeEndpoints.riderInfo.status === "IN_TRANSIT"
                  ? `In Transit · ${cd.label} window`
                  : `Assigned Pickup · ${cd.label}`;
              })()
            : "Active Dispatch Route";
        return createPopupHtml({
          name: routeEndpoints.riderInfo.name,
          type: routeEndpoints.riderInfo.type,
          address: routeEndpoints.riderInfo.address,
          quantity: routeEndpoints.riderInfo.quantity,
          freshness,
          accentColor: "#EA580C",
        });
      },
      { className: "annapurna-popup", maxWidth: 270 }
    );
    riderMarker.addTo(layer);
    riderMarkerRef.current = riderMarker;

    // Precompute segment distances for smooth constant-speed animation
    const segLengths: number[] = [];
    let totalLen = 0;
    for (let i = 0; i < routeCoords.length - 1; i++) {
      const [aLat, aLng] = routeCoords[i];
      const [bLat, bLng] = routeCoords[i + 1];
      const len = Math.hypot(bLat - aLat, bLng - aLng);
      segLengths.push(len);
      totalLen += len;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion || totalLen === 0) {
      const mid = routeCoords[Math.floor(routeCoords.length / 2)];
      riderMarker.setLatLng(mid);
      return;
    }

    const loopMs = 16000;
    const startTs = performance.now();

    const step = (now: number) => {
      if (!riderMarkerRef.current) return;
      const progress = ((now - startTs) % loopMs) / loopMs;
      let targetDist = progress * totalLen;

      for (let i = 0; i < segLengths.length; i++) {
        const seg = segLengths[i];
        if (targetDist <= seg || i === segLengths.length - 1) {
          const ratio = seg > 0 ? targetDist / seg : 0;
          const [lat1, lng1] = routeCoords[i];
          const [lat2, lng2] = routeCoords[i + 1];
          riderMarkerRef.current.setLatLng([
            lat1 + (lat2 - lat1) * ratio,
            lng1 + (lng2 - lng1) * ratio,
          ]);
          break;
        }
        targetDist -= seg;
      }

      animFrameRef.current = requestAnimationFrame(step);
    };

    animFrameRef.current = requestAnimationFrame(step);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [routeCoords, showRoute, routeEndpoints.riderInfo]);

  // Auto-fit bounds to show all visible markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const points: [number, number][] = [];
    if (showSuppliers) {
      for (const s of supplierNodes) points.push([s.lat, s.lng]);
    }
    if (showNgos) {
      for (const n of ngoNodes) points.push([n.lat, n.lng]);
    }
    if (showRoute && routeCoords.length > 0) {
      points.push(routeCoords[0], routeCoords[routeCoords.length - 1]);
    }

    if (points.length === 0) return;
    const key = `${showSuppliers}-${showNgos}-${showRoute}-${points.length}-${endpointsKey}`;
    if (fittedKeyRef.current === key) return;
    fittedKeyRef.current = key;

    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [38, 38], maxZoom: 14 });
  }, [
    supplierNodes,
    ngoNodes,
    routeCoords,
    showSuppliers,
    showNgos,
    showRoute,
    endpointsKey,
  ]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      aria-label="Interactive Pune live surplus food rescue map"
    />
  );
}
