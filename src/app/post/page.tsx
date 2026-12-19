"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Clock, ShieldCheck, Utensils } from "lucide-react";
import { PostSurplusForm } from "@/components/PostSurplusForm";
import { useRouter } from "next/navigation";

export default function PostSurplusPage() {
  const router = useRouter();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/dashboard/mess"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B4C3B] hover:text-[#EA580C]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Bulk Supplier Dashboard
      </Link>

      <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-center gap-3 border-b border-[#EADFD4] pb-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EA580C] text-white">
                <Utensils className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-[#2B1810]">
                  Post Surplus Cooked Food
                </h1>
                <p className="text-xs text-[#6B4C3B]">
                  Broadcast extra meals from messes, canteens, restaurants, cafes & kitchens to nearby NGOs
                </p>
              </div>
            </div>

            <div className="mt-6">
              <PostSurplusForm
                onSuccess={() => {
                  setTimeout(() => {
                    router.push("/dashboard/mess");
                  }, 1100);
                }}
              />
            </div>
          </div>
        </div>

        {/* Food Safety Sidebar */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-[#EADFD4] bg-[#FAF4EE] p-5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#2B1810]">
              <ShieldCheck className="h-4.5 w-4.5 text-[#EA580C]" />
              Safe Redistribution Checklist
            </div>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#6B4C3B]">
              <li>
                • Pack untouched cooked food in clean, covered food-grade
                containers or stainless cambros.
              </li>
              <li>
                • Keep hot items above 60°C or chilled items refrigerated until
                rider handoff.
              </li>
              <li>
                • Accurately list dairy, nuts, gluten, or onion/garlic notes for
                community safety.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#EADFD4] bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#2B1810]">
              <Clock className="h-4.5 w-4.5 text-amber-700" />
              Auto-Expiry Guardrail
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#6B4C3B]">
              The server calculates the exact{" "}
              <code className="rounded bg-[#FAF4EE] px-1 py-0.5 font-mono text-[11px] text-[#2B1810]">
                expiresAt
              </code>{" "}
              timestamp from your prepared time and shelf-life duration. Once the
              timer hits zero, the batch is automatically locked against claims.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
