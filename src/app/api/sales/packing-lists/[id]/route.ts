import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const plId = parseInt(id, 10);
    if (isNaN(plId)) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    await (prisma as any).packingList.delete({
      where: { id: plId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting packing list:", error);
    return NextResponse.json(
      { error: "Failed to delete packing list" },
      { status: 500 }
    );
  }
}
