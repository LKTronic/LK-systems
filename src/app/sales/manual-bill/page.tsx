"use client";

import { useEffect, useState, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { FileSpreadsheet, Plus, Trash2, Download, Save, Loader2 } from "lucide-react";
import { generateManualBillPdf } from "@/lib/salesDocsPdfGenerator";

interface ManualBillRecord {
  id: number;
  invoiceNo: string;
  poNo: string | null;
  quotationNo: string | null;
  dateText: string;
  copyLabel: string | null;
  recipientAddress: string;
  items: string;
  totalAmount: string | number;
  bankAccountName: string;
  bankAccountNumber: string;
  bankName: string;
  bankBranch: string;
  tele: string | null;
  regNo: string | null;
  createdAt: string;
  author?: { id: number; name: string | null; username: string | null };
}

export default function ManualBillPage() {
  const [tele, setTele] = useState("+94 77 806 31 31");
  const [regNo, setRegNo] = useState("Reg No - WF 19731");
  const [copyLabel, setCopyLabel] = useState("Company copy");
  const [dateText, setDateText] = useState(
    new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  );
  const [invoiceNo, setInvoiceNo] = useState(
    `${new Date().toISOString().slice(0, 10).replace(/-/g, "")}INJ01`
  );
  const [poNo, setPoNo] = useState("");
  const [quotationNo, setQuotationNo] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [items, setItems] = useState([
    { description: "", quantity: 1, unitPrice: 0 },
  ]);
  const [bankAccountName, setBankAccountName] = useState("LK TRONICS");
  const [bankAccountNumber, setBankAccountNumber] = useState("1000525586");
  const [bankName, setBankName] = useState("Commercial Bank");
  const [bankBranch, setBankBranch] = useState("Homagama");
  const [saving, setSaving] = useState(false);
  const [records, setRecords] = useState<ManualBillRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const fetchRecords = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/sales/manual-bills");
      if (res.ok) {
        const data = await res.json();
        setRecords(data.manualBills || []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const addItem = () =>
    setItems((p) => [...p, { description: "", quantity: 1, unitPrice: 0 }]);
  const removeItem = (idx: number) =>
    setItems((p) => (p.length > 1 ? p.filter((_, i) => i !== idx) : p));
  const updateItem = (idx: number, field: string, val: any) =>
    setItems((p) => p.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));

  const handleSave = async (downloadPdf: boolean) => {
    setSaving(true);
    try {
      const payload = {
        tele,
        regNo,
        copyLabel,
        dateText,
        recipientAddress,
        invoiceNo,
        poNo,
        quotationNo,
        items,
        bankAccountName,
        bankAccountNumber,
        bankName,
        bankBranch,
      };
      const res = await fetch("/api/sales/manual-bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        if (downloadPdf) {
          await generateManualBillPdf(payload);
        }
        await fetchRecords();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this manual bill?")) return;
    const res = await fetch(`/api/sales/manual-bills/${id}`, { method: "DELETE" });
    if (res.ok) {
      setRecords((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const parseItems = (
    raw: string
  ): { description: string; quantity: number; unitPrice: number }[] => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  return (
    <AppLayout title="Manual Bill">
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Manual Bill
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Generate & save Manual Bills / Company Copy Invoices
            </p>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                PO No (Optional)
              </label>
              <input
                type="text"
                value={poNo}
                onChange={(e) => setPoNo(e.target.value)}
                placeholder="e.g. PO20774"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Quotation No (Optional)
              </label>
              <input
                type="text"
                value={quotationNo}
                onChange={(e) => setQuotationNo(e.target.value)}
                placeholder="e.g. 20260819Q4"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Date
              </label>
              <input
                type="text"
                value={dateText}
                onChange={(e) => setDateText(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Copy Label
              </label>
              <input
                type="text"
                value={copyLabel}
                onChange={(e) => setCopyLabel(e.target.value)}
                placeholder="Company copy"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Tele
              </label>
              <input
                type="text"
                value={tele}
                onChange={(e) => setTele(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Customer / Address
            </label>
            <textarea
              rows={3}
              value={recipientAddress}
              onChange={(e) => setRecipientAddress(e.target.value)}
              placeholder={"Colombo International Container Terminal Limited\nPort of Colombo,\n120/20, Marine Drive Road, Colombo 01."}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Items</h2>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Item
              </button>
            </div>
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2.5 items-start">
                <div className="col-span-6">
                  <textarea
                    rows={2}
                    value={it.description}
                    onChange={(e) => updateItem(idx, "description", e.target.value)}
                    placeholder="Description (including serial numbers / warranty)"
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    min={1}
                    value={it.quantity}
                    onChange={(e) =>
                      updateItem(idx, "quantity", parseInt(e.target.value, 10) || 1)
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-center"
                  />
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={it.unitPrice}
                    onChange={(e) =>
                      updateItem(idx, "unitPrice", parseFloat(e.target.value) || 0)
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-right"
                  />
                </div>
                <div className="col-span-1 flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="p-1.5 text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-xs font-semibold mb-1">Account Name</label>
              <input
                type="text"
                value={bankAccountName}
                onChange={(e) => setBankAccountName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Account Number</label>
              <input
                type="text"
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Bank Name</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Bank Branch</label>
              <input
                type="text"
                value={bankBranch}
                onChange={(e) => setBankBranch(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(false)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Save & Download PDF
            </button>
          </div>
        </div>

        {/* Saved Manual Bills Table */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-semibold text-sm">
            Saved Manual Bills
          </div>
          {loadingList ? (
            <div className="p-10 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading...
            </div>
          ) : records.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No manual bills saved yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Invoice No</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Created By</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {records.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-semibold">{rec.invoiceNo}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {rec.dateText || new Date(rec.createdAt).toISOString().slice(0, 10)}
                      </td>
                      <td className="px-4 py-3 text-xs max-w-xs truncate">
                        {rec.recipientAddress}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        Rs{" "}
                        {Number(rec.totalAmount).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {rec.author?.name || rec.author?.username || "Staff"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() =>
                              generateManualBillPdf({
                                tele: rec.tele || undefined,
                                regNo: rec.regNo || undefined,
                                copyLabel: rec.copyLabel || undefined,
                                dateText: rec.dateText,
                                recipientAddress: rec.recipientAddress,
                                invoiceNo: rec.invoiceNo,
                                poNo: rec.poNo || undefined,
                                quotationNo: rec.quotationNo || undefined,
                                items: parseItems(rec.items),
                                bankAccountName: rec.bankAccountName,
                                bankAccountNumber: rec.bankAccountNumber,
                                bankName: rec.bankName,
                                bankBranch: rec.bankBranch,
                              })
                            }
                            title="Download PDF"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-600"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(rec.id)}
                            title="Delete"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
