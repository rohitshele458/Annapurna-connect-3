import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { broadcastEvent, broadcastToRoom } from "@/lib/events";

function parseQrToken(rawPayload: string): string {
  const trimmed = rawPayload.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed.token === "string") {
        return parsed.token.trim().toUpperCase();
      }
    } catch {
      // Fall through to raw string
    }
  }
  return trimmed.toUpperCase();
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["DELIVERY"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const rawPayload =
      typeof body.qrPayload === "string"
        ? body.qrPayload
        : typeof body.qrToken === "string"
        ? body.qrToken
        : "";
    const verificationMethod =
      body.verificationMethod === "QR_SCAN" ? "QR_SCAN" : "MANUAL_CODE";

    if (!rawPayload.trim()) {
      return NextResponse.json(
        { error: "Please scan or enter a supplier pickup QR code." },
        { status: 400 }
      );
    }

    const token = parseQrToken(rawPayload);

    const listing = await prisma.foodListing.findUnique({
      where: { pickupQrToken: token },
      include: {
        claimedByNgo: {
          select: {
            id: true,
            name: true,
            organizationName: true,
            location: true,
            phone: true,
          },
        },
        delivery: true,
      },
    });

    if (!listing) {
      return NextResponse.json(
        { error: `No surplus batch matched pickup QR code "${token}".` },
        { status: 404 }
      );
    }

    if (listing.status === "AVAILABLE") {
      return NextResponse.json(
        {
          error: `"${listing.title}" from ${listing.messName} has not been claimed by an NGO yet.`,
        },
        { status: 409 }
      );
    }

    if (listing.status === "EXPIRED") {
      return NextResponse.json(
        { error: `"${listing.title}" has expired and cannot be dispatched.` },
        { status: 410 }
      );
    }

    if (listing.status === "DELIVERED") {
      return NextResponse.json(
        { error: `"${listing.title}" has already been delivered to the NGO.` },
        { status: 409 }
      );
    }

    if (!listing.delivery) {
      return NextResponse.json(
        { error: "No delivery assignment record found for this claimed batch." },
        { status: 409 }
      );
    }

    if (listing.delivery.status === "PICKED_UP") {
      return NextResponse.json({
        alreadyVerified: true,
        message: `QR already verified for "${listing.title}" (${listing.messName}). Batch is In Transit.`,
        delivery: listing.delivery,
        listing,
      });
    }

    const now = new Date();
    const deliveryId = listing.delivery.id;

    const result = await prisma.$transaction(async (tx) => {
      const updatedDelivery = await tx.delivery.update({
        where: { id: deliveryId },
        data: {
          status: "IN_TRANSIT",
          riderId: listing.delivery?.riderId ?? auth.user.id,
          qrVerified: true,
          verificationMethod,
          arrivedPickupAt: listing.delivery?.arrivedPickupAt ?? now,
          pickedUpAt: now,
          notes: `QR pickup verified at ${listing.messName} (${listing.supplierType}) via ${verificationMethod === "QR_SCAN" ? "camera scan" : "QR code"}.`,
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
          foodListing: {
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
            },
          },
        },
      });

      const updatedListing = await tx.foodListing.update({
        where: { id: listing.id },
        data: {
          status: "IN_TRANSIT",
          qrVerifiedAt: now,
        },
      });

      return { delivery: updatedDelivery, listing: updatedListing };
    });

    broadcastEvent("delivery:updated", {
      deliveryId,
      listingId: listing.id,
      status: "IN_TRANSIT",
    });

    broadcastToRoom(`delivery:${deliveryId}`, "delivery:status", {
      deliveryId,
      listingId: listing.id,
      status: "IN_TRANSIT",
    });

    return NextResponse.json({
      verified: true,
      message: `QR verified! "${listing.title}" from ${listing.messName} is now Picked Up & In Transit to ${listing.claimedByNgo?.organizationName || "NGO"}.`,
      ...result,
    });
  } catch (err) {
    console.error("POST /api/deliveries/verify-qr error:", err);
    return NextResponse.json(
      { error: "Failed to verify pickup QR code." },
      { status: 500 }
    );
  }
}
