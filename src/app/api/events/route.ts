import { NextRequest } from "next/server";
import { subscribeEvents } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;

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

      const unsubscribe = subscribeEvents((event) => {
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
      }, 20000);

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

      send({ type: "connected", timestamp: new Date().toISOString() });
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
