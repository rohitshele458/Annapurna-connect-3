import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [
      rescuedAgg,
      activeCount,
      transitCount,
      activeNgosCount,
      partnerOrgsCount,
      deliveredRows,
      supplierListings,
      ngoUsers,
    ] = await Promise.all([
      prisma.foodListing.aggregate({
        where: { status: { in: ["DELIVERED", "IN_TRANSIT", "CLAIMED"] } },
        _sum: { servings: true, estimatedKg: true },
      }),
      prisma.foodListing.count({ where: { status: "AVAILABLE" } }),
      prisma.foodListing.count({
        where: { status: { in: ["CLAIMED", "IN_TRANSIT"] } },
      }),
      prisma.user.count({ where: { role: "NGO" } }),
      prisma.user.count({ where: { role: { in: ["MESS", "NGO"] } } }),
      prisma.delivery.findMany({
        where: { status: "DELIVERED", deliveredAt: { not: null } },
        select: { assignedAt: true, deliveredAt: true },
      }),
      prisma.foodListing.findMany({
        where: {
          status: { in: ["AVAILABLE", "CLAIMED", "IN_TRANSIT"] },
          latitude: { not: null },
          longitude: { not: null },
        },
        orderBy: { expiresAt: "asc" },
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
          delivery: {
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
            },
          },
        },
      }),
      prisma.user.findMany({
        where: {
          role: "NGO",
          latitude: { not: null },
          longitude: { not: null },
        },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          organizationName: true,
          location: true,
          zone: true,
          latitude: true,
          longitude: true,
          phone: true,
        },
      }),
    ]);

    let avgRescueMinutes = 19;
    if (deliveredRows.length > 0) {
      const totalMins = deliveredRows.reduce((sum, row) => {
        if (!row.deliveredAt) return sum;
        return (
          sum +
          Math.max(
            5,
            Math.round(
              (row.deliveredAt.getTime() - row.assignedAt.getTime()) / 60000
            )
          )
        );
      }, 0);
      avgRescueMinutes = Math.round(totalMins / deliveredRows.length);
    }

    return NextResponse.json({
      stats: {
        totalMealsRescued: rescuedAgg._sum.servings ?? 0,
        totalKgSaved: Math.round((rescuedAgg._sum.estimatedKg ?? 0) * 10) / 10,
        activeListingsCount: activeCount,
        inTransitCount: transitCount,
        partnerOrgsCount,
        activeNgosCount,
        avgRescueMinutes,
      },
      listings: supplierListings,
      ngoHubs: ngoUsers.map((n) => ({
        ...n,
        latitude: n.latitude as number,
        longitude: n.longitude as number,
      })),
    });
  } catch (err) {
    console.error("GET /api/stats error:", err);
    return NextResponse.json(
      { error: "Failed to load impact stats." },
      { status: 500 }
    );
  }
}
