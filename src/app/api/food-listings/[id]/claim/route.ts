import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { broadcastEvent } from "@/lib/events";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["NGO"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const pickupMode =
      body.pickupMode === "NGO_SELF_PICKUP"
        ? "NGO_SELF_PICKUP"
        : "DELIVERY_PARTNER";
    const claimNotes =
      typeof body.claimNotes === "string" ? body.claimNotes.trim() : null;
    const requestOpenPool = body.assignImmediately === false;

    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.foodListing.updateMany({
        where: {
          id,
          status: "AVAILABLE",
          expiresAt: { gt: now },
        },
        data: {
          status: "CLAIMED",
          claimedByNgoId: auth.user.id,
          claimedAt: now,
          claimNotes,
        },
      });

      if (updated.count === 0) {
        const existing = await tx.foodListing.findUnique({ where: { id } });
        if (!existing) {
          return { error: "Surplus batch not found.", status: 404 as const };
        }
        if (existing.expiresAt <= now || existing.status === "EXPIRED") {
          if (existing.status === "AVAILABLE") {
            await tx.foodListing.update({
              where: { id },
              data: { status: "EXPIRED" },
            });
          }
          return {
            error: "This food batch has expired and is no longer safe to claim.",
            status: 410 as const,
          };
        }
        return {
          error: "This surplus batch was already claimed by another NGO.",
          status: 409 as const,
        };
      }

      let assignedRiderId: string | null = null;
      if (pickupMode === "DELIVERY_PARTNER" && !requestOpenPool) {
        const riders = await tx.user.findMany({
          where: { role: "DELIVERY" },
          orderBy: { createdAt: "asc" },
          select: { id: true },
        });
        if (riders.length > 0) {
          assignedRiderId = riders[0].id;
        }
      }

      const listingRecord = await tx.foodListing.findUniqueOrThrow({
        where: { id },
      });

      const pickupOtp = String(Math.floor(1000 + Math.random() * 9000));
      const delivery = await tx.delivery.create({
        data: {
          foodListingId: id,
          riderId: assignedRiderId,
          pickupMode,
          status: "ASSIGNED",
          pickupOtp,
          pickupLatitude: listingRecord.latitude,
          pickupLongitude: listingRecord.longitude,
          dropoffLatitude: auth.user.latitude,
          dropoffLongitude: auth.user.longitude,
          dropoffLocation: auth.user.location,
          dropoffOrgName: auth.user.organizationName,
          routeDistanceKm: Number((listingRecord.distanceKm + 1.2).toFixed(1)),
          etaMinutes: Math.max(10, Math.round((listingRecord.distanceKm + 1.2) * 6)),
          assignedAt: now,
          notes: claimNotes,
        },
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
      });

      const fullListing = await tx.foodListing.findUniqueOrThrow({
        where: { id },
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
      });

      return { listing: fullListing, delivery };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    broadcastEvent("listing:claimed", {
      listingId: id,
      deliveryId: result.delivery.id,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/food-listings/[id]/claim error:", err);
    return NextResponse.json(
      { error: "Failed to claim surplus food batch." },
      { status: 500 }
    );
  }
}
