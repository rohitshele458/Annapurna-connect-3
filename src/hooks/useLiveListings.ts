"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FoodListingDTO, ImpactStatsDTO, MapNgoHubDTO } from "@/lib/types";

interface UseLiveListingsOptions {
  status?: string;
  dietary?: string;
  supplierType?: string;
  search?: string;
  mine?: boolean;
  enabled?: boolean;
}

export function useLiveListings(options: UseLiveListingsOptions = {}) {
  const {
    status = "ACTIVE",
    dietary = "ALL",
    supplierType = "ALL",
    search = "",
    mine = false,
    enabled = true,
  } = options;

  const [listings, setListings] = useState<FoodListingDTO[]>([]);
  const [ngoHubs, setNgoHubs] = useState<MapNgoHubDTO[]>([]);
  const [stats, setStats] = useState<ImpactStatsDTO>({
    totalMealsRescued: 0,
    totalKgSaved: 0,
    activeListingsCount: 0,
    inTransitCount: 0,
    partnerOrgsCount: 0,
    avgRescueMinutes: 19,
  });
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const fetchListings = useCallback(
    async (silent = false) => {
      if (!enabled) {
        setLoading(false);
        return;
      }
      if (!silent) setLoading(true);
      try {
        const params = new URLSearchParams();
        if (status) params.set("status", status);
        if (dietary) params.set("dietary", dietary);
        if (supplierType) params.set("supplierType", supplierType);
        if (search) params.set("search", search);
        if (mine) params.set("mine", "true");

        const res = await fetch(`/api/food-listings?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Unable to fetch listings.");
        }
        setListings(data.listings || []);
        if (data.ngoHubs) setNgoHubs(data.ngoHubs);
        if (data.stats) setStats(data.stats);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error.");
      } finally {
        setLoading(false);
      }
    },
    [status, dietary, supplierType, search, mine, enabled]
  );

  const fetchRef = useRef(fetchListings);
  useEffect(() => {
    fetchRef.current = fetchListings;
  }, [fetchListings]);

  useEffect(() => {
    fetchListings(false);
  }, [fetchListings]);

  // 1-second tick for live freshness countdown timers
  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [enabled]);

  // Real-time SSE subscription + 10s polling fallback (stable per mount/enabled)
  useEffect(() => {
    if (!enabled) return;
    let source: EventSource | null = null;
    try {
      source = new EventSource("/api/events");
      source.onopen = () => setSseConnected(true);
      source.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.type && parsed.type !== "connected") {
            fetchRef.current(true);
          }
        } catch {
          // Ignore malformed event payloads
        }
      };
      source.onerror = () => {
        setSseConnected(false);
      };
    } catch {
      setSseConnected(false);
    }

    const fallbackInterval = setInterval(() => {
      fetchRef.current(true);
    }, 10000);

    return () => {
      if (source) source.close();
      clearInterval(fallbackInterval);
    };
  }, [enabled]);

  return {
    listings,
    ngoHubs,
    stats,
    loading,
    error,
    sseConnected,
    nowMs,
    refetch: () => fetchRef.current(true),
  };
}

export function formatCountdown(expiresAtIso: string, nowMs: number) {
  const diffMs = new Date(expiresAtIso).getTime() - nowMs;
  if (diffMs <= 0) {
    return {
      expired: true,
      urgent: false,
      warning: false,
      label: "00:00:00",
      minutesLeft: 0,
    };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  const minutesLeft = Math.ceil(diffMs / 60000);
  return {
    expired: false,
    urgent: minutesLeft <= 20,
    warning: minutesLeft > 20 && minutesLeft <= 60,
    label: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
    minutesLeft,
  };
}
