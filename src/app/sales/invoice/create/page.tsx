"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AppLayout } from "@/components/AppLayout";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Download,
  Loader2,
  FileText,
} from "lucide-react";
import { generateInvoicePdf } from "@/lib/invoicePdfGenerator";

interface InvoiceItemForm {
  productId?: number | null;
  description: string;
  quantity: number;
  unitPrice: number;
}

const DEFAULT_NOTES = [
  "Goods once sold are not returnable or exchangeable unless covered under warranty.",
  "Any claims for defective goods must be made within 7 days of delivery.",
  "As per company policy, cash refunds will not be issued under any circumstances.",
].join("\n");

export default function CreateInvoicePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuotationId = searchParams.get("quotationId") || "";

  const today = new Date().toISOString().slice(0, 10);

  const [quotations, setQuotations] = useState<any[]>([]);
  const [selectedQuotationId, setSelectedQuotationId] = useState(initialQuotationId);
  const [invoiceDate, setInvoiceDate] = useState(today);
  const [invoiceNo, setInvoiceNo] = useState("");
  const [manualInvoiceNo, setManualInvoiceNo] = useState(false);
  const [registrationNo, setRegistrationNo] = useState("P-V 00336036");
  const [quotationRefNo, setQuotationRefNo] = useState("");
  const [invoiceTo, setInvoiceTo] = useState("");
  const [preparedBy, setPreparedBy] = useState("Sales");
  const [notes, setNotes] = useState(DEFAULT_NOTES);
  const [status, setStatus] = useState("ISSUED");
  const [advancePayment, setAdvancePayment] = useState<number>(0);
  const [discountEnabled, setDiscountEnabled] = useState(false);
  const [discountType, setDiscountType] = useState<"AMOUNT" | "PERCENT">("AMOUNT");
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [items, setItems] = useState<InvoiceItemForm[]>([
    { description: "", quantity: 1, unitPrice: 0 },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Load quotations for auto-fill dropdown
  useEffect(() => {
    fetch("/api/quotations?limit=100")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.quotations) {
          setQuotations(data.quotations);
        }
      })
      .catch(() => {});
  }, []);

  // Auto-generate Invoice No whenever invoiceDate changes (unless manually edited)
  useEffect(() => {
    if (manualInvoiceNo || !invoiceDate) return;
    fetch(`/api/sales/invoices?nextNoForDate=${encodeURIComponent(invoiceDate)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.nextInvoiceNo) {
          setInvoiceNo(data.nextInvoiceNo);
        }
      })
      .catch(() => {});
  }, [invoiceDate, manualInvoiceNo]);

  // Auto-fill from selected Quotation
  useEffect(() => {
    if (!selectedQuotationId) return;
    fetch(`/api/quotations/${selectedQuotationId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const q = data?.quotation || data;
        if (!q || !q.id) return;
        setQuotationRefNo(q.quotationNo || "");
        setInvoiceTo(q.quotationTo || "");
        if (q.preparedBy) setPreparedBy(q.preparedBy);
        if (q.registrationNo) setRegistrationNo(q.registrationNo);
        if (Array.isArray(q.items) && q.items.length > 0) {
          setItems(
            q.items.map((it: any) => ({
              productId: it.productId || null,
              description: it.description || "",
              quantity: Number(it.quantity) || 1,
              unitPrice: Number(it.unitPrice) || 0,
            }))
          );
        }
      })
      .catch(() => {});
  }, [selectedQuotationId]);

  const subtotal = items.reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
    0
  );
  const discountAmount = discountEnabled
    ? discountType === "PERCENT"
      ? (subtotal * (Number(discountValue) || 0)) / 100
      : Number(discountValue) || 0
    : 0;
  const remainingAmount = Math.max(
    0,
    subtotal - discountAmount - (Number(advancePayment) || 0)
  );

  const addItem = () => {
    setItems((prev) => [...prev, { description: "", quantity: 1, unitPrice: 0 }]);
  };

  const removeItem = (idx: number) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const updateItem = (idx: number, field: keyof InvoiceItemForm, value: any) => {
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it))
    );
  };

  const handleSave = async (downloadPdf = false) => {
    setError("");
    if (!invoiceTo.trim()) {
      setError("Invoice To (Customer Name) is required.");
      return;
    }
    if (items.some((it) => !it.description.trim())) {
      setError("All items must have a description.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/sales/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceNo: invoiceNo.trim() || undefined,
          registrationNo: registrationNo.trim() || "P-V 00336036",
          invoiceDate,
          quotationId: selectedQuotationId ? Number(selectedQuotationId) : null,
          quotationRefNo: quotationRefNo.trim() || null,
          invoiceTo: invoiceTo.trim(),
          preparedBy: preparedBy.trim() || "Sales",
          notes,
          status,
          advancePayment: Number(advancePayment) || 0,
          discountEnabled,
          discountType,
          discountValue: discountEnabled ? Number(discountValue) || 0 : 0,
          items,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create invoice.");
        setSaving(false);
        return;
      }

      if (downloadPdf && data.invoice) {
        await generateInvoicePdf(data.invoice);
      }
      setSaving(false);
      if (data.invoice?.id) {
        router.replace(`/sales/invoice/${data.invoice.id}/edit`);
      }
    } catch (err) {
      setError("An unexpected error occurred.");
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Create Invoice">
      <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/sales/invoice"
            className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Create Invoice
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Auto-fill from a Quotation or enter details manually
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Auto-fill from Quotation */}
      <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/50 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 text-sm font-semibold shrink-0">
          <FileText className="w-4 h-4" />
          Auto-fill from Quotation:
        </div>
        <select
          value={selectedQuotationId}
          onChange={(e) => setSelectedQuotationId(e.target.value)}
          className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-sm text-slate-900 dark:text-white"
        >
          <option value="">-- Manual Entry (No Quotation) --</option>
          {quotations.map((q) => (
            <option key={q.id} value={q.id}>
              {q.quotationNo} — {q.quotationTo} (Rs{" "}
              {Number(q.totalAmount).toLocaleString("en-US")})
            </option>
          ))}
        </select>
      </div>

      {/* Main Form */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Invoice No (Auto-generated)
            </label>
            <input
              type="text"
              value={invoiceNo}
              onChange={(e) => {
                setManualInvoiceNo(true);
                setInvoiceNo(e.target.value);
              }}
              placeholder="20261127IN01"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Invoice Date
            </label>
            <input
              type="date"
              value={invoiceDate}
              onChange={(e) => {
                setManualInvoiceNo(false);
                setInvoiceDate(e.target.value);
              }}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              PV / Registration No
            </label>
            <input
              type="text"
              value={registrationNo}
              onChange={(e) => setRegistrationNo(e.target.value)}
              placeholder="P-V 00336036"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Quotation Ref No
            </label>
            <input
              type="text"
              value={quotationRefNo}
              onChange={(e) => setQuotationRefNo(e.target.value)}
              placeholder="e.g. 20261027QJ02"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Prepared By
            </label>
            <input
              type="text"
              value={preparedBy}
              onChange={(e) => setPreparedBy(e.target.value)}
              placeholder="e.g. Jasintha / Sales"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            >
              <option value="ISSUED">Issued</option>
              <option value="PAID">Paid</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Invoice To (Customer Name / Address) *
          </label>
          <textarea
            rows={2}
            value={invoiceTo}
            onChange={(e) => setInvoiceTo(e.target.value)}
            placeholder="e.g. H.M. Lakindu Herath"
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          />
        </div>

        {/* Items */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Products / Services
            </h2>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Item
            </button>
          </div>

          <div className="space-y-2.5">
            {items.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 gap-2.5 items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800"
              >
                <div className="col-span-12 sm:col-span-6">
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateItem(idx, "description", e.target.value)}
                    placeholder="Product / Service description"
                    className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(idx, "quantity", parseInt(e.target.value, 10) || 1)
                    }
                    placeholder="Qty"
                    className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-center"
                  />
                </div>
                <div className="col-span-6 sm:col-span-3">
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={item.unitPrice}
                    onChange={(e) =>
                      updateItem(idx, "unitPrice", parseFloat(e.target.value) || 0)
                    }
                    placeholder="Unit Price (Rs)"
                    className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-right"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Advance Payment Amount (Rs)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={advancePayment}
                onChange={(e) => setAdvancePayment(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={discountEnabled}
                  onChange={(e) => setDiscountEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Enable Discount
              </label>
              {discountEnabled && (
                <div className="flex gap-2">
                  <select
                    value={discountType}
                    onChange={(e) =>
                      setDiscountType(e.target.value as "AMOUNT" | "PERCENT")
                    }
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="AMOUNT">Rs (Price)</option>
                    <option value="PERCENT">% (Percent)</option>
                  </select>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={discountValue}
                    onChange={(e) =>
                      setDiscountValue(parseFloat(e.target.value) || 0)
                    }
                    placeholder={discountType === "PERCENT" ? "e.g. 10" : "e.g. 500"}
                    className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <div className="text-right space-y-1">
              <div className="text-xs text-slate-500">
                Total Amount: Rs{" "}
                {subtotal.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              {discountAmount > 0 && (
                <div className="text-xs text-amber-500">
                  Discount: - Rs{" "}
                  {discountAmount.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              )}
              {advancePayment > 0 && (
                <div className="text-xs text-emerald-500">
                  Advance Payment: - Rs{" "}
                  {advancePayment.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              )}
              <span className="text-xs text-slate-500 uppercase font-semibold block">
                {discountAmount > 0 || advancePayment > 0
                  ? "Remaining Amount"
                  : "Total Amount"}
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-white">
                Rs{" "}
                {remainingAmount.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Customer Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Invoice
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            Save & Download PDF
          </button>
        </div>
      </div>
    </div>
    </AppLayout>
  );
}
