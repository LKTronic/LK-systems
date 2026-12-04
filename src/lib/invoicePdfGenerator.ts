import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export interface InvoicePdfItem {
  itemIndex?: number;
  description: string;
  quantity: number;
  unitPrice: number | string;
  totalPrice: number | string;
}

export interface InvoicePdfData {
  invoiceNo: string;
  registrationNo?: string | null;
  invoiceDate: string | Date;
  quotationRefNo?: string | null;
  invoiceTo: string;
  preparedBy: string;
  subtotal?: number | string;
  discountEnabled?: boolean;
  discountType?: string;
  discountValue?: number | string;
  advancePayment?: number | string;
  totalAmount: number | string;
  notes?: string | null;
  items: InvoicePdfItem[];
}

async function loadImageAsBase64(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function applyLetterhead(
  doc: jsPDF,
  registrationNo: string | null | undefined,
  bgBase64: string | null
) {
  if (bgBase64) {
    try {
      doc.addImage(bgBase64, "JPEG", 0, 0, 210, 297, undefined, "FAST");
    } catch (e) {
      console.warn("Could not draw letterhead_bg.jpg:", e);
    }
  }

  // Overlay TEL & Registration Number cleanly on the right side of the teal bar
  const regNo = registrationNo?.trim() || "P-V 00336036";
  doc.setFillColor(74, 144, 152);
  doc.rect(110, 24.3, 98, 5.2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text(`TEL : 011 4 215 515 | REG NO - ${regNo}`, 202, 28, { align: "right" });

  // Cover baked-in "QUOTATION" text on left and right of the circular logo, leaving center logo untouched
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 31, 91, 22, "F");
  doc.rect(119, 31, 91, 22, "F");
}

function formatMoney(val: number | string): string {
  const num = typeof val === "string" ? parseFloat(val) : val;
  if (isNaN(num)) return "Rs 0.00";
  return `Rs ${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateSlash(dateInput: string | Date): string {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return String(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}/${m}/${day}`;
}

export async function generateInvoicePdf(invoice: InvoicePdfData): Promise<void> {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;

  const bgBase64 = await loadImageAsBase64("/template_assets/letterhead_bg.jpg");
  applyLetterhead(doc, invoice.registrationNo, bgBase64);

  // INVOICE Title flanking the circular logo (matching original 20261127IN01.pdf)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(32);
  doc.setTextColor(228, 233, 236);
  doc.text("ICE", -1, 48);
  doc.text("INVO", 182, 48);

  doc.setTextColor(142, 160, 168);
  doc.text("INVOICE", 30, 48);
  doc.text("INVOICE", 122, 48);

  // Meta Box (Top Right, cleanly below circular logo & "Services" at 59mm)
  const boxX = 114;
  const boxY = 60;
  const boxW = pageWidth - margin - boxX + 4;
  const boxH = 26;
  doc.setFillColor(244, 247, 250);
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.rect(boxX, boxY, boxW, boxH, "FD");

  doc.setTextColor(15, 23, 42);
  doc.setFont("times", "normal");
  doc.setFontSize(10);

  const labelX = boxX + 3;
  const colonX = boxX + 33;
  const valX = boxX + 36;
  doc.text("Invoice No", labelX, boxY + 6);
  doc.text(":", colonX, boxY + 6);
  doc.text(invoice.invoiceNo, valX, boxY + 6);

  doc.text("Invoice Date", labelX, boxY + 12);
  doc.text(":", colonX, boxY + 12);
  doc.text(formatDateSlash(invoice.invoiceDate), valX, boxY + 12);

  doc.text("Quotation Ref No", labelX, boxY + 18);
  doc.text(":", colonX, boxY + 18);
  doc.text(invoice.quotationRefNo ? `[${invoice.quotationRefNo}]` : "-", valX, boxY + 18);

  doc.text("Prepared by", labelX, boxY + 24);
  doc.text(":", colonX, boxY + 24);
  doc.text(`[${invoice.preparedBy}]`, valX, boxY + 24);

  // INVOICE TO -
  doc.setFont("times", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("INVOICE TO -", margin + 4, 78);

  doc.setFont("times", "normal");
  doc.setFontSize(10.5);
  const invoiceToLines = doc.splitTextToSize(invoice.invoiceTo || "", 82);
  doc.text(invoiceToLines, margin + 4, 85);

  const tableStartY = Math.max(96, 85 + invoiceToLines.length * 5 + 4);

  const bodyRows: any[] = invoice.items.map((item, idx) => [
    String(item.itemIndex ?? idx + 1),
    item.description,
    String(item.quantity),
    formatMoney(item.unitPrice),
    formatMoney(item.totalPrice),
  ]);

  // Empty spacer row + Total Amount row
  bodyRows.push(["", "", "", "", ""]);

  const subtotalNum =
    invoice.subtotal !== undefined
      ? Number(invoice.subtotal)
      : invoice.items.reduce((s, it) => s + (Number(it.totalPrice) || 0), 0);
  const discountEnabled = Boolean(invoice.discountEnabled);
  const discountType = invoice.discountType === "PERCENT" ? "PERCENT" : "AMOUNT";
  const discountValue = discountEnabled ? Number(invoice.discountValue || 0) : 0;
  const discountAmount =
    discountEnabled && discountValue > 0
      ? discountType === "PERCENT"
        ? (subtotalNum * discountValue) / 100
        : discountValue
      : 0;
  const advanceNum = Math.max(0, Number(invoice.advancePayment || 0));
  const remainingNum = Math.max(0, subtotalNum - discountAmount - advanceNum);

  bodyRows.push([
    "",
    { content: "Total Amount", styles: { fontStyle: "bold", halign: "center" } },
    "",
    "",
    {
      content: formatMoney(subtotalNum),
      styles: { fontStyle: "bold", halign: "center" },
    },
  ]);

  if (discountAmount > 0) {
    const discLabel =
      discountType === "PERCENT" ? `Discount (${discountValue}%)` : "Discount";
    bodyRows.push([
      "",
      { content: discLabel, styles: { fontStyle: "bold", halign: "center" } },
      "",
      "",
      {
        content: `- ${formatMoney(discountAmount)}`,
        styles: { fontStyle: "bold", halign: "center" },
      },
    ]);
  }

  if (advanceNum > 0) {
    bodyRows.push([
      "",
      { content: "Advance Payment", styles: { fontStyle: "bold", halign: "center" } },
      "",
      "",
      {
        content: `- ${formatMoney(advanceNum)}`,
        styles: { fontStyle: "bold", halign: "center" },
      },
    ]);
  }

  if (discountAmount > 0 || advanceNum > 0) {
    bodyRows.push([
      "",
      { content: "Remaining Amount", styles: { fontStyle: "bold", halign: "center" } },
      "",
      "",
      {
        content: formatMoney(remainingNum),
        styles: { fontStyle: "bold", halign: "center" },
      },
    ]);
  }

  autoTable(doc, {
    startY: tableStartY,
    margin: { left: margin + 4, right: margin },
    head: [["No.", "Product/Service", "Quantity", "Unit Price", "Total Price"]],
    body: bodyRows,
    theme: "grid",
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [15, 23, 42],
      font: "times",
      fontStyle: "normal",
      lineColor: [30, 41, 59],
      lineWidth: 0.3,
      halign: "center",
      fontSize: 10,
    },
    bodyStyles: {
      textColor: [15, 23, 42],
      font: "times",
      lineColor: [30, 41, 59],
      lineWidth: 0.3,
      fontSize: 10,
      valign: "middle",
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 14, fontStyle: "bold" },
      1: { halign: "left", fontStyle: "bold" },
      2: { halign: "center", cellWidth: 22, fontStyle: "bold" },
      3: { halign: "center", cellWidth: 32, fontStyle: "bold" },
      4: { halign: "center", cellWidth: 34, fontStyle: "bold" },
    },
  });

  const finalY = (doc as any).lastAutoTable?.finalY || tableStartY + 40;

  // Customer Notes
  let notesY = finalY + 12;
  if (notesY > pageHeight - 65) {
    doc.addPage();
    applyLetterhead(doc, invoice.registrationNo, bgBase64);
    notesY = 40;
  }

  doc.setFont("times", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Customer Notes", margin + 4, notesY);

  doc.setFont("times", "normal");
  doc.setFontSize(9.5);
  const notesText =
    invoice.notes?.trim() ||
    "Goods once sold are not returnable or exchangeable unless covered under warranty.\nAny claims for defective goods must be made within 7 days of delivery.\nAs per company policy, cash refunds will not be issued under any circumstances.";
  const noteLines = doc.splitTextToSize(notesText, pageWidth - (margin + 4) * 2);
  doc.text(noteLines, margin + 4, notesY + 7);

  // Authorized by & Thank you anchored at bottom of page above footer
  const sigY = pageHeight - 46;
  if (notesY + 12 + noteLines.length * 4.5 > sigY - 8) {
    doc.addPage();
    applyLetterhead(doc, invoice.registrationNo, bgBase64);
  }
  doc.setFont("times", "normal");
  doc.setFontSize(9.5);
  doc.text("...........................................", pageWidth - margin - 22, sigY, {
    align: "center",
  });
  doc.text("Authorized by", pageWidth - margin - 22, sigY + 5, {
    align: "center",
  });

  doc.setFont("times", "bolditalic");
  doc.setFontSize(10.5);
  doc.text("Thank you for doing business with us!", margin + 32, sigY + 12);

  doc.save(`${invoice.invoiceNo}.pdf`);
}
