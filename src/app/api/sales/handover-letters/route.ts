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

    const handoverLetters = await (prisma as any).salesHandoverLetter.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { id: true, name: true, username: true } },
      },
    });

    return NextResponse.json({ handoverLetters });
  } catch (error) {
    console.error("Error fetching handover letters:", error);
    return NextResponse.json({ error: "Failed to fetch handover letters" }, { status: 500 });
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
    const items = Array.isArray(body.items) ? body.items : [];

    const created = await (prisma as any).salesHandoverLetter.create({
      data: {
        dateText: String(body.dateText || "").trim(),
        recipientAddress: String(body.recipientAddress || "").trim(),
        items: JSON.stringify(items),
        acknowledgementText: String(body.acknowledgementText || "").trim(),
        tele: body.tele ? String(body.tele).trim() : null,
        regNo: body.regNo ? String(body.regNo).trim() : null,
        createdBy: userId,
      },
      include: {
        author: { select: { id: true, name: true, username: true } },
      },
    });

    return NextResponse.json({ handoverLetter: created }, { status: 201 });
  } catch (error) {
    console.error("Error saving handover letter:", error);
    return NextResponse.json({ error: "Failed to save handover letter" }, { status: 500 });
  }
}
