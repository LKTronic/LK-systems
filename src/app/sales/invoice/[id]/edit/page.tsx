"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AppLayout } from "@/components/AppLayout";
import { ArrowLeft, Plus, Trash2, Save, Download, Loader2 } from "lucide-react";
import { generateInvoicePdf } from "@/lib/invoicePdfGenerator";

interface InvoiceItemForm {
  productId?: number | null;
  description: string;
  quantity: number;
  unitPrice: number;
}

export default function EditInvoicePage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [invoiceNo, setInvoiceNo] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [registrationNo, setRegistrationNo] = useState("P-V 00336036");
  const [quotationRefNo, setQuotationRefNo] = useState("");
  const [invoiceTo, setInvoiceTo] = useState("");
  const [preparedBy, setPreparedBy] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("ISSUED");
  const [advancePayment, setAdvancePayment] = useState<number>(0);
  const [discountEnabled, setDiscountEnabled] = useState(false);
  const [discountType, setDiscountType] = useState<"AMOUNT" | "PERCENT">("AMOUNT");
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [items, setItems] = useState<InvoiceItemForm[]>([]);

  useEffect(() => {
    if (!invoiceId) return;
    fetch(`/api/sales/invoices/${invoiceId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const inv = data?.invoice;
        if (!inv) {
          setError("Invoice not found.");
          setLoading(false);
          return;
        }
        setInvoiceNo(inv.invoiceNo || "");
        setInvoiceDate(
          inv.invoiceDate ? new Date(inv.invoiceDate).toISOString().slice(0, 10) : ""
        );
        setRegistrationNo(inv.registrationNo || "P-V 00336036");
        setQuotationRefNo(inv.quotationRefNo || "");
        setInvoiceTo(inv.invoiceTo || "");
        setPreparedBy(inv.preparedBy || "");
        setNotes(inv.notes || "");
        setStatus(inv.status || "ISSUED");
        setAdvancePayment(Number(inv.advancePayment) || 0);
        setDiscountEnabled(Boolean(inv.discountEnabled));
        setDiscountType(inv.discountType === "PERCENT" ? "PERCENT" : "AMOUNT");
        setDiscountValue(Number(inv.discountValue) || 0);
        setItems(
          Array.isArray(inv.items) && inv.items.length > 0
            ? inv.items.map((it: any) => ({
                productId: it.productId || null,
                description: it.description || "",
                quantity: Number(it.quantity) || 1,
                unitPrice: Number(it.unitPrice) || 0,
              }))
            : [{ description: "", quantity: 1, unitPrice: 0 }]
        );
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load invoice.");
        setLoading(false);
      });
  }, [invoiceId]);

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
      setError("Invoice To is required.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/sales/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceNo: invoiceNo.trim(),
          registrationNo: registrationNo.trim() || "P-V 00336036",
          invoiceDate,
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
        setError(data.error || "Failed to update invoice.");
        setSaving(false);
        return;
      }
      if (downloadPdf && data.invoice) {
        await generateInvoicePdf(data.invoice);
        setSaving(false);
        return;
      }
      router.push("/sales/invoice");
    } catch {
      setError("Failed to update invoice.");
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AppLayout title="Edit Invoice">
        <div className="p-12 flex items-center justify-center gap-2 text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          Loading invoice...
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title={`Edit Invoice ${invoiceNo}`}>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/sales/invoice"
          className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Edit Invoice {invoiceNo}
          </h1>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Invoice No
            </label>
            <input
              type="text"
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Invoice Date
            </label>
            <input
              type="date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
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
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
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
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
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
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            >
              <option value="ISSUED">Issued</option>
              <option value="PAID">Paid</option>
              <option value="DRAFT">Draft</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Invoice To
          </label>
          <textarea
            rows={2}
            value={invoiceTo}
            onChange={(e) => setInvoiceTo(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Products / Services</h2>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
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
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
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
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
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
                    className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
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
              <div className="text-xl font-bold">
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
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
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
            Save Changes
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Save & Download PDF
          </button>
        </div>
      </div>
    </div>
    </AppLayout>
  );
}
