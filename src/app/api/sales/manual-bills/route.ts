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

    const manualBills = await (prisma as any).manualBill.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { id: true, name: true, username: true } },
      },
    });

    return NextResponse.json({ manualBills });
  } catch (error) {
    console.error("Error fetching manual bills:", error);
    return NextResponse.json({ error: "Failed to fetch manual bills" }, { status: 500 });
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
    const totalAmount = items.reduce(
      (s: number, it: any) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
      0
    );

    const created = await (prisma as any).manualBill.create({
      data: {
        invoiceNo: String(body.invoiceNo || "").trim(),
        poNo: body.poNo ? String(body.poNo).trim() : null,
        quotationNo: body.quotationNo ? String(body.quotationNo).trim() : null,
        dateText: String(body.dateText || "").trim(),
        copyLabel: body.copyLabel ? String(body.copyLabel).trim() : null,
        recipientAddress: String(body.recipientAddress || "").trim(),
        items: JSON.stringify(items),
        totalAmount,
        bankAccountName: String(body.bankAccountName || "LK TRONICS"),
        bankAccountNumber: String(body.bankAccountNumber || "1000525586"),
        bankName: String(body.bankName || "Commercial Bank"),
        bankBranch: String(body.bankBranch || "Homagama"),
        tele: body.tele ? String(body.tele).trim() : null,
        regNo: body.regNo ? String(body.regNo).trim() : null,
        createdBy: userId,
      },
      include: {
        author: { select: { id: true, name: true, username: true } },
      },
    });

    return NextResponse.json({ manualBill: created }, { status: 201 });
  } catch (error) {
    console.error("Error saving manual bill:", error);
    return NextResponse.json({ error: "Failed to save manual bill" }, { status: 500 });
  }
}
