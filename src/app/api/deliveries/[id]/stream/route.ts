import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { subscribeRoom } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required to subscribe to delivery tracking." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const delivery = await prisma.delivery.findUnique({
    where: { id },
    include: {
      foodListing: {
        select: { messId: true, claimedByNgoId: true },
      },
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
      {
        error:
          "Forbidden: you can only subscribe to deliveries linked to your account.",
      },
      { status: 403 }
    );
  }

  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;
  const room = `delivery:${id}`;

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      const send = (data: unknown) => {
        if (closed || controller.desiredSize === null || controller.desiredSize <= 0) {
          if (controller.desiredSize === null) cleanup?.();
          return;
        }
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          cleanup?.();
        }
      };

      const unsubscribe = subscribeRoom(room, (event) => {
        send(event);
      });

      const heartbeat = setInterval(() => {
        if (closed || controller.desiredSize === null || controller.desiredSize <= 0) {
          if (controller.desiredSize === null) cleanup?.();
          return;
        }
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          cleanup?.();
        }
      }, 15000);

      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        req.signal.removeEventListener("abort", onAbort);
        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      const onAbort = () => cleanup?.();
      req.signal.addEventListener("abort", onAbort, { once: true });

      send({
        type: "connected",
        deliveryId: id,
        status: delivery.status,
        riderLocation: delivery.riderLocation
          ? {
              deliveryId: id,
              lat: delivery.riderLocation.lat,
              lng: delivery.riderLocation.lng,
              heading: delivery.riderLocation.heading,
              speed: delivery.riderLocation.speed,
              timestamp: delivery.riderLocation.timestamp.toISOString(),
              etaMinutes: delivery.etaMinutes,
              distanceRemainingKm: delivery.routeDistanceKm,
            }
          : null,
        timestamp: new Date().toISOString(),
      });
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
