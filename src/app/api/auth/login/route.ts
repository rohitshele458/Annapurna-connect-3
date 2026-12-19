import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import type { SessionUser, UserRole } from "@/lib/types";

const DASHBOARD_PATHS: Record<UserRole, string> = {
  MESS: "/dashboard/mess",
  NGO: "/dashboard/ngo",
  DELIVERY: "/dashboard/delivery",
};

const ROLE_LABELS: Record<UserRole, string> = {
  MESS: "Mess / Canteen",
  NGO: "Partner NGO",
  DELIVERY: "Delivery Partner",
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const expectedRoleRaw =
      typeof body.expectedRole === "string"
        ? body.expectedRole.trim().toUpperCase()
        : undefined;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    if (
      expectedRoleRaw &&
      !["MESS", "NGO", "DELIVERY"].includes(expectedRoleRaw)
    ) {
      return NextResponse.json(
        { error: "Invalid role specified. Expected mess, ngo, or delivery." },
        { status: 400 }
      );
    }

    const userRecord = await prisma.user.findUnique({
      where: { email },
    });

    if (!userRecord) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, userRecord.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const userRole = userRecord.role as UserRole;

    if (expectedRoleRaw && userRole !== expectedRoleRaw) {
      return NextResponse.json(
        {
          error: `This account is registered as ${ROLE_LABELS[userRole]}. Please sign in via the ${ROLE_LABELS[userRole]} login page.`,
          actualRole: userRole,
        },
        { status: 403 }
      );
    }

    const sessionUser: SessionUser = {
      id: userRecord.id,
      email: userRecord.email,
      name: userRecord.name,
      role: userRole,
      organizationName: userRecord.organizationName,
      supplierType: userRecord.supplierType,
      location: userRecord.location,
      zone: userRecord.zone,
      latitude: userRecord.latitude,
      longitude: userRecord.longitude,
      phone: userRecord.phone,
      vehicleInfo: userRecord.vehicleInfo,
    };

    const token = await signSessionToken(sessionUser);
    const response = NextResponse.json({
      user: sessionUser,
      redirectTo: DASHBOARD_PATHS[userRole],
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Failed to authenticate user." },
      { status: 500 }
    );
  }
}
