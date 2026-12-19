import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import type { UserRole, SessionUser } from "./types";

export const SESSION_COOKIE_NAME = "annapurna_session";

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "annapurna-connect-dev-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    organizationName: user.organizationName,
    zone: user.zone,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || typeof payload.role !== "string") return null;

    const dbUser = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        organizationName: true,
        supplierType: true,
        location: true,
        zone: true,
        latitude: true,
        longitude: true,
        phone: true,
        vehicleInfo: true,
      },
    });

    if (!dbUser) return null;
    return {
      ...dbUser,
      role: dbUser.role as UserRole,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<{ user: SessionUser } | { error: string; status: number }> {
  const user = await getSessionUser();
  if (!user) {
    return { error: "Authentication required. Please sign in.", status: 401 };
  }
  if (!allowedRoles.includes(user.role)) {
    return {
      error: `Access denied. Required role: ${allowedRoles.join(" or ")}.`,
      status: 403,
    };
  }
  return { user };
}
