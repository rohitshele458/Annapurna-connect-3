import { RoleLoginView } from "@/components/RoleLoginView";

export default function NgoLoginPage() {
  return (
    <RoleLoginView
      roleKey="ngo"
      badgeText="Verified NGO Portal"
      title="NGO & Community Kitchen Login"
      subtitle="For verified charitable kitchens and shelters to browse live surplus meals, atomically reserve batches, track incoming riders, and log meal distribution impact."
      highlights={[
        "Browse live campus surplus food filtered by Veg, Vegan, or Jain tags",
        "Atomic pickup claiming prevents double-booking across NGOs",
        "Track rider transit milestones and log exact meals served",
      ]}
      secondaryAccount={{
        label: "Roti Bank Demo",
        email: "kitchen@annapurna.edu",
      }}
    />
  );
}
