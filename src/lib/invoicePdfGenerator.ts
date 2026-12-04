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
  totalAmount: number | string;
  notes?: string | null;
  items: InvoicePdfItem[];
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
  const margin = 15;

  // Header Banner
  doc.setFillColor(30, 58, 76); // Dark teal/slate
  doc.rect(0, 0, pageWidth, 24, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.text("LK TRONICS", pageWidth / 2, 16, { align: "center" });

  // Sub-banner
  doc.setFillColor(53, 128, 138);
  doc.rect(0, 24, pageWidth, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text("LK TRONICS, HIGH-LEVEL ROAD, HOMAGAMA, SRI LANKA.", margin, 29.5);
  const regNo = invoice.registrationNo?.trim() || "P-V 00336036";
  doc.text(`TEL : 011 4 215 515 | REG NO - ${regNo}`, pageWidth - margin, 29.5, {
    align: "right",
  });

  // INVOICE Title
  doc.setTextColor(100, 116, 139);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("INVOICE", margin + 12, 47);

  // Meta Box (Top Right)
  const boxX = 112;
  const boxY = 53;
  const boxW = pageWidth - margin - boxX;
  const boxH = 26;
  doc.setFillColor(244, 247, 250);
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.rect(boxX, boxY, boxW, boxH, "FD");

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);

  const labelX = boxX + 3;
  const valX = boxX + 36;
  doc.text("Invoice No:", labelX, boxY + 6);
  doc.text(invoice.invoiceNo, valX, boxY + 6);

  doc.text("Invoice Date:", labelX, boxY + 12);
  doc.text(formatDateSlash(invoice.invoiceDate), valX, boxY + 12);

  doc.text("Quotation Ref No:", labelX, boxY + 18);
  doc.text(invoice.quotationRefNo ? `[${invoice.quotationRefNo}]` : "-", valX, boxY + 18);

  doc.text("Prepared by:", labelX, boxY + 24);
  doc.text(`[${invoice.preparedBy}]`, valX, boxY + 24);

  // INVOICE TO -
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("INVOICE TO -", margin + 5, 76);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const invoiceToLines = doc.splitTextToSize(invoice.invoiceTo || "", 85);
  doc.text(invoiceToLines, margin + 5, 83);

  const tableStartY = Math.max(95, 83 + invoiceToLines.length * 5 + 4);

  const bodyRows: any[] = invoice.items.map((item, idx) => [
    String(item.itemIndex ?? idx + 1),
    item.description,
    String(item.quantity),
    formatMoney(item.unitPrice),
    formatMoney(item.totalPrice),
  ]);

  // Empty spacer row + Total Amount row
  bodyRows.push(["", "", "", "", ""]);
  bodyRows.push([
    "",
    { content: "Total Amount", styles: { fontStyle: "bold", halign: "center" } },
    "",
    "",
    {
      content: formatMoney(invoice.totalAmount),
      styles: { fontStyle: "bold", halign: "center" },
    },
  ]);

  autoTable(doc, {
    startY: tableStartY,
    margin: { left: margin + 5, right: margin + 5 },
    head: [["No.", "Product/Service", "Quantity", "Unit Price", "Total Price"]],
    body: bodyRows,
    theme: "grid",
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [15, 23, 42],
      fontStyle: "normal",
      lineColor: [30, 41, 59],
      lineWidth: 0.3,
      halign: "center",
      fontSize: 9.5,
    },
    bodyStyles: {
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.3,
      fontSize: 9.5,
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
    notesY = 25;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Customer Notes", margin + 5, notesY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const notesText =
    invoice.notes?.trim() ||
    "Goods once sold are not returnable or exchangeable unless covered under warranty.\nAny claims for defective goods must be made within 7 days of delivery.\nAs per company policy, cash refunds will not be issued under any circumstances.";
  const noteLines = doc.splitTextToSize(notesText, pageWidth - (margin + 5) * 2);
  doc.text(noteLines, margin + 5, notesY + 7);

  // Authorized by & Thank you
  const sigY = Math.min(pageHeight - 40, notesY + 12 + noteLines.length * 4.5 + 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("...........................................", pageWidth - margin - 25, sigY, {
    align: "center",
  });
  doc.text("Authorized by", pageWidth - margin - 25, sigY + 5, {
    align: "center",
  });

  doc.setFont("helvetica", "bolditalic");
  doc.setFontSize(10);
  doc.text("Thank you for doing business with us!", margin + 32, sigY + 12);

  // Footer
  doc.setFillColor(53, 88, 102);
  doc.rect(0, pageHeight - 16, pageWidth, 16, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(
    "E MAIL : ADMIN@LK-TRONICS.COM | SALES@LK-TRONICS.COM   WEB : WWW.LK-TRONICS.COM",
    pageWidth / 2,
    pageHeight - 6.5,
    { align: "center" }
  );

  doc.save(`${invoice.invoiceNo}.pdf`);
}
