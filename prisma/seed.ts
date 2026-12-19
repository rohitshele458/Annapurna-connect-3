import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding AnnapurnaConnect Pune multi-supplier database...");

  await prisma.riderLocation.deleteMany();
  await prisma.delivery.deleteMany();
  await prisma.foodListing.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("annapurna123", 10);

  // Bulk Food Suppliers around Pune (role: "MESS")
  const mess1 = await prisma.user.create({
    data: {
      email: "mess@annapurna.edu",
      passwordHash,
      name: "Ramesh Kulkarni",
      role: "MESS",
      organizationName: "VIT Pune Annapurna Mess",
      supplierType: "Mess",
      location: "VIT Pune Campus, Upper Indira Nagar, Bibwewadi",
      zone: "Bibwewadi",
      latitude: 18.4636,
      longitude: 73.8682,
      phone: "+91 98201 44120",
    },
  });

  const canteen1 = await prisma.user.create({
    data: {
      email: "canteen@annapurna.edu",
      passwordHash,
      name: "Meenakshi Iyer",
      role: "MESS",
      organizationName: "Central Academic Canteen",
      supplierType: "Canteen",
      location: "Shivajinagar Campus Quad, Pune",
      zone: "Shivajinagar",
      latitude: 18.5293,
      longitude: 73.8565,
      phone: "+91 98201 55890",
    },
  });

  const restaurant1 = await prisma.user.create({
    data: {
      email: "restaurant@annapurna.edu",
      passwordHash,
      name: "Arjun Malhotra",
      role: "MESS",
      organizationName: "Spice Courtyard Bistro",
      supplierType: "Restaurant",
      location: "Fergusson College Road, Deccan Gymkhana, Pune",
      zone: "Deccan",
      latitude: 18.5204,
      longitude: 73.8415,
      phone: "+91 98201 66741",
    },
  });

  const cafe1 = await prisma.user.create({
    data: {
      email: "cafe@annapurna.edu",
      passwordHash,
      name: "Tara Kapoor",
      role: "MESS",
      organizationName: "Roast & Crumb Artisan Cafe",
      supplierType: "Cafe",
      location: "Lane 6, Koregaon Park, Pune",
      zone: "Koregaon Park",
      latitude: 18.5362,
      longitude: 73.8939,
      phone: "+91 98201 77432",
    },
  });

  const banquet1 = await prisma.user.create({
    data: {
      email: "banquet@annapurna.edu",
      passwordHash,
      name: "Devendra Joshi",
      role: "MESS",
      organizationName: "Grand Heritage Banquet Kitchen",
      supplierType: "Banquet Kitchen",
      location: "Tilak Road, Swargate, Pune",
      zone: "Swargate",
      latitude: 18.5018,
      longitude: 73.8567,
      phone: "+91 98201 88912",
    },
  });

  // Verified Partner NGOs around Pune
  const ngo1 = await prisma.user.create({
    data: {
      email: "ngo@annapurna.edu",
      passwordHash,
      name: "Ananya Deshmukh",
      role: "NGO",
      organizationName: "Asha Deep Community Kitchen",
      location: "14 Seva Marg, Dhankawadi, Pune",
      zone: "Dhankawadi",
      latitude: 18.4671,
      longitude: 73.8532,
      phone: "+91 98112 33041",
    },
  });

  const ngo2 = await prisma.user.create({
    data: {
      email: "kitchen@annapurna.edu",
      passwordHash,
      name: "Suresh Nair",
      role: "NGO",
      organizationName: "Roti Bank Youth Shelter",
      location: "22 Station Road, Camp Area, Pune",
      zone: "Camp",
      latitude: 18.5246,
      longitude: 73.8786,
      phone: "+91 98112 77812",
    },
  });

  // Delivery Partners
  const rider1 = await prisma.user.create({
    data: {
      email: "rider@annapurna.edu",
      passwordHash,
      name: "Vikram Singh",
      role: "DELIVERY",
      organizationName: "GreenWheel Rescue Fleet",
      location: "Bibwewadi Dispatch Hub, Pune",
      zone: "Bibwewadi",
      latitude: 18.4712,
      longitude: 73.8645,
      phone: "+91 99104 61209",
      vehicleInfo: "Electric Cargo Scooter · MH-12-EV-2219",
    },
  });

  const rider2 = await prisma.user.create({
    data: {
      email: "fleet@annapurna.edu",
      passwordHash,
      name: "Farhan Shaikh",
      role: "DELIVERY",
      organizationName: "Annapurna Volunteer Riders",
      location: "Swargate Hub Stand, Pune",
      zone: "Swargate",
      latitude: 18.5011,
      longitude: 73.8615,
      phone: "+91 99104 88345",
      vehicleInfo: "Insulated Van · MH-12-VN-8802",
    },
  });

  const now = Date.now();
  const min = 60 * 1000;

  // 1. Urgent VIT Pune Mess Batch (18 mins left)
  await prisma.foodListing.create({
    data: {
      title: "Dal Tadka & Steamed Jeera Rice",
      description:
        "Freshly prepared hostel lunch packed in 3 insulated stainless steel cambros. Medium spice, tempered with cumin.",
      servings: 45,
      estimatedKg: 14.5,
      dietaryTag: "Veg",
      allergenNotes: "Contains cow ghee (dairy). Nut-free & gluten-free.",
      messName: mess1.organizationName,
      supplierType: "Mess",
      pickupLocation: mess1.location,
      zone: mess1.zone,
      latitude: mess1.latitude,
      longitude: mess1.longitude,
      distanceKm: 1.8,
      pickupQrToken: "AC-QR-MESS01",
      preparedAt: new Date(now - 102 * min),
      shelfLifeMinutes: 120,
      expiresAt: new Date(now + 18 * min),
      status: "AVAILABLE",
      messId: mess1.id,
    },
  });

  // 2. Expiring Soon Canteen Batch (42 mins left)
  await prisma.foodListing.create({
    data: {
      title: "Veg Pulao & Boondi Raita",
      description:
        "Aromatic basmati pulao with seasonal peas & carrots, packed with chilled raita containers.",
      servings: 60,
      estimatedKg: 18.0,
      dietaryTag: "Veg",
      allergenNotes: "Raita contains curd (dairy). Cashew-free.",
      messName: canteen1.organizationName,
      supplierType: "Canteen",
      pickupLocation: canteen1.location,
      zone: canteen1.zone,
      latitude: canteen1.latitude,
      longitude: canteen1.longitude,
      distanceKm: 2.4,
      pickupQrToken: "AC-QR-CANT02",
      preparedAt: new Date(now - 78 * min),
      shelfLifeMinutes: 120,
      expiresAt: new Date(now + 42 * min),
      status: "AVAILABLE",
      messId: canteen1.id,
    },
  });

  // 3. Restaurant Batch (1h 35m left)
  await prisma.foodListing.create({
    data: {
      title: "Kadai Paneer, Dal Makhani & Tandoori Rotis",
      description:
        "Unserved buffet surplus sealed in food-grade aluminum gastronorm trays straight from the warm kitchen line.",
      servings: 50,
      estimatedKg: 16.5,
      dietaryTag: "Veg",
      allergenNotes: "Contains dairy (paneer, cream, butter) and wheat.",
      messName: restaurant1.organizationName,
      supplierType: "Restaurant",
      pickupLocation: restaurant1.location,
      zone: restaurant1.zone,
      latitude: restaurant1.latitude,
      longitude: restaurant1.longitude,
      distanceKm: 3.1,
      pickupQrToken: "AC-QR-REST03",
      preparedAt: new Date(now - 35 * min),
      shelfLifeMinutes: 130,
      expiresAt: new Date(now + 95 * min),
      status: "AVAILABLE",
      messId: restaurant1.id,
    },
  });

  // 4. Cafe Batch - Vegan (2h 10m left)
  await prisma.foodListing.create({
    data: {
      title: "Roasted Veg Quinoa Bowls & Wholegrain Wraps",
      description:
        "Individually boxed cafe surplus — grilled zucchini, chickpeas, herbed quinoa, and whole-wheat hummus wraps.",
      servings: 32,
      estimatedKg: 9.8,
      dietaryTag: "Vegan",
      allergenNotes: "Contains sesame (tahini) and wheat. 100% dairy-free.",
      messName: cafe1.organizationName,
      supplierType: "Cafe",
      pickupLocation: cafe1.location,
      zone: cafe1.zone,
      latitude: cafe1.latitude,
      longitude: cafe1.longitude,
      distanceKm: 2.2,
      pickupQrToken: "AC-QR-CAFE04",
      preparedAt: new Date(now - 20 * min),
      shelfLifeMinutes: 150,
      expiresAt: new Date(now + 130 * min),
      status: "AVAILABLE",
      messId: cafe1.id,
    },
  });

  // 5. Banquet Kitchen Batch - Jain (2h 45m left)
  await prisma.foodListing.create({
    data: {
      title: "Jain Saffron Veg Biryani & Mirchi Salan",
      description:
        "Prepared without onion, garlic, or root vegetables for a corporate conference lunch; untouched sealed chafing pans.",
      servings: 90,
      estimatedKg: 27.0,
      dietaryTag: "Jain",
      allergenNotes: "No onion/garlic. Contains cashews and peanut salan.",
      messName: banquet1.organizationName,
      supplierType: "Banquet Kitchen",
      pickupLocation: banquet1.location,
      zone: banquet1.zone,
      latitude: banquet1.latitude,
      longitude: banquet1.longitude,
      distanceKm: 1.9,
      pickupQrToken: "AC-QR-BANQ05",
      preparedAt: new Date(now - 15 * min),
      shelfLifeMinutes: 180,
      expiresAt: new Date(now + 165 * min),
      status: "AVAILABLE",
      messId: banquet1.id,
    },
  });

  // 6. CLAIMED batch awaiting QR scan pickup verification at Restaurant
  const claimedListing = await prisma.foodListing.create({
    data: {
      title: "Rajma Masala & Steamed Basmati Rice",
      description:
        "Protein-rich red kidney bean curry with steamed rice packed in 4 sealed containers. Ready for QR pickup verification.",
      servings: 50,
      estimatedKg: 15.5,
      dietaryTag: "Vegan",
      allergenNotes: "Dairy-free, nut-free, gluten-free.",
      messName: restaurant1.organizationName,
      supplierType: "Restaurant",
      pickupLocation: restaurant1.location,
      zone: restaurant1.zone,
      latitude: restaurant1.latitude,
      longitude: restaurant1.longitude,
      distanceKm: 2.9,
      pickupQrToken: "AC-QR-CLAIM06",
      preparedAt: new Date(now - 50 * min),
      shelfLifeMinutes: 180,
      expiresAt: new Date(now + 130 * min),
      status: "CLAIMED",
      claimNotes: "Scan supplier QR code AC-QR-CLAIM06 at Bistro side entrance.",
      messId: restaurant1.id,
      claimedByNgoId: ngo1.id,
      claimedAt: new Date(now - 12 * min),
    },
  });

  await prisma.delivery.create({
    data: {
      foodListingId: claimedListing.id,
      riderId: rider1.id,
      pickupMode: "DELIVERY_PARTNER",
      status: "ASSIGNED",
      qrVerified: false,
      pickupOtp: "4821",
      pickupLatitude: restaurant1.latitude,
      pickupLongitude: restaurant1.longitude,
      dropoffLatitude: ngo1.latitude,
      dropoffLongitude: ngo1.longitude,
      dropoffLocation: ngo1.location,
      dropoffOrgName: ngo1.organizationName,
      routeDistanceKm: 6.4,
      etaMinutes: 22,
      assignedAt: new Date(now - 11 * min),
      notes: "Insulated hot-box strapped to EV cargo rack.",
      riderLocation: {
        create: {
          riderId: rider1.id,
          lat: 18.5085,
          lng: 73.848,
          heading: 195,
          speed: 24,
          timestamp: new Date(now - 3 * 1000),
        },
      },
    },
  });

  // 7. IN_TRANSIT batch (QR Verified & Picked Up at VIT Pune Mess -> Asha Deep NGO)
  const transitListing = await prisma.foodListing.create({
    data: {
      title: "Chana Masala & Whole Wheat Phulkas",
      description:
        "Surplus dinner batch sealed at 72°C inside food-grade insulated drums.",
      servings: 70,
      estimatedKg: 21.0,
      dietaryTag: "Vegan",
      allergenNotes: "Contains wheat (gluten). Dairy-free & nut-free.",
      messName: mess1.organizationName,
      supplierType: "Mess",
      pickupLocation: mess1.location,
      zone: mess1.zone,
      latitude: mess1.latitude,
      longitude: mess1.longitude,
      distanceKm: 2.1,
      pickupQrToken: "AC-QR-TRANS07",
      qrVerifiedAt: new Date(now - 8 * min),
      preparedAt: new Date(now - 65 * min),
      shelfLifeMinutes: 180,
      expiresAt: new Date(now + 115 * min),
      status: "IN_TRANSIT",
      claimNotes: "Prioritize Shelter Wing B dinner service.",
      messId: mess1.id,
      claimedByNgoId: ngo1.id,
      claimedAt: new Date(now - 24 * min),
    },
  });

  await prisma.delivery.create({
    data: {
      foodListingId: transitListing.id,
      riderId: rider1.id,
      pickupMode: "DELIVERY_PARTNER",
      status: "IN_TRANSIT",
      qrVerified: true,
      verificationMethod: "QR_SCAN",
      pickupOtp: "7390",
      pickupLatitude: mess1.latitude,
      pickupLongitude: mess1.longitude,
      dropoffLatitude: ngo1.latitude,
      dropoffLongitude: ngo1.longitude,
      dropoffLocation: ngo1.location,
      dropoffOrgName: ngo1.organizationName,
      routeDistanceKm: 2.5,
      etaMinutes: 5,
      assignedAt: new Date(now - 23 * min),
      arrivedPickupAt: new Date(now - 11 * min),
      pickedUpAt: new Date(now - 8 * min),
      notes: "QR verified at VIT Pune Bibwewadi loading bay.",
      riderLocation: {
        create: {
          riderId: rider1.id,
          lat: 18.4654,
          lng: 73.8602,
          heading: 270,
          speed: 26,
          timestamp: new Date(now - 2 * 1000),
        },
      },
    },
  });

  // 8. DELIVERED batch #1 (Canteen)
  const delivered1 = await prisma.foodListing.create({
    data: {
      title: "Sambar, Idli & Coconut Chutney",
      description:
        "Morning breakfast surplus from Central Canteen, safely packed in hot cases.",
      servings: 85,
      estimatedKg: 22.0,
      dietaryTag: "Vegan",
      allergenNotes: "Dairy-free, contains mustard & coconut.",
      messName: canteen1.organizationName,
      supplierType: "Canteen",
      pickupLocation: canteen1.location,
      zone: canteen1.zone,
      latitude: canteen1.latitude,
      longitude: canteen1.longitude,
      distanceKm: 2.6,
      pickupQrToken: "AC-QR-DELIV08",
      qrVerifiedAt: new Date(now - 195 * min),
      preparedAt: new Date(now - 240 * min),
      shelfLifeMinutes: 180,
      expiresAt: new Date(now - 60 * min),
      status: "DELIVERED",
      impactMealsLogged: 88,
      impactNotes:
        "Distributed hot at Dhankawadi community breakfast drive to 88 daily-wage workers & families.",
      messId: canteen1.id,
      claimedByNgoId: ngo1.id,
      claimedAt: new Date(now - 210 * min),
    },
  });

  await prisma.delivery.create({
    data: {
      foodListingId: delivered1.id,
      riderId: rider1.id,
      pickupMode: "DELIVERY_PARTNER",
      status: "DELIVERED",
      qrVerified: true,
      verificationMethod: "QR_SCAN",
      pickupOtp: "1104",
      pickupLatitude: canteen1.latitude,
      pickupLongitude: canteen1.longitude,
      dropoffLatitude: ngo1.latitude,
      dropoffLongitude: ngo1.longitude,
      dropoffLocation: ngo1.location,
      dropoffOrgName: ngo1.organizationName,
      routeDistanceKm: 7.2,
      etaMinutes: 24,
      assignedAt: new Date(now - 208 * min),
      arrivedPickupAt: new Date(now - 198 * min),
      pickedUpAt: new Date(now - 195 * min),
      arrivedDropAt: new Date(now - 183 * min),
      deliveredAt: new Date(now - 181 * min),
      notes: "QR verified at pickup; temperature above 65°C on drop-off.",
    },
  });

  // 9. DELIVERED batch #2 (Banquet Kitchen)
  const delivered2 = await prisma.foodListing.create({
    data: {
      title: "Mixed Veg Sabzi & Paratha Meal Boxes",
      description:
        "Individually portioned biodegradable meal boxes from Grand Heritage Banquet Kitchen.",
      servings: 110,
      estimatedKg: 31.5,
      dietaryTag: "Veg",
      allergenNotes: "Contains wheat and traces of ghee.",
      messName: banquet1.organizationName,
      supplierType: "Banquet Kitchen",
      pickupLocation: banquet1.location,
      zone: banquet1.zone,
      latitude: banquet1.latitude,
      longitude: banquet1.longitude,
      distanceKm: 2.8,
      pickupQrToken: "AC-QR-DELIV09",
      qrVerifiedAt: new Date(now - 318 * min),
      preparedAt: new Date(now - 360 * min),
      shelfLifeMinutes: 210,
      expiresAt: new Date(now - 150 * min),
      status: "DELIVERED",
      impactMealsLogged: 110,
      impactNotes:
        "All 110 meal boxes served at Camp Area night shelter within 35 minutes of pickup.",
      messId: banquet1.id,
      claimedByNgoId: ngo2.id,
      claimedAt: new Date(now - 335 * min),
    },
  });

  await prisma.delivery.create({
    data: {
      foodListingId: delivered2.id,
      riderId: rider2.id,
      pickupMode: "DELIVERY_PARTNER",
      status: "DELIVERED",
      qrVerified: true,
      verificationMethod: "QR_SCAN",
      pickupOtp: "5592",
      pickupLatitude: banquet1.latitude,
      pickupLongitude: banquet1.longitude,
      dropoffLatitude: ngo2.latitude,
      dropoffLongitude: ngo2.longitude,
      dropoffLocation: ngo2.location,
      dropoffOrgName: ngo2.organizationName,
      routeDistanceKm: 4.1,
      etaMinutes: 16,
      assignedAt: new Date(now - 333 * min),
      arrivedPickupAt: new Date(now - 321 * min),
      pickedUpAt: new Date(now - 318 * min),
      arrivedDropAt: new Date(now - 304 * min),
      deliveredAt: new Date(now - 301 * min),
      notes: "Delivered smoothly via insulated van.",
    },
  });

  console.log(
    "Seeded 9 Pune users, 9 multi-supplier listings with coordinates, and 4 deliveries."
  );
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
