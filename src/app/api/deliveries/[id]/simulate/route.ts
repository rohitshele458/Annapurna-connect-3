import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { broadcastToRoom } from "@/lib/events";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await req.json();

    const delivery = await prisma.delivery.findUnique({
      where: { id },
      include: {
        foodListing: { select: { messId: true, claimedByNgoId: true } },
      },
    });

    if (!delivery) {
      return NextResponse.json(
        { error: "Delivery not found." },
        { status: 404 }
      );
    }

    const isLinked =
      user.id === delivery.foodListing.messId ||
      user.id === delivery.foodListing.claimedByNgoId ||
      user.id === delivery.riderId ||
      (user.role === "DELIVERY" && delivery.riderId === null);

    if (!isLinked) {
      return NextResponse.json(
        { error: "Forbidden: delivery is not linked to your account." },
        { status: 403 }
      );
    }

    if (delivery.status === "DELIVERED") {
      return NextResponse.json(
        { error: "Delivery is already marked Delivered." },
        { status: 409 }
      );
    }

    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const heading = Number.isFinite(Number(body.heading))
      ? Number(body.heading)
      : 0;
    const speed = Number.isFinite(Number(body.speed)) ? Number(body.speed) : 26;
    const etaMinutes = Number.isFinite(Number(body.etaMinutes))
      ? Math.max(1, Math.round(Number(body.etaMinutes)))
      : delivery.etaMinutes;
    const distanceRemainingKm = Number.isFinite(Number(body.distanceRemainingKm))
      ? Math.max(0.1, Number(Number(body.distanceRemainingKm).toFixed(1)))
      : delivery.routeDistanceKm;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { error: "Valid lat and lng coordinates required." },
        { status: 400 }
      );
    }

    const now = new Date();
    const [riderLocation] = await prisma.$transaction([
      prisma.riderLocation.upsert({
        where: { deliveryId: id },
        create: {
          deliveryId: id,
          riderId: delivery.riderId,
          lat,
          lng,
          heading,
          speed,
          timestamp: now,
        },
        update: {
          lat,
          lng,
          heading,
          speed,
          timestamp: now,
        },
      }),
      prisma.delivery.update({
        where: { id },
        data: {
          etaMinutes,
          routeDistanceKm: distanceRemainingKm,
        },
      }),
    ]);

    broadcastToRoom(`delivery:${id}`, "rider:location", {
      deliveryId: id,
      riderLocation: {
        deliveryId: id,
        lat: riderLocation.lat,
        lng: riderLocation.lng,
        heading: riderLocation.heading,
        speed: riderLocation.speed,
        timestamp: riderLocation.timestamp.toISOString(),
        etaMinutes,
        distanceRemainingKm,
      },
    });

    return NextResponse.json({
      riderLocation,
      etaMinutes,
      distanceRemainingKm,
    });
  } catch (err) {
    console.error("POST /api/deliveries/[id]/simulate error:", err);
    return NextResponse.json(
      { error: "Failed to simulate rider step." },
      { status: 500 }
    );
  }
}
