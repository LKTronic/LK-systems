"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/AppLayout";
import { PackageCheck, Plus, Search, Download, Trash2, Loader2 } from "lucide-react";
import { generatePackingListPdf } from "@/lib/salesDocsPdfGenerator";

interface PackingListRecord {
  id: number;
  items: string;
  createdAt: string;
  author?: { id: number; name: string | null; username: string | null };
}

export default function PackingListPage() {
  const [records, setRecords] = useState<PackingListRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sales/packing-lists");
      if (res.ok) {
        const data = await res.json();
        setRecords(data.packingLists || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleDelete = async (id: number) => {
    if (!confirm(`Delete Packing List PL-${id}?`)) return;
    const res = await fetch(`/api/sales/packing-lists/${id}`, { method: "DELETE" });
    if (res.ok) {
      setRecords((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const parseItems = (raw: string): { productName: string; quantity: string }[] => {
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
      `pl-${rec.id}`.includes(q) ||
      rec.items.toLowerCase().includes(q) ||
      (rec.author?.name || "").toLowerCase().includes(q)
    );
  });

  return (
    <AppLayout title="Packing List">
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <PackageCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Packing Lists
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Create and download Packing List PDFs
              </p>
            </div>
          </div>

          <Link
            href="/sales/packing-list/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Packing List
          </Link>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by PL #, Product Name, or Created By..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
          />
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin" />
              Loading packing lists...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              No packing lists found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">PL No</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Products</th>
                    <th className="px-4 py-3">Created By</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filtered.map((rec) => {
                    const parsed = parseItems(rec.items);
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-semibold">PL-{rec.id}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {new Date(rec.createdAt).toISOString().slice(0, 10)}
                        </td>
                        <td className="px-4 py-3">
                          {parsed.map((p, i) => (
                            <div key={i} className="text-xs">
                              <span className="font-medium">{p.productName}</span>{" "}
                              <span className="text-slate-500">(Qty: {p.quantity})</span>
                            </div>
                          ))}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {rec.author?.name || rec.author?.username || "Staff"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => generatePackingListPdf({ items: parsed })}
                              title="Download PDF"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/50"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(rec.id)}
                              title="Delete"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
