"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  Truck,
  Utensils,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { DEMO_ACCOUNTS, type UserRole } from "@/lib/types";

interface RoleLoginViewProps {
  roleKey: "mess" | "ngo" | "delivery";
  title: string;
  subtitle: string;
  badgeText: string;
  highlights: string[];
  secondaryAccount?: {
    label: string;
    email: string;
  };
}

export function RoleLoginView({
  roleKey,
  title,
  subtitle,
  badgeText,
  highlights,
  secondaryAccount,
}: RoleLoginViewProps) {
  const { login } = useAuth();
  const router = useRouter();
  const demo = DEMO_ACCOUNTS[roleKey];

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const Icon =
    roleKey === "mess"
      ? Utensils
      : roleKey === "ngo"
      ? HeartHandshake
      : Truck;

  const accentBg =
    roleKey === "mess"
      ? "bg-orange-100 text-[#EA580C]"
      : roleKey === "ngo"
      ? "bg-emerald-100 text-emerald-700"
      : "bg-amber-100 text-amber-800";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      const { redirectTo } = await login(
        email.trim(),
        password,
        demo.role as UserRole
      );
      router.push(redirectTo);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (targetEmail: string) => {
    setEmail(targetEmail);
    setPassword(demo.password);
    setError(null);
    setLoading(true);
    try {
      const { redirectTo } = await login(
        targetEmail,
        demo.password,
        demo.role as UserRole
      );
      router.push(redirectTo);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-[#EADFD4] bg-white shadow-sm lg:grid-cols-12">
        {/* Left Role Context Panel */}
        <div className="flex flex-col justify-between bg-[#FAF4EE] p-8 lg:col-span-5">
          <div>
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${accentBg}`}
            >
              <Icon className="h-3.5 w-3.5" />
              {badgeText}
            </span>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#2B1810] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#6B4C3B]">
              {subtitle}
            </p>

            <ul className="mt-6 space-y-3">
              {highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-xs font-medium text-[#2B1810]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 border-t border-[#EADFD4] pt-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A5B49]">
              Switch Portal
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {roleKey !== "mess" && (
                <Link
                  href="/login/mess"
                  className="rounded-lg border border-[#EADFD4] bg-white px-3 py-1.5 text-xs font-bold text-[#2B1810] hover:border-[#EA580C]"
                >
                  Supplier Login
                </Link>
              )}
              {roleKey !== "ngo" && (
                <Link
                  href="/login/ngo"
                  className="rounded-lg border border-[#EADFD4] bg-white px-3 py-1.5 text-xs font-bold text-[#2B1810] hover:border-[#EA580C]"
                >
                  NGO Login
                </Link>
              )}
              {roleKey !== "delivery" && (
                <Link
                  href="/login/delivery"
                  className="rounded-lg border border-[#EADFD4] bg-white px-3 py-1.5 text-xs font-bold text-[#2B1810] hover:border-[#EA580C]"
                >
                  Delivery Login
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="p-8 sm:p-10 lg:col-span-7">
          <h2 className="text-xl font-extrabold text-[#2B1810]">
            Sign in to your {demo.label} account
          </h2>
          <p className="mt-1 text-xs text-[#6B4C3B]">
            Authenticated sessions use role-scoped HTTP-only JWT cookies.
          </p>

          {/* Demo Credentials Helper */}
          <div className="mt-5 rounded-2xl border border-orange-200 bg-[#FAF4EE]/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#EA580C]">
                <Sparkles className="h-3.5 w-3.5" />
                Demo Credentials Helper
              </span>
              <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#2B1810]">
                {demo.email} / {demo.password}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickDemo(demo.email)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#DC4C07] disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Instant Sign In ({demo.organization})
              </button>
              {secondaryAccount && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickDemo(secondaryAccount.email)}
                  className="rounded-xl border border-[#EADFD4] bg-white px-3 py-2 text-xs font-bold text-[#2B1810] hover:border-[#EA580C] disabled:opacity-60"
                >
                  {secondaryAccount.label}
                </button>
              )}
              {roleKey === "mess" && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickDemo("cafe@annapurna.edu")}
                  className="rounded-xl border border-[#EADFD4] bg-white px-3 py-2 text-xs font-bold text-[#2B1810] hover:border-[#EA580C] disabled:opacity-60"
                >
                  Cafe Demo (Roast &amp; Crumb)
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
              >
                Organization Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6B58]" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={demo.email}
                  className="w-full rounded-xl border border-[#EADFD4] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#2B1810] placeholder:text-[#A38777] focus:border-[#EA580C] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-bold uppercase tracking-wider text-[#6B4C3B]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A6B58]" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  className="w-full rounded-xl border border-[#EADFD4] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#2B1810] placeholder:text-[#A38777] focus:border-[#EA580C] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2B1810] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#3F2418] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Sign In to {demo.label} Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
