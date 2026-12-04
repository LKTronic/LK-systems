import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const packingLists = await (prisma as any).packingList.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        author: {
          select: { id: true, name: true, username: true },
        },
      },
    });

    return NextResponse.json({ packingLists });
  } catch (error) {
    console.error("Error fetching packing lists:", error);
    return NextResponse.json(
      { error: "Failed to fetch packing lists" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = parseInt((session.user as any).id, 10);
    const body = await request.json();
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items = rawItems
      .map((it: any) => ({
        productName: String(it.productName || "").trim(),
        quantity: String(it.quantity || "").trim() || "01",
      }))
      .filter((it: any) => it.productName.length > 0);

    if (items.length === 0) {
      return NextResponse.json(
        { error: "At least one product is required." },
        { status: 400 }
      );
    }

    const created = await (prisma as any).packingList.create({
      data: {
        items: JSON.stringify(items),
        createdBy: userId,
      },
      include: {
        author: {
          select: { id: true, name: true, username: true },
        },
      },
    });

    return NextResponse.json({ packingList: created }, { status: 201 });
  } catch (error) {
    console.error("Error creating packing list:", error);
    return NextResponse.json(
      { error: "Failed to save packing list" },
      { status: 500 }
    );
  }
}
