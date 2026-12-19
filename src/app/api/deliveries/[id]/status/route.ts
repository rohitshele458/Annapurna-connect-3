import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { broadcastEvent, broadcastToRoom } from "@/lib/events";

const ALLOWED_STATUSES = [
  "ASSIGNED",
  "ARRIVED_PICKUP",
  "PICKED_UP",
  "IN_TRANSIT",
  "ARRIVED_DROP",
  "DELIVERED",
] as const;

const STAGE_ORDER: Record<string, number> = {
  ASSIGNED: 1,
  ARRIVED_PICKUP: 2,
  PICKED_UP: 3,
  IN_TRANSIT: 4,
  ARRIVED_DROP: 5,
  DELIVERED: 6,
};

function extractQrToken(raw: string): string {
  const trimmed = raw.trim();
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

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["DELIVERY"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const targetStatus =
      typeof body.status === "string" ? body.status.trim().toUpperCase() : "";
    const notes =
      typeof body.notes === "string" && body.notes.trim()
        ? body.notes.trim()
        : undefined;
    const qrTokenInput =
      typeof body.qrToken === "string" && body.qrToken.trim()
        ? extractQrToken(body.qrToken)
        : undefined;
    const otpInput =
      typeof body.otp === "string" && body.otp.trim()
        ? body.otp.trim()
        : undefined;
    const verificationMethodInput =
      body.verificationMethod === "QR_SCAN" ||
      body.verificationMethod === "MANUAL_CODE" ||
      body.verificationMethod === "OTP"
        ? body.verificationMethod
        : undefined;

    if (!(ALLOWED_STATUSES as readonly string[]).includes(targetStatus)) {
      return NextResponse.json(
        {
          error:
            "Invalid delivery status. Expected ASSIGNED, ARRIVED_PICKUP, PICKED_UP, IN_TRANSIT, ARRIVED_DROP, or DELIVERED.",
        },
        { status: 400 }
      );
    }

    const existing = await prisma.delivery.findUnique({
      where: { id },
      include: { foodListing: true, riderLocation: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Delivery run not found." },
        { status: 404 }
      );
    }

    if (existing.riderId && existing.riderId !== auth.user.id) {
      return NextResponse.json(
        { error: "Forbidden: this delivery belongs to another rider." },
        { status: 403 }
      );
    }

    const now = new Date();

    // Accept an unassigned run into ASSIGNED
    if (targetStatus === "ASSIGNED") {
      if (existing.status !== "ASSIGNED") {
        return NextResponse.json(
          { error: "This delivery is already in transit or completed." },
          { status: 409 }
        );
      }
      const delivery = await prisma.delivery.update({
        where: { id },
        data: {
          riderId: auth.user.id,
          notes: notes ?? existing.notes,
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
          foodListing: true,
        },
      });
      broadcastEvent("delivery:updated", {
        deliveryId: id,
        listingId: existing.foodListingId,
        status: delivery.status,
      });
      broadcastToRoom(`delivery:${id}`, "delivery:status", {
        deliveryId: id,
        listingId: existing.foodListingId,
        status: delivery.status,
      });
      return NextResponse.json({ delivery });
    }

    const currentRank = STAGE_ORDER[existing.status] ?? 1;
    const targetRank = STAGE_ORDER[targetStatus] ?? 1;

    if (targetRank <= currentRank) {
      return NextResponse.json(
        {
          error: `Delivery is already at stage ${existing.status}.`,
        },
        { status: 409 }
      );
    }

    if (
      (targetStatus === "ARRIVED_DROP" || targetStatus === "DELIVERED") &&
      currentRank < STAGE_ORDER.PICKED_UP
    ) {
      return NextResponse.json(
        {
          error:
            "Delivery must be Picked Up at Supplier before marking Arrived at Drop or Delivered.",
        },
        { status: 409 }
      );
    }

    let qrVerifiedNow = existing.qrVerified;
    let verificationMethod = existing.verificationMethod;

    if (targetStatus === "PICKED_UP") {
      if (qrTokenInput) {
        if (qrTokenInput !== existing.foodListing.pickupQrToken.toUpperCase()) {
          return NextResponse.json(
            {
              error: `QR code mismatch. Expected supplier pickup code ${existing.foodListing.pickupQrToken}.`,
            },
            { status: 400 }
          );
        }
        qrVerifiedNow = true;
        verificationMethod = verificationMethodInput ?? "MANUAL_CODE";
      } else if (otpInput) {
        const expectedOtp =
          existing.pickupOtp ||
          existing.foodListing.pickupQrToken.slice(-4).toUpperCase();
        if (otpInput.toUpperCase() !== expectedOtp.toUpperCase()) {
          return NextResponse.json(
            { error: `Invalid pickup OTP. Expected ${expectedOtp}.` },
            { status: 400 }
          );
        }
        qrVerifiedNow = true;
        verificationMethod = "OTP";
      } else {
        verificationMethod = existing.verificationMethod ?? "STATUS_BUTTON";
      }
    }

    const finalDeliveryStatus =
      targetStatus === "PICKED_UP" ? "IN_TRANSIT" : targetStatus;

    const updated = await prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.update({
        where: { id },
        data: {
          status: finalDeliveryStatus,
          riderId: existing.riderId ?? auth.user.id,
          qrVerified: qrVerifiedNow,
          verificationMethod,
          arrivedPickupAt:
            targetStatus === "ARRIVED_PICKUP" ? now : existing.arrivedPickupAt,
          pickedUpAt:
            targetStatus === "PICKED_UP" || targetStatus === "IN_TRANSIT"
              ? existing.pickedUpAt ?? now
              : existing.pickedUpAt,
          arrivedDropAt:
            targetStatus === "ARRIVED_DROP" ? now : existing.arrivedDropAt,
          deliveredAt:
            targetStatus === "DELIVERED" ? now : existing.deliveredAt,
          etaMinutes:
            targetStatus === "ARRIVED_DROP" || targetStatus === "DELIVERED"
              ? 0
              : existing.etaMinutes,
          notes: notes ?? existing.notes,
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

      const listingStatus =
        finalDeliveryStatus === "DELIVERED"
          ? "DELIVERED"
          : finalDeliveryStatus === "PICKED_UP" ||
            finalDeliveryStatus === "IN_TRANSIT" ||
            finalDeliveryStatus === "ARRIVED_DROP"
          ? "IN_TRANSIT"
          : "CLAIMED";

      await tx.foodListing.update({
        where: { id: existing.foodListingId },
        data: {
          status: listingStatus,
          qrVerifiedAt:
            qrVerifiedNow && !existing.foodListing.qrVerifiedAt
              ? now
              : existing.foodListing.qrVerifiedAt,
        },
      });

      return delivery;
    });

    broadcastEvent("delivery:updated", {
      deliveryId: id,
      listingId: existing.foodListingId,
      status: updated.status,
    });

    broadcastToRoom(`delivery:${id}`, "delivery:status", {
      deliveryId: id,
      listingId: existing.foodListingId,
      status: updated.status,
    });

    return NextResponse.json({ delivery: updated });
  } catch (err) {
    console.error("POST /api/deliveries/[id]/status error:", err);
    return NextResponse.json(
      { error: "Failed to update delivery status." },
      { status: 500 }
    );
  }
}
