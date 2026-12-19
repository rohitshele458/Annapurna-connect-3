import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const mine = searchParams.get("mine") === "true";

    const where: Record<string, unknown> = {};
    if (status && status !== "ALL") {
      where.status = status.toUpperCase();
    }

    if (mine) {
      const user = await getSessionUser();
      if (!user) {
        return NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        );
      }
      if (user.role === "DELIVERY") {
        where.OR = [{ riderId: user.id }, { riderId: null }];
      } else if (user.role === "NGO") {
        where.foodListing = { claimedByNgoId: user.id };
      } else if (user.role === "MESS") {
        where.foodListing = { messId: user.id };
      }
    }

    const deliveries = await prisma.delivery.findMany({
      where,
      orderBy: { assignedAt: "desc" },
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
            mess: {
              select: {
                id: true,
                name: true,
                phone: true,
                organizationName: true,
              },
            },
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

    return NextResponse.json({ deliveries });
  } catch (err) {
    console.error("GET /api/deliveries error:", err);
    return NextResponse.json(
      { error: "Failed to load deliveries." },
      { status: 500 }
    );
  }
}
