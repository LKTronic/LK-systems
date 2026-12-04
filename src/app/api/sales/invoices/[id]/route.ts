import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const invoiceId = parseInt(id, 10);
    if (isNaN(invoiceId)) {
      return NextResponse.json({ error: "Invalid invoice ID" }, { status: 400 });
    }

    const invoice = await (prisma as any).invoice.findUnique({
      where: { id: invoiceId },
      include: {
        items: { orderBy: { itemIndex: "asc" } },
        author: { select: { id: true, name: true, username: true } },
      },
    });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    return NextResponse.json({ invoice });
  } catch (error) {
    console.error("Error fetching invoice:", error);
    return NextResponse.json(
      { error: "Failed to fetch invoice" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const invoiceId = parseInt(id, 10);
    if (isNaN(invoiceId)) {
      return NextResponse.json({ error: "Invalid invoice ID" }, { status: 400 });
    }

    const body = await request.json();
    const rawItems = Array.isArray(body.items) ? body.items : [];

    const itemsData = rawItems.map((item: any, idx: number) => {
      const quantity = Math.max(1, parseInt(String(item.quantity || 1), 10) || 1);
      const unitPrice = parseFloat(String(item.unitPrice || 0)) || 0;
      const totalPrice = quantity * unitPrice;
      return {
        itemIndex: idx + 1,
        productId: item.productId ? Number(item.productId) : null,
        description: String(item.description || "").trim(),
        quantity,
        unitPrice,
        totalPrice,
      };
    });

    const subtotal = itemsData.reduce((sum: number, it: any) => sum + it.totalPrice, 0);
    const discountEnabled = Boolean(body.discountEnabled);
    const discountType = body.discountType === "PERCENT" ? "PERCENT" : "AMOUNT";
    const discountValue = discountEnabled ? Math.max(0, parseFloat(String(body.discountValue || 0)) || 0) : 0;
    const discountAmount = discountEnabled
      ? discountType === "PERCENT"
        ? (subtotal * discountValue) / 100
        : discountValue
      : 0;
    const advancePayment = Math.max(0, parseFloat(String(body.advancePayment || 0)) || 0);
    const totalAmount = Math.max(0, subtotal - discountAmount - advancePayment);

    const updated = await (prisma as any).invoice.update({
      where: { id: invoiceId },
      data: {
        ...(body.invoiceNo ? { invoiceNo: String(body.invoiceNo).trim() } : {}),
        ...(body.registrationNo !== undefined
          ? { registrationNo: String(body.registrationNo || "").trim() || "P-V 00336036" }
          : {}),
        ...(body.invoiceDate ? { invoiceDate: new Date(body.invoiceDate) } : {}),
        ...(body.quotationRefNo !== undefined
          ? { quotationRefNo: String(body.quotationRefNo || "").trim() || null }
          : {}),
        ...(body.invoiceTo ? { invoiceTo: String(body.invoiceTo).trim() } : {}),
        ...(body.preparedBy ? { preparedBy: String(body.preparedBy).trim() } : {}),
        ...(body.notes !== undefined ? { notes: String(body.notes || "").trim() || null } : {}),
        ...(body.status ? { status: String(body.status) } : {}),
        discountEnabled,
        discountType,
        discountValue,
        advancePayment,
        ...(rawItems.length > 0
          ? {
              subtotal,
              totalAmount,
              items: {
                deleteMany: {},
                create: itemsData,
              },
            }
          : {}),
      },
      include: {
        items: { orderBy: { itemIndex: "asc" } },
      },
    });

    return NextResponse.json({ invoice: updated });
  } catch (error) {
    console.error("Error updating invoice:", error);
    return NextResponse.json(
      { error: "Failed to update invoice" },
      { status: 500 }
    );
  }
}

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
    const invoiceId = parseInt(id, 10);
    if (isNaN(invoiceId)) {
      return NextResponse.json({ error: "Invalid invoice ID" }, { status: 400 });
    }

    await (prisma as any).invoice.delete({
      where: { id: invoiceId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting invoice:", error);
    return NextResponse.json(
      { error: "Failed to delete invoice" },
      { status: 500 }
    );
  }
}
