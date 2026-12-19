import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireRole } from "@/lib/auth";
import { broadcastToRoom } from "@/lib/events";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const delivery = await prisma.delivery.findUnique({
    where: { id },
    include: {
      foodListing: { select: { messId: true, claimedByNgoId: true } },
      riderLocation: true,
    },
  });

  if (!delivery) {
    return NextResponse.json({ error: "Delivery not found." }, { status: 404 });
  }

  const isAuthorized =
    user.id === delivery.foodListing.messId ||
    user.id === delivery.foodListing.claimedByNgoId ||
    user.id === delivery.riderId ||
    (user.role === "DELIVERY" && delivery.riderId === null);

  if (!isAuthorized) {
    return NextResponse.json(
      { error: "Forbidden: delivery is not linked to your account." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    riderLocation: delivery.riderLocation,
    status: delivery.status,
    etaMinutes: delivery.etaMinutes,
    routeDistanceKm: delivery.routeDistanceKm,
  });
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

    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const heading = Number.isFinite(Number(body.heading))
      ? Number(body.heading)
      : 0;
    const speed = Number.isFinite(Number(body.speed)) ? Number(body.speed) : 0;
    const timestamp = body.timestamp ? new Date(body.timestamp) : new Date();
    const etaMinutes = Number.isFinite(Number(body.etaMinutes))
      ? Math.max(1, Math.round(Number(body.etaMinutes)))
      : undefined;
    const distanceRemainingKm = Number.isFinite(Number(body.distanceRemainingKm))
      ? Math.max(0.1, Number(Number(body.distanceRemainingKm).toFixed(1)))
      : undefined;

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return NextResponse.json(
        { error: "Valid lat and lng coordinates are required." },
        { status: 400 }
      );
    }

    const delivery = await prisma.delivery.findUnique({
      where: { id },
    });

    if (!delivery) {
      return NextResponse.json(
        { error: "Delivery not found." },
        { status: 404 }
      );
    }

    if (delivery.riderId && delivery.riderId !== auth.user.id) {
      return NextResponse.json(
        { error: "Forbidden: this run is assigned to another delivery partner." },
        { status: 403 }
      );
    }

    if (delivery.status === "DELIVERED") {
      return NextResponse.json(
        { error: "Run is already delivered; location broadcasting stopped." },
        { status: 409 }
      );
    }

    const [riderLocation] = await prisma.$transaction([
      prisma.riderLocation.upsert({
        where: { deliveryId: id },
        create: {
          deliveryId: id,
          riderId: auth.user.id,
          lat,
          lng,
          heading,
          speed,
          timestamp: Number.isNaN(timestamp.getTime()) ? new Date() : timestamp,
        },
        update: {
          riderId: auth.user.id,
          lat,
          lng,
          heading,
          speed,
          timestamp: Number.isNaN(timestamp.getTime()) ? new Date() : timestamp,
        },
      }),
      ...(etaMinutes !== undefined || distanceRemainingKm !== undefined
        ? [
            prisma.delivery.update({
              where: { id },
              data: {
                ...(etaMinutes !== undefined ? { etaMinutes } : {}),
                ...(distanceRemainingKm !== undefined
                  ? { routeDistanceKm: distanceRemainingKm }
                  : {}),
              },
            }),
          ]
        : []),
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
        etaMinutes: etaMinutes ?? delivery.etaMinutes,
        distanceRemainingKm: distanceRemainingKm ?? delivery.routeDistanceKm,
      },
    });

    return NextResponse.json({
      riderLocation,
      etaMinutes: etaMinutes ?? delivery.etaMinutes,
      distanceRemainingKm: distanceRemainingKm ?? delivery.routeDistanceKm,
    });
  } catch (err) {
    console.error("POST /api/deliveries/[id]/location error:", err);
    return NextResponse.json(
      { error: "Failed to record rider location." },
      { status: 500 }
    );
  }
}
