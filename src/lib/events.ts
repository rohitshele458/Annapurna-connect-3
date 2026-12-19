export type LiveEventType =
  | "listing:created"
  | "listing:claimed"
  | "delivery:updated"
  | "delivery:status"
  | "rider:location"
  | "listing:impact"
  | "ping";

export interface RiderLocationEventData {
  deliveryId: string;
  lat: number;
  lng: number;
  heading: number;
  speed: number;
  timestamp: string;
  etaMinutes?: number;
  distanceRemainingKm?: number;
}

export interface LiveEventPayload {
  type: LiveEventType;
  listingId?: string;
  deliveryId?: string;
  status?: string;
  riderLocation?: RiderLocationEventData;
  timestamp: string;
}

type Subscriber = (event: LiveEventPayload) => void;

const globalForEvents = globalThis as unknown as {
  annapurnaSubscribers?: Set<Subscriber>;
  annapurnaRooms?: Map<string, Set<Subscriber>>;
};

const subscribers: Set<Subscriber> =
  globalForEvents.annapurnaSubscribers ?? new Set<Subscriber>();

const rooms: Map<string, Set<Subscriber>> =
  globalForEvents.annapurnaRooms ?? new Map<string, Set<Subscriber>>();

if (!globalForEvents.annapurnaSubscribers) {
  globalForEvents.annapurnaSubscribers = subscribers;
}

if (!globalForEvents.annapurnaRooms) {
  globalForEvents.annapurnaRooms = rooms;
}

export function subscribeEvents(callback: Subscriber): () => void {
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
}

export function broadcastEvent(
  type: LiveEventType,
  data?: { listingId?: string; deliveryId?: string; status?: string }
): void {
  const payload: LiveEventPayload = {
    type,
    listingId: data?.listingId,
    deliveryId: data?.deliveryId,
    status: data?.status,
    timestamp: new Date().toISOString(),
  };

  for (const sub of subscribers) {
    try {
      sub(payload);
    } catch {
      subscribers.delete(sub);
    }
  }
}

export function subscribeRoom(room: string, callback: Subscriber): () => void {
  let set = rooms.get(room);
  if (!set) {
    set = new Set<Subscriber>();
    rooms.set(room, set);
  }
  set.add(callback);

  return () => {
    const current = rooms.get(room);
    if (!current) return;
    current.delete(callback);
    if (current.size === 0) {
      rooms.delete(room);
    }
  };
}

export function broadcastToRoom(
  room: string,
  type: LiveEventType,
  data?: Omit<LiveEventPayload, "type" | "timestamp">
): void {
  const set = rooms.get(room);
  if (!set || set.size === 0) return;

  const payload: LiveEventPayload = {
    type,
    ...data,
    timestamp: new Date().toISOString(),
  };

  for (const sub of set) {
    try {
      sub(payload);
    } catch {
      set.delete(sub);
    }
  }
}
