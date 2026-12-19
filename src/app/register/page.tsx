import Link from "next/link";
import { ArrowRight, HeartHandshake, Truck, Utensils } from "lucide-react";

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <span className="inline-flex rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-bold text-[#C2410C]">
          Partner Onboarding
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#2B1810] sm:text-4xl">
          Join the AnnapurnaConnect Rescue Network
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#6B4C3B]">
          Choose your organization role below to onboard with verified demo
          credentials or request partner verification.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-xs">
          <div>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-[#EA580C]">
              <Utensils className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-[#2B1810]">
              Bulk Food Supplier
            </h2>
            <p className="mt-1.5 text-sm text-[#6B4C3B]">
              For college messes, canteens, restaurants, cafes, banquet halls,
              and corporate dining kitchens.
            </p>
          </div>
          <Link
            href="/login/mess"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#DC4C07]"
          >
            Supplier Portal &amp; Demo Sign-In
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-xs">
          <div>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-[#2B1810]">
              Verified NGO / Kitchen
            </h2>
            <p className="mt-1.5 text-sm text-[#6B4C3B]">
              For registered charitable trusts, community kitchens, and youth
              shelters receiving meals.
            </p>
          </div>
          <Link
            href="/login/ngo"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
          >
            NGO Portal &amp; Demo Sign-In
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#EADFD4] bg-white p-6 shadow-xs">
          <div>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Truck className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-[#2B1810]">
              Delivery Partner / Fleet
            </h2>
            <p className="mt-1.5 text-sm text-[#6B4C3B]">
              For EV cargo riders, volunteer drivers, and insulated-van logistics
              teams.
            </p>
          </div>
          <Link
            href="/login/delivery"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2B1810] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#3F2418]"
          >
            Rider Portal &amp; Demo Sign-In
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
