import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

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

async function drawCleanLetterhead(
  doc: jsPDF,
  tele: string,
  regNo: string
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const logoBase64 = await loadImageAsBase64("/logo.png");
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, "PNG", 12, 8, 22, 22);
    } catch {
      // ignore if logo fails
    }
  }

  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("LK TRONICS", 92, 14);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("Tele", 42, 19);
  doc.text(`: ${tele}`, 58, 19);

  doc.text("E mail", 42, 25);
  doc.text(": admin@lk-tronics.com | sales@lk-tronics.com", 58, 25);

  doc.text("Web", 42, 30.5);
  doc.text(": www.lk-tronics.com", 58, 30.5);

  doc.setFont("times", "normal");
  doc.setFontSize(9.5);
  doc.text(regNo, 156, 12);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("# 408/20,", 156, 17.5);
  doc.text("Pitipana South,", 156, 21.5);
  doc.text("Delgahakanda,", 156, 25.5);
  doc.text("Homagama,", 156, 29.5);
  doc.text("Sri Lanka.", 156, 33.5);

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(10, 37, pageWidth - 10, 37);
}

function drawPageFooter(doc: jsPDF) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFont("times", "normal");
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text("1", pageWidth / 2, pageHeight - 10, { align: "center" });
}

// 1. Packing List PDF (tokyo sement.pdf)
export interface PackingListData {
  tele?: string;
  regNo?: string;
  items: { productName: string; quantity: string }[];
}

export async function generatePackingListPdf(data: PackingListData) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  await drawCleanLetterhead(
    doc,
    data.tele || "+94 11 4 215 515",
    data.regNo || "Reg No WF19731"
  );

  doc.setFont("times", "normal");
  doc.setFontSize(22);
  doc.text("Packing List", pageWidth / 2, 56, { align: "center" });

  const rows: any[] = data.items.map((it) => [it.productName, it.quantity]);
  while (rows.length < 4) {
    rows.push(["", ""]);
  }

  autoTable(doc, {
    startY: 66,
    margin: { left: 20, right: 12 },
    head: [["Product Name", "Quantity"]],
    body: rows,
    theme: "grid",
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      font: "times",
      fontStyle: "bold",
      halign: "center",
      lineColor: [0, 0, 0],
      lineWidth: 0.3,
      fontSize: 10.5,
    },
    bodyStyles: {
      textColor: [0, 0, 0],
      font: "times",
      fontStyle: "bold",
      lineColor: [0, 0, 0],
      lineWidth: 0.3,
      fontSize: 10,
      minCellHeight: 9,
    },
    columnStyles: {
      0: { halign: "left" },
      1: { halign: "center", cellWidth: 42 },
    },
  });

  const sigY = pageHeight - 44;
  doc.setFont("times", "normal");
  doc.setFontSize(10.5);
  doc.text("........................................", 48, sigY, { align: "center" });
  doc.text("Approved", 48, sigY + 5, { align: "center" });

  doc.text("....................................", pageWidth - 36, sigY, { align: "center" });
  doc.text("Rubber Stamp", pageWidth - 36, sigY + 5, { align: "center" });

  drawPageFooter(doc);
  doc.save(`Packing_List_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// 2. Handover Letter PDF (Handover doc.pdf)
export interface SalesHandoverData {
  tele?: string;
  regNo?: string;
  dateText: string;
  recipientAddress: string;
  items: { description: string; quantity: string }[];
  acknowledgementText: string;
}

export async function generateSalesHandoverPdf(data: SalesHandoverData) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 24;

  await drawCleanLetterhead(
    doc,
    data.tele || "+94 76 357 31 31",
    data.regNo || "Reg No - WF19731"
  );

  doc.setFont("times", "normal");
  doc.setFontSize(11);
  doc.text(data.dateText, margin, 48);

  const addrLines = doc.splitTextToSize(data.recipientAddress || "", 130);
  doc.text(addrLines, margin, 58);

  const tableY = Math.max(76, 58 + addrLines.length * 5 + 8);
  const rows: any[] = data.items.map((it) => [it.description, it.quantity]);
  if (rows.length < 2) rows.push(["", ""]);

  autoTable(doc, {
    startY: tableY,
    margin: { left: margin, right: 16 },
    head: [["DESCRIPTION", "Qty"]],
    body: rows,
    theme: "grid",
    headStyles: {
      fillColor: [166, 166, 166],
      textColor: [255, 255, 255],
      font: "times",
      fontStyle: "normal",
      halign: "center",
      lineColor: [210, 210, 210],
      lineWidth: 0.3,
      fontSize: 10,
    },
    bodyStyles: {
      textColor: [0, 0, 0],
      font: "times",
      fontStyle: "bold",
      lineColor: [210, 210, 210],
      lineWidth: 0.3,
      fontSize: 10.5,
      minCellHeight: 9,
    },
    columnStyles: {
      0: { halign: "left" },
      1: { halign: "center", cellWidth: 40 },
    },
  });

  const finalY = (doc as any).lastAutoTable?.finalY || tableY + 30;
  doc.setFont("times", "normal");
  doc.setFontSize(10.5);
  const ackLines = doc.splitTextToSize(data.acknowledgementText, pageWidth - margin - 18);
  doc.text(ackLines, margin, finalY + 18);

  const sigY = pageHeight - 58;
  doc.text(".................................................", 52, sigY, { align: "center" });
  doc.text("Signature and Designation", 52, sigY + 5, { align: "center" });

  doc.text("..............................................", pageWidth - 45, sigY, { align: "center" });
  doc.text("Date and NIC number", pageWidth - 45, sigY + 5, { align: "center" });

  drawPageFooter(doc);
  doc.save(`Handover_Letter_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// 3. Manual Bill PDF (20261023INJ01 company cpy.pdf)
export interface ManualBillData {
  tele?: string;
  regNo?: string;
  copyLabel?: string;
  dateText: string;
  recipientAddress: string;
  invoiceNo: string;
  poNo?: string;
  quotationNo?: string;
  items: { description: string; quantity: number; unitPrice: number }[];
  bankAccountName: string;
  bankAccountNumber: string;
  bankName: string;
  bankBranch: string;
}

function fmtLkr(val: number): string {
  return `Rs ${val.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function generateManualBillPdf(data: ManualBillData) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 24;

  await drawCleanLetterhead(
    doc,
    data.tele || "+94 77 806 31 31",
    data.regNo || "Reg No - WF 19731"
  );

  doc.setFont("times", "normal");
  doc.setFontSize(10.5);
  if (data.copyLabel?.trim()) {
    doc.text(`[${data.copyLabel.trim()}]`, pageWidth - 18, 48, { align: "right" });
  }

  doc.text(data.dateText, margin, 53);
  const addrLines = doc.splitTextToSize(data.recipientAddress || "", 90);
  doc.text(addrLines, margin, 62);

  // Right-side Invoice/PO/Quotation meta
  const metaX = 128;
  doc.text(`Invoice No. ${data.invoiceNo}`, metaX, 62);
  if (data.poNo?.trim()) doc.text(`PO No. - ${data.poNo.trim()}`, metaX, 67);
  if (data.quotationNo?.trim()) doc.text(`Quotation No. - ${data.quotationNo.trim()}`, metaX, 72);

  const titleY = Math.max(88, 62 + addrLines.length * 5 + 10);
  doc.setFont("times", "bold");
  doc.setFontSize(13);
  doc.text("INVOICE", pageWidth / 2, titleY, { align: "center" });
  const tw = doc.getTextWidth("INVOICE");
  doc.setLineWidth(0.4);
  doc.line(pageWidth / 2 - tw / 2, titleY + 1, pageWidth / 2 + tw / 2, titleY + 1);

  const totalAmount = data.items.reduce(
    (s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
    0
  );

  const bodyRows: any[] = data.items.map((it) => [
    it.description,
    String(it.quantity),
    fmtLkr(Number(it.unitPrice) || 0),
    fmtLkr((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0)),
  ]);
  bodyRows.push(["", "", "", ""]);
  bodyRows.push([
    { content: "Total payment", styles: { fontStyle: "bold", halign: "left" } },
    "",
    "",
    { content: fmtLkr(totalAmount), styles: { fontStyle: "bold", halign: "center" } },
  ]);

  autoTable(doc, {
    startY: titleY + 6,
    margin: { left: margin, right: 18 },
    head: [["DESCRIPTION", "Qty", "UNIT\nPRICE(LKR)", "AMOUNT (LKR)"]],
    body: bodyRows,
    theme: "grid",
    headStyles: {
      fillColor: [166, 166, 166],
      textColor: [255, 255, 255],
      font: "times",
      fontStyle: "normal",
      halign: "center",
      valign: "middle",
      lineColor: [210, 210, 210],
      lineWidth: 0.3,
      fontSize: 9.5,
    },
    bodyStyles: {
      textColor: [0, 0, 0],
      font: "times",
      fontStyle: "bold",
      lineColor: [210, 210, 210],
      lineWidth: 0.3,
      fontSize: 9.5,
      valign: "middle",
    },
    columnStyles: {
      0: { halign: "left" },
      1: { halign: "center", cellWidth: 16 },
      2: { halign: "center", cellWidth: 32 },
      3: { halign: "center", cellWidth: 36 },
    },
  });

  const finalY = (doc as any).lastAutoTable?.finalY || titleY + 50;

  // Bank Details box
  const bankY = Math.min(pageHeight - 68, finalY + 12);
  doc.setFont("times", "bold");
  doc.setFontSize(10.5);
  doc.text("Bank Details", margin, bankY);

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.3);
  doc.rect(margin, bankY + 3, 76, 30);

  doc.setFont("times", "normal");
  doc.setFontSize(10);
  doc.text("Account Name", margin + 3, bankY + 9);
  doc.text(data.bankAccountName, margin + 40, bankY + 9);

  doc.text("Account Number", margin + 3, bankY + 16);
  doc.text(data.bankAccountNumber, margin + 40, bankY + 16);

  doc.text("Bank Name", margin + 3, bankY + 23);
  doc.text(data.bankName, margin + 40, bankY + 23);

  doc.text("Bank Branch", margin + 3, bankY + 30);
  doc.text(data.bankBranch, margin + 40, bankY + 30);

  // Approved by & Thank you
  const sigY = bankY + 34;
  doc.setFont("times", "normal");
  doc.setFontSize(10.5);
  doc.text("Approved by", pageWidth - 40, sigY, { align: "center" });
  doc.text("....................................", pageWidth - 36, sigY + 12, { align: "center" });

  doc.setFont("times", "bolditalic");
  doc.setFontSize(10.5);
  doc.text("Thank You for Your Business!", pageWidth / 2, sigY + 18, { align: "center" });

  drawPageFooter(doc);
  doc.save(`${data.invoiceNo || "Manual_Bill"}.pdf`);
}
