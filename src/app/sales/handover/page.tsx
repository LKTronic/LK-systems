"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/AppLayout";
import { FileCheck2, Plus, Search, Download, Trash2, Loader2 } from "lucide-react";
import { generateSalesHandoverPdf } from "@/lib/salesDocsPdfGenerator";

interface HandoverRecord {
  id: number;
  dateText: string;
  recipientAddress: string;
  items: string;
  acknowledgementText: string;
  tele: string | null;
  regNo: string | null;
  createdAt: string;
  author?: { id: number; name: string | null; username: string | null };
}

export default function SalesHandoverListPage() {
  const [records, setRecords] = useState<HandoverRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sales/handover-letters");
      if (res.ok) {
        const data = await res.json();
        setRecords(data.handoverLetters || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleDelete = async (id: number) => {
    if (!confirm(`Delete Handover Letter HL-${id}?`)) return;
    const res = await fetch(`/api/sales/handover-letters/${id}`, { method: "DELETE" });
    if (res.ok) {
      setRecords((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const parseItems = (raw: string): { description: string; quantity: string }[] => {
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
      `hl-${rec.id}`.includes(q) ||
      rec.recipientAddress.toLowerCase().includes(q) ||
      rec.dateText.toLowerCase().includes(q) ||
      (rec.author?.name || "").toLowerCase().includes(q)
    );
  });

  return (
    <AppLayout title="Handover Letters">
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Handover Letters
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Create and download Goods Handover Letters
              </p>
            </div>
          </div>

          <Link
            href="/sales/handover/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Handover Letter
          </Link>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by HL #, Recipient, Date, or Created By..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin" />
              Loading handover letters...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              No handover letters found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">HL No</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Recipient</th>
                    <th className="px-4 py-3">Created By</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filtered.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-semibold">HL-{rec.id}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {rec.dateText || new Date(rec.createdAt).toISOString().slice(0, 10)}
                      </td>
                      <td className="px-4 py-3 text-xs max-w-xs truncate">
                        {rec.recipientAddress}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {rec.author?.name || rec.author?.username || "Staff"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() =>
                              generateSalesHandoverPdf({
                                tele: rec.tele || undefined,
                                regNo: rec.regNo || undefined,
                                dateText: rec.dateText,
                                recipientAddress: rec.recipientAddress,
                                items: parseItems(rec.items),
                                acknowledgementText: rec.acknowledgementText,
                              })
                            }
                            title="Download PDF"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600"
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
