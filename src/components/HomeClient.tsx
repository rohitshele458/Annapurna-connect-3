"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Clock,
  HeartHandshake,
  LayoutDashboard,
  Mail,
  MapPin,
  Navigation,
  Phone,
  QrCode,
  Quote,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Truck,
  Utensils,
} from "lucide-react";
import { LiveRescueMap } from "./LiveRescueMap";
import type {
  FoodListingDTO,
  ImpactStatsDTO,
  MapNgoHubDTO,
} from "@/lib/types";

interface PublicStatsState extends ImpactStatsDTO {
  activeNgosCount: number;
}

function RevealSection({
  children,
  id,
  className = "",
}: {
  children: React.ReactNode;
  id?: string;
  className?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      id={id}
      className={`transition-all duration-700 ${
        visible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
      } ${className}`}
    >
      {children}
    </section>
  );
}

function AnimatedCounter({
  target,
  suffix = "",
  prefix = "",
}: {
  target: number;
  suffix?: string;
  prefix?: string;
}) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLSpanElement | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (target <= 0) {
      setDisplay(0);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const run = () => {
      if (startedRef.current) {
        setDisplay(target);
        return;
      }
      startedRef.current = true;
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (reduced) {
        setDisplay(target);
        return;
      }

      const start = performance.now();
      const duration = 900;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplay(Math.round(target * eased));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          run();
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [target]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

const FAQ_ITEMS = [
  {
    q: "Who can join AnnapurnaConnect as a Bulk Food Supplier?",
    a: "College hostel messes, campus canteens, restaurants, cafes, banquet/event kitchens, and corporate dining halls can register and post surplus cooked food in under 30 seconds.",
  },
  {
    q: "How do you ensure cooked food stays safe for consumption?",
    a: "Suppliers enter the prepared time and safe shelf-life duration. Our backend computes a strict expiry timestamp, displays live freshness countdowns, and automatically locks expired batches from claiming.",
  },
  {
    q: "How does QR pickup verification work?",
    a: "Every surplus batch generates a unique Pickup QR code (and 4-digit OTP fallback). When the delivery partner arrives at the supplier's gate, scanning the QR verifies the handoff and moves the batch to In Transit live.",
  },
  {
    q: "Who can see the delivery partner's live GPS location?",
    a: "Live location streams are privacy-scoped on the server to only the assigned rider, the originating supplier, and the claiming NGO for that specific delivery. Broadcasting stops automatically upon delivery.",
  },
  {
    q: "Is there any fee for NGOs or community kitchens?",
    a: "Zero fee. Verified charitable kitchens, shelters, and NGOs use AnnapurnaConnect free of charge to claim meals, track incoming riders, and export meal impact logs.",
  },
  {
    q: "How quickly are surplus batches typically rescued?",
    a: "Because suppliers, nearby NGOs, and campus/city riders are matched in real time with OSRM road routing, most batches are claimed and delivered within 20 to 35 minutes.",
  },
];

export function HomeClient() {
  const [stats, setStats] = useState<PublicStatsState>({
    totalMealsRescued: 315,
    totalKgSaved: 90,
    activeListingsCount: 5,
    inTransitCount: 1,
    partnerOrgsCount: 7,
    activeNgosCount: 2,
    avgRescueMinutes: 19,
  });
  const [mapListings, setMapListings] = useState<FoodListingDTO[]>([]);
  const [ngoHubs, setNgoHubs] = useState<MapNgoHubDTO[]>([]);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    const fetchPublicStats = async () => {
      try {
        const res = await fetch("/api/stats", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (data.stats) setStats(data.stats);
        if (data.listings) setMapListings(data.listings);
        if (data.ngoHubs) setNgoHubs(data.ngoHubs);
      } catch {
        // Keep defaults gracefully
      }
    };

    fetchPublicStats();
    const poll = setInterval(fetchPublicStats, 12000);

    return () => {
      clearInterval(poll);
    };
  }, []);

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-[#EADFD4] bg-gradient-to-b from-[#FFFDF9] to-[#FAF4EE]/60">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Hero Copy + CTAs */}
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-bold text-[#C2410C]">
                <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" />
                Real-Time Bulk Surplus Food Rescue
              </span>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#2B1810] sm:text-5xl sm:leading-[1.12]">
                Turn Surplus Kitchen Meals into{" "}
                <span className="text-[#EA580C]">Safe Community Food</span> in
                Minutes.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#6B4C3B] sm:text-lg">
                AnnapurnaConnect links college messes, canteens, restaurants,
                cafes, banquet kitchens, and corporate dining halls with nearby
                NGOs and riders—tracking freshness windows and QR-verified
                pickups live.
              </p>

              {/* Hero CTAs */}
              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/login/mess"
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#EA580C] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#DC4C07] hover:shadow-md"
                >
                  <Utensils className="h-4 w-4" />
                  Join as Supplier
                </Link>

                <Link
                  href="/login/ngo"
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#D8C7B8] bg-white px-6 py-3.5 text-sm font-bold text-[#2B1810] shadow-2xs transition-all hover:border-[#EA580C] hover:bg-[#FAF4EE]"
                >
                  <HeartHandshake className="h-4 w-4 text-emerald-700" />
                  Join as NGO
                  <ArrowRight className="h-4 w-4 text-[#EA580C]" />
                </Link>
              </div>

              {/* Impact Summary Stats */}
              <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-[#EADFD4] bg-white p-3.5 shadow-2xs">
                  <p className="tabular-nums text-2xl font-extrabold text-[#2B1810]">
                    {stats.totalMealsRescued.toLocaleString()}+
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#6B4C3B]">
                    Meals Rescued
                  </p>
                </div>
                <div className="rounded-2xl border border-[#EADFD4] bg-white p-3.5 shadow-2xs">
                  <p className="tabular-nums text-2xl font-extrabold text-[#EA580C]">
                    {stats.activeListingsCount}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#6B4C3B]">
                    Active Batches
                  </p>
                </div>
                <div className="rounded-2xl border border-[#EADFD4] bg-white p-3.5 shadow-2xs">
                  <p className="tabular-nums text-2xl font-extrabold text-[#2B1810]">
                    {stats.totalKgSaved} kg
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#6B4C3B]">
                    Food Diverted
                  </p>
                </div>
                <div className="rounded-2xl border border-[#EADFD4] bg-white p-3.5 shadow-2xs">
                  <p className="tabular-nums text-2xl font-extrabold text-emerald-700">
                    ~{stats.avgRescueMinutes}m
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#6B4C3B]">
                    Avg Rescue Time
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Live Rescue Map */}
            <div className="lg:col-span-6">
              <LiveRescueMap listings={mapListings} ngoHubs={ngoHubs} />
            </div>
          </div>
        </div>
      </section>

      {/* 2. The Problem */}
      <RevealSection
        id="about"
        className="scroll-mt-20 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="max-w-3xl">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#EA580C]">
            The Problem
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#2B1810] sm:text-3xl">
            Freshly cooked meals are discarded every night while nearby
            shelters run short.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#6B4C3B] sm:text-base">
            College messes, canteens, restaurants, and banquet kitchens prepare
            meals in bulk. Even a 10% overestimation leaves dozens of wholesome
            servings unserved—yet without real-time coordination, safe food
            expires before NGOs know it exists.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-2xs">
            <p className="tabular-nums text-3xl font-extrabold text-[#EA580C]">
              35–40%
            </p>
            <h3 className="mt-2 text-sm font-extrabold text-[#2B1810]">
              Bulk Kitchen &amp; Event Surplus
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#6B4C3B]">
              Portion buffers in hostel messes, buffets, and banquets regularly
              leave untouched trays after meal service.
            </p>
          </div>

          <div className="rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-2xs">
            <p className="tabular-nums text-3xl font-extrabold text-[#2B1810]">
              2–4 hrs
            </p>
            <h3 className="mt-2 text-sm font-extrabold text-[#2B1810]">
              Critical Freshness Window
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#6B4C3B]">
              Cooked food needs rapid, temperature-aware dispatch—manual phone
              calls waste precious transit minutes.
            </p>
          </div>

          <div className="rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-2xs">
            <p className="tabular-nums text-3xl font-extrabold text-[#EA580C]">
              100%
            </p>
            <h3 className="mt-2 text-sm font-extrabold text-[#2B1810]">
              Traceable Chain of Custody
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#6B4C3B]">
              Every pickup uses QR/OTP verification and live GPS tracking so
              suppliers and NGOs never guess arrival times.
            </p>
          </div>

          <div className="rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-2xs">
            <p className="tabular-nums text-3xl font-extrabold text-emerald-700">
              ₹0
            </p>
            <h3 className="mt-2 text-sm font-extrabold text-[#2B1810]">
              Zero Cost for Verified NGOs
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#6B4C3B]">
              Community kitchens claim batches and coordinate pickups at no
              platform cost, maximizing meals served.
            </p>
          </div>
        </div>
      </RevealSection>

      {/* 3. How It Works */}
      <RevealSection
        id="how-it-works"
        className="scroll-mt-20 border-y border-[#EADFD4] bg-[#FAF4EE]/70 py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#EA580C]">
                How It Works
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-[#2B1810] sm:text-3xl">
                Four Coordinated Steps from Kitchen to Community
              </h2>
            </div>

            <span className="inline-flex items-center gap-2 self-start rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
              <Navigation className="h-3.5 w-3.5 text-emerald-700" />
              Live GPS Tracking Across All 3 Portals
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                icon: Utensils,
                title: "Supplier posts surplus",
                desc: "Messes, canteens, restaurants, cafes, or banquet kitchens log dish details, servings, allergens, and shelf-life.",
              },
              {
                step: "02",
                icon: HeartHandshake,
                title: "NGO claims the batch",
                desc: "Nearby verified NGOs atomically reserve the batch—preventing double claims—and dispatch a rider.",
              },
              {
                step: "03",
                icon: QrCode,
                title: "Rider verifies with QR",
                desc: "Assigned riders follow turn-by-turn routes and scan the supplier's Pickup QR or OTP to verify handoff.",
              },
              {
                step: "04",
                icon: Truck,
                title: "Meals reach people in need",
                desc: "Suppliers and NGOs watch live rider GPS & ETA until drop-off is confirmed and meals served are logged.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative flex flex-col justify-between rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-100 text-[#EA580C]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="tabular-nums text-xs font-extrabold text-[#B08D79]">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-extrabold text-[#2B1810]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#6B4C3B]">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </RevealSection>

      {/* 4. Who It's For (Three Dedicated Role Portals) */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#EA580C]">
            Who It&apos;s For
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-[#2B1810] sm:text-3xl">
            Three Dedicated Role Portals
          </h2>
          <p className="mt-1.5 text-sm text-[#6B4C3B]">
            Every partner gets a focused workspace with role-based access
            control and real-time GPS delivery tracking.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-2xs">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-[#EA580C]">
                <Utensils className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-[#2B1810]">
                Bulk Supplier Portal
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#6B4C3B]">
                For messes, canteens, restaurants, cafes, and banquet kitchens
                to post surplus meals, display pickup QR codes, and watch riders
                arrive live.
              </p>
            </div>
            <Link
              href="/login/mess"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-[#EA580C] hover:underline"
            >
              Sign in at /login/mess
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-2xs">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-[#2B1810]">
                Verified NGO Portal
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#6B4C3B]">
                Browse available pickups, atomically claim batches, track
                incoming riders on a live map, and confirm meals served.
              </p>
            </div>
            <Link
              href="/login/ngo"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:underline"
            >
              Sign in at /login/ngo
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-2xs">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <Truck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-[#2B1810]">
                Delivery Partner Portal
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#6B4C3B]">
                Share live GPS navigation across two-leg routes, verify pickups
                via QR or OTP, and update milestones from Assigned to Delivered.
              </p>
            </div>
            <Link
              href="/login/delivery"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-amber-800 hover:underline"
            >
              Sign in at /login/delivery
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </RevealSection>

      {/* 5. Key Features */}
      <RevealSection className="border-t border-[#EADFD4] bg-[#FAF4EE]/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#EA580C]">
              Key Features
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-[#2B1810] sm:text-3xl">
              Built for Speed, Safety &amp; Zero-Friction Coordination
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Clock,
                title: "Live Freshness Timers",
                desc: "Server-computed expiry timestamps tick in real time with urgent alerts and automatic expiry locking.",
              },
              {
                icon: QrCode,
                title: "QR-Verified Pickups",
                desc: "Unique per-batch QR codes and 4-digit OTPs confirm authentic supplier-to-rider handoffs.",
              },
              {
                icon: MapPin,
                title: "Live Delivery Tracking",
                desc: "Room-scoped SSE streams broadcast smooth GPS coordinates, ETAs, and milestones to linked portals.",
              },
              {
                icon: LayoutDashboard,
                title: "Role-Based Dashboards",
                desc: "Dedicated workflows for Bulk Suppliers, Verified NGOs, and Delivery Partners backed by JWT RBAC.",
              },
              {
                icon: BarChart3,
                title: "Impact Reports",
                desc: "NGOs log actual meals distributed after every drop-off for transparent campus and CSR reporting.",
              },
              {
                icon: ShieldCheck,
                title: "Atomic Claim Guard",
                desc: "Transactional claims guarantee two NGOs can never double-book the same cooked meal batch.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-2xs"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FAF4EE] text-[#EA580C]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-[#2B1810]">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6B4C3B]">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </RevealSection>

      {/* 6. Impact Counters (Animated from DB) */}
      <RevealSection
        id="impact"
        className="scroll-mt-20 border-y border-[#EADFD4] bg-[#2B1810] py-16 text-white"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#F97316]">
              Measured Community Impact
            </span>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              Live Rescue Metrics Across Partner Kitchens
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-5 lg:grid-cols-4">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <p className="text-3xl font-extrabold text-[#F97316] sm:text-4xl">
                <AnimatedCounter target={stats.totalMealsRescued} suffix="+" />
              </p>
              <p className="mt-1.5 text-xs font-semibold text-orange-100/80">
                Meals Rescued
              </p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <p className="text-3xl font-extrabold text-white sm:text-4xl">
                <AnimatedCounter
                  target={Math.round(stats.totalKgSaved)}
                  suffix=" kg"
                />
              </p>
              <p className="mt-1.5 text-xs font-semibold text-orange-100/80">
                Kg Diverted
              </p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <p className="text-3xl font-extrabold text-emerald-400 sm:text-4xl">
                <AnimatedCounter target={stats.activeNgosCount || 2} />
              </p>
              <p className="mt-1.5 text-xs font-semibold text-orange-100/80">
                Active NGOs
              </p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <p className="text-3xl font-extrabold text-white sm:text-4xl">
                <AnimatedCounter
                  target={stats.avgRescueMinutes}
                  prefix="~"
                  suffix=" min"
                />
              </p>
              <p className="mt-1.5 text-xs font-semibold text-orange-100/80">
                Avg Rescue Time
              </p>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* 7. Food Safety and Trust */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-[#EADFD4] bg-[#FAF4EE]/70 p-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#EA580C]">
              Food Safety &amp; Trust
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-[#2B1810]">
              Strict Hygiene, Freshness &amp; Verification Guardrails
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#6B4C3B]">
              Dignity and safety come first. Every meal batch follows clear
              storage, allergen disclosure, and verified chain-of-custody rules
              from kitchen line to community table.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
            <div className="rounded-2xl border border-[#EADFD4] bg-white p-5">
              <Thermometer className="h-5 w-5 text-[#EA580C]" />
              <h3 className="mt-3 text-sm font-extrabold text-[#2B1810]">
                Hygiene Guidelines
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6B4C3B]">
                Only untouched cooked food sealed in sanitized stainless cambros
                or food-grade thermal boxes is accepted.
              </p>
            </div>
            <div className="rounded-2xl border border-[#EADFD4] bg-white p-5">
              <Clock className="h-5 w-5 text-amber-700" />
              <h3 className="mt-3 text-sm font-extrabold text-[#2B1810]">
                Freshness Windows
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6B4C3B]">
                Server-calculated expiry timestamps enforce 90–240 minute safe
                windows and block expired pickups automatically.
              </p>
            </div>
            <div className="rounded-2xl border border-[#EADFD4] bg-white p-5">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <h3 className="mt-3 text-sm font-extrabold text-[#2B1810]">
                NGO Verification
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6B4C3B]">
                Partner kitchens and riders authenticate via role-gated logins
                and confirm handoffs with QR codes or OTPs.
              </p>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* 8. Testimonials / Partners */}
      <RevealSection className="border-t border-[#EADFD4] bg-[#FAF4EE]/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#EA580C]">
              Partners &amp; Voices
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-[#2B1810] sm:text-3xl">
              Trusted by Pune Kitchens, NGOs &amp; Rider Fleets
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                quote:
                  "Earlier we had to call three shelters after dinner hours. Now we post surplus in 20 seconds and watch the rider pull up to our Bibwewadi loading bay.",
                person: "Ramesh Kulkarni",
                org: "VIT Pune Annapurna Mess (Mess)",
              },
              {
                quote:
                  "The live incoming delivery map and ETA alerts let our volunteers prep serving stations before the van arrives. Zero guesswork, hot meals every night.",
                person: "Ananya Deshmukh",
                org: "Asha Deep Community Kitchen (Verified NGO)",
              },
              {
                quote:
                  "Two-leg navigation and instant QR verification mean I spend less time waiting at gates and deliver more batches while the food is still warm.",
                person: "Vikram Singh",
                org: "GreenWheel Rescue Fleet (Delivery Partner)",
              },
            ].map((t) => (
              <div
                key={t.person}
                className="flex flex-col justify-between rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-2xs"
              >
                <div>
                  <Quote className="h-6 w-6 text-[#EA580C]/60" />
                  <p className="mt-3 text-sm leading-relaxed text-[#2B1810]">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-5 border-t border-[#EADFD4] pt-4">
                  <p className="text-sm font-extrabold text-[#2B1810]">
                    {t.person}
                  </p>
                  <p className="text-xs font-semibold text-[#6B4C3B]">{t.org}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </RevealSection>

      {/* 9. FAQ Accordion */}
      <RevealSection className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#EA580C]">
            FAQ
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-[#2B1810] sm:text-3xl">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-[#EADFD4] bg-white"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-extrabold text-[#2B1810] hover:bg-[#FAF4EE]/60"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#EA580C] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[#EADFD4] bg-[#FAF4EE]/40 px-5 py-4 text-xs leading-relaxed text-[#6B4C3B] sm:text-sm">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </RevealSection>

      {/* 10. Call-to-Action Banner + Contact */}
      <RevealSection
        id="contact"
        className="scroll-mt-20 mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-8 rounded-3xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] p-8 text-white shadow-md lg:flex-row lg:items-center lg:p-12">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold sm:text-4xl">
              Join the rescue network.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-orange-100 sm:text-base">
              Whether you manage a campus mess, restaurant kitchen, charitable
              shelter, or EV delivery fleet, help ensure surplus cooked food
              feeds people—not landfills.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-semibold text-orange-100">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                support@annapurnaconnect.org
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                +91 20 2428 0011 (Pune Dispatch Desk)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/login/mess"
              className="rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-[#EA580C] shadow-xs transition-colors hover:bg-orange-50"
            >
              Join as Supplier
            </Link>
            <Link
              href="/login/ngo"
              className="rounded-2xl border border-white/40 bg-white/10 px-5 py-3 text-sm font-extrabold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
            >
              Join as NGO
            </Link>
            <Link
              href="/login/delivery"
              className="rounded-2xl border border-white/40 bg-[#2B1810] px-5 py-3 text-sm font-extrabold text-white transition-colors hover:bg-[#3F2418]"
            >
              Ride With Us
            </Link>
          </div>
        </div>
      </RevealSection>
    </div>
  );
}
