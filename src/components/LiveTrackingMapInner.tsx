"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { DeliveryStatus } from "@/lib/types";

export interface TrackingPoint {
  lat: number;
  lng: number;
  heading?: number;
  speed?: number;
  timestamp?: string;
}

export interface LiveTrackingMapInnerProps {
  mode: "rider" | "supplier" | "ngo";
  status: DeliveryStatus;
  pickup: {
    name: string;
    type: string;
    address: string;
    lat: number;
    lng: number;
  };
  dropoff: {
    name: string;
    address: string;
    lat: number;
    lng: number;
  };
  riderPoint: TrackingPoint | null;
  leg1Coords: [number, number][];
  leg2Coords: [number, number][];
  isFallbackRoute: boolean;
}

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function makeTrackingIcon(kind: "pickup" | "dropoff" | "rider" | "rider-you") {
  if (kind === "pickup") {
    return L.divIcon({
      className: "annapurna-custom-marker",
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      popupAnchor: [0, -17],
      html: `
        <div style="width:34px;height:34px;border-radius:9999px;background:#EA580C;border:2.5px solid #FFFFFF;box-shadow:0 4px 12px rgba(43,24,16,0.28);display:flex;align-items:center;justify-content:center;color:#FFFFFF;">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>
          </svg>
        </div>
      `,
    });
  }

  if (kind === "dropoff") {
    return L.divIcon({
      className: "annapurna-custom-marker",
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      popupAnchor: [0, -17],
      html: `
        <div style="width:34px;height:34px;border-radius:9999px;background:#059669;border:2.5px solid #FFFFFF;box-shadow:0 4px 12px rgba(43,24,16,0.28);display:flex;align-items:center;justify-content:center;color:#FFFFFF;">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
          </svg>
        </div>
      `,
    });
  }

  if (kind === "rider-you") {
    return L.divIcon({
      className: "annapurna-custom-marker",
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14],
      html: `
        <div class="annapurna-blue-dot-wrap" title="You (Live GPS)">
          <span class="annapurna-blue-dot-pulse"></span>
          <span class="annapurna-blue-dot-core"></span>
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
      <div style="width:34px;height:34px;border-radius:9999px;background:#F97316;border:2.5px solid #FFFFFF;box-shadow:0 4px 14px rgba(234,88,12,0.48);display:flex;align-items:center;justify-content:center;color:#FFFFFF;">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>
        </svg>
      </div>
    `,
  });
}

export default function LiveTrackingMapInner({
  mode,
  status,
  pickup,
  dropoff,
  riderPoint,
  leg1Coords,
  leg2Coords,
}: LiveTrackingMapInnerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const staticLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);
  const interpRafRef = useRef<number | null>(null);
  const currentLatLngRef = useRef<[number, number] | null>(null);
  const fittedRef = useRef<string>("");

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [pickup.lat, pickup.lng],
      zoom: 13,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    map.on("click", () => {
      if (!map.scrollWheelZoom.enabled()) {
        map.scrollWheelZoom.enable();
      }
    });

    staticLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const resizeTimer = setTimeout(() => map.invalidateSize(), 150);

    return () => {
      clearTimeout(resizeTimer);
      if (interpRafRef.current) cancelAnimationFrame(interpRafRef.current);
      map.remove();
      mapRef.current = null;
    };
  }, [pickup.lat, pickup.lng]);

  // Render pickup & dropoff pins
  useEffect(() => {
    const layer = staticLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();

    const pickupMarker = L.marker([pickup.lat, pickup.lng], {
      icon: makeTrackingIcon("pickup"),
    }).bindPopup(
      `<div class="annapurna-popup-card">
        <span class="annapurna-popup-badge" style="background:#EA580C1A;color:#EA580C;border:1px solid #EA580C33;">Pickup · ${escapeHtml(pickup.type)}</span>
        <h4 class="annapurna-popup-title">${escapeHtml(pickup.name)}</h4>
        <p class="annapurna-popup-address">${escapeHtml(pickup.address)}</p>
      </div>`,
      { className: "annapurna-popup" }
    );
    pickupMarker.addTo(layer);

    const dropoffMarker = L.marker([dropoff.lat, dropoff.lng], {
      icon: makeTrackingIcon("dropoff"),
    }).bindPopup(
      `<div class="annapurna-popup-card">
        <span class="annapurna-popup-badge" style="background:#0596691A;color:#059669;border:1px solid #05966933;">Drop-Off · NGO Hub</span>
        <h4 class="annapurna-popup-title">${escapeHtml(dropoff.name)}</h4>
        <p class="annapurna-popup-address">${escapeHtml(dropoff.address)}</p>
      </div>`,
      { className: "annapurna-popup" }
    );
    dropoffMarker.addTo(layer);

    const key = `${pickup.lat},${pickup.lng}-${dropoff.lat},${dropoff.lng}`;
    if (fittedRef.current !== key) {
      fittedRef.current = key;
      const pts: [number, number][] = [
        [pickup.lat, pickup.lng],
        [dropoff.lat, dropoff.lng],
      ];
      if (riderPoint) pts.push([riderPoint.lat, riderPoint.lng]);
      map.fitBounds(L.latLngBounds(pts), { padding: [38, 38], maxZoom: 15 });
    }
  }, [
    pickup.lat,
    pickup.lng,
    pickup.name,
    pickup.type,
    pickup.address,
    dropoff.lat,
    dropoff.lng,
    dropoff.name,
    dropoff.address,
  ]);

  // Render route polylines (2-leg for pre-pickup, single active leg after pickup)
  useEffect(() => {
    const layer = routeLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    if (leg1Coords.length >= 2) {
      L.polyline(leg1Coords, {
        color: "#F59E0B",
        weight: 4,
        opacity: 0.9,
        dashArray: "8 8",
        lineCap: "round",
      }).addTo(layer);
    }

    if (leg2Coords.length >= 2) {
      L.polyline(leg2Coords, {
        color: "#FDBA74",
        weight: 7,
        opacity: 0.42,
        lineCap: "round",
      }).addTo(layer);

      L.polyline(leg2Coords, {
        color: "#EA580C",
        weight: 5,
        opacity: 0.95,
        dashArray: "12 10",
        lineCap: "round",
        className: "annapurna-route-flow",
      }).addTo(layer);
    }
  }, [leg1Coords, leg2Coords]);

  // Smoothly interpolate rider marker position between GPS points
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!riderPoint) {
      if (riderMarkerRef.current) {
        map.removeLayer(riderMarkerRef.current);
        riderMarkerRef.current = null;
        currentLatLngRef.current = null;
      }
      return;
    }

    const targetLatLng: [number, number] = [riderPoint.lat, riderPoint.lng];

    if (!riderMarkerRef.current) {
      const iconKind = mode === "rider" ? "rider-you" : "rider";
      const marker = L.marker(targetLatLng, {
        icon: makeTrackingIcon(iconKind),
        zIndexOffset: 650,
      }).bindPopup(
        `<div class="annapurna-popup-card">
          <span class="annapurna-popup-badge" style="background:#EA580C1A;color:#EA580C;">${mode === "rider" ? "You (Live GPS)" : "Active Rider"}</span>
          <h4 class="annapurna-popup-title">${escapeHtml(status.replace("_", " "))}</h4>
          <p class="annapurna-popup-address">${riderPoint.speed ? `${Math.round(riderPoint.speed)} km/h` : "En route"}</p>
        </div>`,
        { className: "annapurna-popup" }
      );
      marker.addTo(map);
      riderMarkerRef.current = marker;
      currentLatLngRef.current = targetLatLng;
      return;
    }

    const startLatLng = currentLatLngRef.current ?? targetLatLng;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (
      reducedMotion ||
      (startLatLng[0] === targetLatLng[0] && startLatLng[1] === targetLatLng[1])
    ) {
      riderMarkerRef.current.setLatLng(targetLatLng);
      currentLatLngRef.current = targetLatLng;
      return;
    }

    if (interpRafRef.current) cancelAnimationFrame(interpRafRef.current);

    const durationMs = 950;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const lat = startLatLng[0] + (targetLatLng[0] - startLatLng[0]) * eased;
      const lng = startLatLng[1] + (targetLatLng[1] - startLatLng[1]) * eased;

      if (riderMarkerRef.current) {
        riderMarkerRef.current.setLatLng([lat, lng]);
        currentLatLngRef.current = [lat, lng];
      }

      if (t < 1) {
        interpRafRef.current = requestAnimationFrame(animate);
      }
    };

    interpRafRef.current = requestAnimationFrame(animate);

    return () => {
      if (interpRafRef.current) cancelAnimationFrame(interpRafRef.current);
    };
  }, [riderPoint, mode, status]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      aria-label="Live delivery GPS tracking map"
    />
  );
}
