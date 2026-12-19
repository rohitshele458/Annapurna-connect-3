import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-[#2B1810]">Privacy Policy</h1>
      <p className="mt-3 text-sm leading-relaxed text-[#6B4C3B]">
        AnnapurnaConnect collects only the operational information required to
        coordinate safe surplus food pickups: organization names, pickup/drop
        coordinates, contact phone numbers for handoffs, and real-time rider
        GPS coordinates while a rescue run is active.
      </p>
      <p className="mt-3 text-sm leading-relaxed text-[#6B4C3B]">
        Live rider location streams are strictly scoped to the assigned rider,
        the originating supplier, and the claiming NGO for that specific
        delivery, and broadcasting stops automatically once the batch is marked
        Delivered.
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
