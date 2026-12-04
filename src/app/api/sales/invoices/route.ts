import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_INVOICE_NOTES = [
  "Goods once sold are not returnable or exchangeable unless covered under warranty.",
  "Any claims for defective goods must be made within 7 days of delivery.",
  "As per company policy, cash refunds will not be issued under any circumstances.",
].join("\n");

async function generateInvoiceNo(invoiceDateStr: string): Promise<string> {
  const datePart = invoiceDateStr.replace(/-/g, "").slice(0, 8);
  const prefix = `${datePart}IN`;

  const existing = await (prisma as any).invoice.findMany({
    where: {
      invoiceNo: {
        startsWith: prefix,
      },
    },
    select: { invoiceNo: true },
    orderBy: { invoiceNo: "desc" },
  });

  let nextSeq = 1;
  if (existing && existing.length > 0) {
    for (const row of existing) {
      const suffix = String(row.invoiceNo).slice(prefix.length);
      const parsed = parseInt(suffix, 10);
      if (!isNaN(parsed) && parsed >= nextSeq) {
        nextSeq = parsed + 1;
      }
    }
  }

  return `${prefix}${String(nextSeq).padStart(2, "0")}`;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const nextNoForDate = searchParams.get("nextNoForDate");

    if (nextNoForDate) {
      const nextInvoiceNo = await generateInvoiceNo(nextNoForDate);
      return NextResponse.json({ nextInvoiceNo });
    }

    const where: any = {};
    if (status && status !== "ALL") {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { invoiceNo: { contains: search } },
        { invoiceTo: { contains: search } },
        { quotationRefNo: { contains: search } },
        { preparedBy: { contains: search } },
      ];
    }

    const invoices = await (prisma as any).invoice.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          orderBy: { itemIndex: "asc" },
        },
        author: {
          select: { id: true, name: true, username: true },
        },
      },
    });

    return NextResponse.json({ invoices });
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return NextResponse.json(
      { error: "Failed to fetch invoices" },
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

    const invoiceDateStr =
      typeof body.invoiceDate === "string" && body.invoiceDate
        ? body.invoiceDate
        : new Date().toISOString().slice(0, 10);

    const invoiceNo =
      typeof body.invoiceNo === "string" && body.invoiceNo.trim()
        ? body.invoiceNo.trim()
        : await generateInvoiceNo(invoiceDateStr);

    const invoiceTo = typeof body.invoiceTo === "string" ? body.invoiceTo.trim() : "";
    if (!invoiceTo) {
      return NextResponse.json(
        { error: "Invoice To (Customer Name) is required." },
        { status: 400 }
      );
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: "At least one invoice item is required." },
        { status: 400 }
      );
    }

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

    const created = await (prisma as any).invoice.create({
      data: {
        invoiceNo,
        registrationNo:
          typeof body.registrationNo === "string" && body.registrationNo.trim()
            ? body.registrationNo.trim()
            : "P-V 00336036",
        invoiceDate: new Date(invoiceDateStr),
        quotationId: body.quotationId ? Number(body.quotationId) : null,
        quotationRefNo:
          typeof body.quotationRefNo === "string" && body.quotationRefNo.trim()
            ? body.quotationRefNo.trim()
            : null,
        invoiceTo,
        preparedBy:
          typeof body.preparedBy === "string" && body.preparedBy.trim()
            ? body.preparedBy.trim()
            : (session.user as any).name || "Sales",
        subtotal,
        discountEnabled,
        discountType,
        discountValue,
        advancePayment,
        totalAmount,
        notes:
          typeof body.notes === "string" && body.notes.trim()
            ? body.notes.trim()
            : DEFAULT_INVOICE_NOTES,
        status: typeof body.status === "string" && body.status ? body.status : "ISSUED",
        createdBy: userId,
        items: {
          create: itemsData,
        },
      },
      include: {
        items: {
          orderBy: { itemIndex: "asc" },
        },
      },
    });

    return NextResponse.json({ invoice: created }, { status: 201 });
  } catch (error: any) {
    console.error("Error creating invoice:", error);
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "An invoice with this Invoice No already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create invoice" },
      { status: 500 }
    );
  }
}
