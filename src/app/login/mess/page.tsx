import { RoleLoginView } from "@/components/RoleLoginView";

export default function MessLoginPage() {
  return (
    <RoleLoginView
      roleKey="mess"
      badgeText="Bulk Food Supplier Portal"
      title="Bulk Supplier Login"
      subtitle="For managers and staff across college messes, canteens, restaurants, cafes, banquet kitchens, and corporate dining halls to post surplus meals, view pickup QR codes, and hand off pickups."
      highlights={[
        "Publish surplus meal batches with supplier type tags & server-verified expiry timers",
        "Display unique Pickup QR Codes for fast rider verification at handoff",
        "Track live NGO claims and delivery pickup status in real time",
      ]}
      secondaryAccount={{
        label: "Restaurant Demo (Spice Courtyard)",
        email: "restaurant@annapurna.edu",
      }}
    />
  );
}
