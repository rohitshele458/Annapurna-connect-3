import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { broadcastEvent } from "@/lib/events";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["NGO"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const mealsLogged = Number(body.impactMealsLogged);
    const impactNotes =
      typeof body.impactNotes === "string" ? body.impactNotes.trim() : null;

    if (!Number.isFinite(mealsLogged) || mealsLogged < 1 || mealsLogged > 5000) {
      return NextResponse.json(
        { error: "Please enter a valid number of meals distributed." },
        { status: 400 }
      );
    }

    const existing = await prisma.foodListing.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }
    if (existing.claimedByNgoId !== auth.user.id) {
      return NextResponse.json(
        { error: "Only the claiming NGO can log distribution impact for this batch." },
        { status: 403 }
      );
    }

    const listing = await prisma.foodListing.update({
      where: { id },
      data: {
        impactMealsLogged: Math.round(mealsLogged),
        impactNotes,
      },
    });

    broadcastEvent("listing:impact", { listingId: id });
    return NextResponse.json({ listing });
  } catch (err) {
    console.error("POST /api/food-listings/[id]/impact error:", err);
    return NextResponse.json(
      { error: "Failed to log meal distribution impact." },
      { status: 500 }
    );
  }
}
