"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/AppLayout";
import { FileSpreadsheet, Plus, Search, Download, Trash2, Loader2 } from "lucide-react";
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

export default function ManualBillListPage() {
  const [records, setRecords] = useState<ManualBillRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sales/manual-bills");
      if (res.ok) {
        const data = await res.json();
        setRecords(data.manualBills || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleDelete = async (id: number, invoiceNo: string) => {
    if (!confirm(`Delete Manual Bill ${invoiceNo}?`)) return;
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

  const filtered = records.filter((rec) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      rec.invoiceNo.toLowerCase().includes(q) ||
      rec.recipientAddress.toLowerCase().includes(q) ||
      (rec.poNo || "").toLowerCase().includes(q) ||
      (rec.quotationNo || "").toLowerCase().includes(q) ||
      (rec.author?.name || "").toLowerCase().includes(q)
    );
  });

  return (
    <AppLayout title="Manual Bills">
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Manual Bills
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Create and download Manual Bills / Company Copy Invoices
              </p>
            </div>
          </div>

          <Link
            href="/sales/manual-bill/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Manual Bill
          </Link>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Invoice No, Customer, PO No, Quotation No..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
          />
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin" />
              Loading manual bills...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              No manual bills found.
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
                  {filtered.map((rec) => (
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
                            onClick={() => handleDelete(rec.id, rec.invoiceNo)}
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
