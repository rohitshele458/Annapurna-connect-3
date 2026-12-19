import { RoleLoginView } from "@/components/RoleLoginView";

export default function DeliveryLoginPage() {
  return (
    <RoleLoginView
      roleKey="delivery"
      badgeText="Delivery Partner Fleet"
      title="Delivery Partner Login"
      subtitle="For riders and volunteers to accept assigned pickup-to-drop-off runs, scan supplier pickup QR codes to verify handoff live, and update transit status."
      highlights={[
        "Accept assigned or open rescue runs across messes, canteens, restaurants & cafes",
        "Scan pickup QR codes (camera or manual code fallback) to verify handoff live",
        "Update milestones: Assigned → Picked Up at Supplier → Delivered to NGO",
      ]}
      secondaryAccount={{
        label: "Insulated Van Demo",
        email: "fleet@annapurna.edu",
      }}
    />
  );
}
