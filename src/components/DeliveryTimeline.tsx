"use client";

import React from "react";
import type { DeliveryStatus } from "@/lib/types";

interface DeliveryTimelineProps {
  status: DeliveryStatus;
}

const STAGES = [
  { key: "CLAIMED", label: "Claimed", minRank: 0 },
  { key: "ASSIGNED", label: "Assigned", minRank: 1 },
  { key: "PICKED_UP", label: "Picked Up", minRank: 3 },
  { key: "IN_TRANSIT", label: "In Transit", minRank: 4 },
  { key: "DELIVERED", label: "Delivered", minRank: 6 },
] as const;

const RANK_MAP: Record<DeliveryStatus, number> = {
  ASSIGNED: 1,
  ARRIVED_PICKUP: 2,
  PICKED_UP: 3,
  IN_TRANSIT: 4,
  ARRIVED_DROP: 5,
  DELIVERED: 6,
};

export function DeliveryTimeline({ status }: DeliveryTimelineProps) {
  const rank = RANK_MAP[status] ?? 1;

  return (
    <div className="grid grid-cols-5 gap-1.5 text-[10px] sm:text-[11px]">
      {STAGES.map((stage) => {
        const done = rank >= stage.minRank;
        const active =
          (stage.key === "ASSIGNED" &&
            (status === "ASSIGNED" || status === "ARRIVED_PICKUP")) ||
          (stage.key === "IN_TRANSIT" &&
            (status === "IN_TRANSIT" || status === "ARRIVED_DROP")) ||
          (stage.key === "PICKED_UP" && status === "PICKED_UP") ||
          (stage.key === "DELIVERED" && status === "DELIVERED");

        return (
          <div
            key={stage.key}
            className={`rounded-xl border px-2 py-1.5 text-center font-bold transition-colors ${
              active
                ? "border-[#EA580C] bg-orange-50 text-[#C2410C]"
                : done
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-[#EADFD4] bg-[#FAF4EE]/60 text-[#8A6B58]"
            }`}
          >
            {stage.label}
          </div>
        );
      })}
    </div>
  );
}
