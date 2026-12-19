import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireRole } from "@/lib/auth";
import { broadcastEvent } from "@/lib/events";
import { SUPPLIER_TYPES } from "@/lib/types";

async function syncExpiredListings() {
  const now = new Date();
  await prisma.foodListing.updateMany({
    where: {
      status: "AVAILABLE",
      expiresAt: { lte: now },
    },
    data: {
      status: "EXPIRED",
    },
  });
}

async function computeImpactStats() {
  const [deliveredAgg, activeCount, transitCount, partnerCount, deliveredRows] =
    await Promise.all([
      prisma.foodListing.aggregate({
        where: { status: { in: ["DELIVERED", "IN_TRANSIT", "CLAIMED"] } },
        _sum: { servings: true, estimatedKg: true },
      }),
      prisma.foodListing.count({ where: { status: "AVAILABLE" } }),
      prisma.foodListing.count({
        where: { status: { in: ["CLAIMED", "IN_TRANSIT"] } },
      }),
      prisma.user.count({ where: { role: { in: ["MESS", "NGO"] } } }),
      prisma.delivery.findMany({
        where: { status: "DELIVERED", deliveredAt: { not: null } },
        select: { assignedAt: true, deliveredAt: true },
      }),
    ]);

  let avgRescueMinutes = 19;
  if (deliveredRows.length > 0) {
    const totalMins = deliveredRows.reduce((sum, row) => {
      if (!row.deliveredAt) return sum;
      return (
        sum +
        Math.max(
          5,
          Math.round((row.deliveredAt.getTime() - row.assignedAt.getTime()) / 60000)
        )
      );
    }, 0);
    avgRescueMinutes = Math.round(totalMins / deliveredRows.length);
  }

  return {
    totalMealsRescued: deliveredAgg._sum.servings ?? 0,
    totalKgSaved: Math.round((deliveredAgg._sum.estimatedKg ?? 0) * 10) / 10,
    activeListingsCount: activeCount,
    inTransitCount: transitCount,
    partnerOrgsCount: partnerCount,
    avgRescueMinutes,
  };
}

function generateQrToken(): string {
  return `AC-QR-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function GET(req: NextRequest) {
  try {
    await syncExpiredListings();

    const { searchParams } = new URL(req.url);
    const statusParam = (searchParams.get("status") || "ACTIVE").toUpperCase();
    const dietaryParam = searchParams.get("dietary") || "ALL";
    const supplierTypeParam = searchParams.get("supplierType") || "ALL";
    const searchParam = (searchParams.get("search") || "").trim();
    const mine = searchParams.get("mine") === "true";

    const where: Record<string, unknown> = {};

    if (statusParam === "ACTIVE") {
      where.status = { in: ["AVAILABLE", "CLAIMED", "IN_TRANSIT"] };
    } else if (statusParam !== "ALL") {
      where.status = statusParam;
    }

    if (dietaryParam !== "ALL") {
      where.dietaryTag = dietaryParam;
    }

    if (supplierTypeParam !== "ALL") {
      where.supplierType = supplierTypeParam;
    }

    if (searchParam) {
      where.OR = [
        { title: { contains: searchParam } },
        { messName: { contains: searchParam } },
        { supplierType: { contains: searchParam } },
        { pickupLocation: { contains: searchParam } },
        { zone: { contains: searchParam } },
      ];
    }

    if (mine) {
      const user = await getSessionUser();
      if (!user) {
        return NextResponse.json(
          { error: "Authentication required for personal listings." },
          { status: 401 }
        );
      }
      if (user.role === "MESS") {
        where.messId = user.id;
      } else if (user.role === "NGO") {
        where.claimedByNgoId = user.id;
      }
    }

    const [listings, stats, ngoUsers] = await Promise.all([
      prisma.foodListing.findMany({
        where,
        orderBy: [{ status: "asc" }, { expiresAt: "asc" }],
        include: {
          claimedByNgo: {
            select: {
              id: true,
              name: true,
              organizationName: true,
              location: true,
              latitude: true,
              longitude: true,
              phone: true,
            },
          },
          delivery: {
            include: {
              rider: {
                select: {
                  id: true,
                  name: true,
                  phone: true,
                  organizationName: true,
                  vehicleInfo: true,
                },
              },
              riderLocation: true,
            },
          },
        },
      }),
      computeImpactStats(),
      prisma.user.findMany({
        where: { role: "NGO" },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          organizationName: true,
          location: true,
          zone: true,
          latitude: true,
          longitude: true,
          phone: true,
        },
      }),
    ]);

    const ngoHubs = ngoUsers
      .filter((n) => n.latitude !== null && n.longitude !== null)
      .map((n) => ({
        ...n,
        latitude: n.latitude as number,
        longitude: n.longitude as number,
      }));

    return NextResponse.json({ listings, stats, ngoHubs });
  } catch (err) {
    console.error("GET /api/food-listings error:", err);
    return NextResponse.json(
      { error: "Failed to load surplus food listings." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["MESS"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const servings = Number(body.servings);
    const estimatedKg =
      body.estimatedKg !== undefined && body.estimatedKg !== ""
        ? Number(body.estimatedKg)
        : Math.round(servings * 0.32 * 10) / 10;
    const messName =
      typeof body.messName === "string" && body.messName.trim()
        ? body.messName.trim()
        : auth.user.organizationName;
    const supplierTypeRaw =
      typeof body.supplierType === "string" ? body.supplierType.trim() : "";
    const supplierType = (SUPPLIER_TYPES as readonly string[]).includes(
      supplierTypeRaw
    )
      ? supplierTypeRaw
      : auth.user.supplierType || "Mess";
    const pickupLocation =
      typeof body.pickupLocation === "string" && body.pickupLocation.trim()
        ? body.pickupLocation.trim()
        : auth.user.location;
    const zone =
      typeof body.zone === "string" && body.zone.trim()
        ? body.zone.trim()
        : auth.user.zone;
    const dietaryTag = ["Veg", "Vegan", "Jain"].includes(body.dietaryTag)
      ? body.dietaryTag
      : "Veg";
    const allergenNotes =
      typeof body.allergenNotes === "string" ? body.allergenNotes.trim() : null;
    const description =
      typeof body.description === "string" ? body.description.trim() : null;
    const imageUrl =
      typeof body.imageUrl === "string" && body.imageUrl.trim()
        ? body.imageUrl.trim()
        : null;
    const shelfLifeMinutes = Number(body.shelfLifeMinutes);
    const preparedAt = body.preparedAt ? new Date(body.preparedAt) : new Date();

    if (!title || title.length < 3) {
      return NextResponse.json(
        { error: "Please enter a food item name (at least 3 characters)." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(servings) || servings < 5 || servings > 2000) {
      return NextResponse.json(
        { error: "Estimated servings must be between 5 and 2000 people." },
        { status: 400 }
      );
    }
    if (
      !Number.isFinite(shelfLifeMinutes) ||
      shelfLifeMinutes < 20 ||
      shelfLifeMinutes > 720
    ) {
      return NextResponse.json(
        { error: "Shelf-life duration must be between 20 and 720 minutes." },
        { status: 400 }
      );
    }
    if (Number.isNaN(preparedAt.getTime())) {
      return NextResponse.json(
        { error: "Invalid prepared time provided." },
        { status: 400 }
      );
    }

    const expiresAt = new Date(
      preparedAt.getTime() + shelfLifeMinutes * 60 * 1000
    );
    if (expiresAt <= new Date()) {
      return NextResponse.json(
        {
          error:
            "Computed expiry time is already in the past. Please verify prepared time and shelf life.",
        },
        { status: 400 }
      );
    }

    const latitude =
      body.latitude !== undefined && Number.isFinite(Number(body.latitude))
        ? Number(body.latitude)
        : auth.user.latitude ?? 18.4636;
    const longitude =
      body.longitude !== undefined && Number.isFinite(Number(body.longitude))
        ? Number(body.longitude)
        : auth.user.longitude ?? 73.8682;

    const listing = await prisma.foodListing.create({
      data: {
        title,
        description,
        servings: Math.round(servings),
        estimatedKg: Number.isFinite(estimatedKg) ? estimatedKg : 10,
        dietaryTag,
        allergenNotes,
        messName,
        supplierType,
        pickupLocation,
        zone,
        latitude,
        longitude,
        distanceKm: Number((0.6 + Math.random() * 1.6).toFixed(1)),
        imageUrl,
        pickupQrToken: generateQrToken(),
        preparedAt,
        shelfLifeMinutes: Math.round(shelfLifeMinutes),
        expiresAt,
        status: "AVAILABLE",
        messId: auth.user.id,
      },
      include: {
        claimedByNgo: {
          select: {
            id: true,
            name: true,
            organizationName: true,
            location: true,
            latitude: true,
            longitude: true,
            phone: true,
          },
        },
        delivery: true,
      },
    });

    broadcastEvent("listing:created", { listingId: listing.id });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (err) {
    console.error("POST /api/food-listings error:", err);
    return NextResponse.json(
      { error: "Failed to create surplus food listing." },
      { status: 500 }
    );
  }
}
