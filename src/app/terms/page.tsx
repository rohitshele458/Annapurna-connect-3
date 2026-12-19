import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-[#2B1810]">
        Terms &amp; Food Safety Guidelines
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#6B4C3B]">
        Bulk food suppliers agree to list only untouched, hygienically stored
        cooked meals with accurate allergen disclosures and conservative
        shelf-life durations. Batches whose freshness window expires are
        automatically locked from claims.
      </p>
      <p className="mt-3 text-sm leading-relaxed text-[#6B4C3B]">
        Partner NGOs and delivery riders agree to verify handoffs via pickup QR
        code or OTP and distribute meals promptly to community beneficiaries.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block text-sm font-bold text-[#EA580C] hover:underline"
      >
        ← Back to Home
      </Link>
    </div>
  );
}
