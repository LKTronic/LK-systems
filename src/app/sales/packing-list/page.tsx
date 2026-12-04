"use client";

import { useEffect, useState, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { PackageCheck, Plus, Trash2, Download, Save, Loader2 } from "lucide-react";
import { generatePackingListPdf } from "@/lib/salesDocsPdfGenerator";

interface PackingListRecord {
  id: number;
  items: string;
  createdAt: string;
  author?: { id: number; name: string | null; username: string | null };
}

export default function PackingListPage() {
  const [items, setItems] = useState([{ productName: "", quantity: "01" }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [records, setRecords] = useState<PackingListRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const fetchRecords = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/sales/packing-lists");
      if (res.ok) {
        const data = await res.json();
        setRecords(data.packingLists || []);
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

  const addItem = () => setItems((p) => [...p, { productName: "", quantity: "01" }]);
  const removeItem = (idx: number) =>
    setItems((p) => (p.length > 1 ? p.filter((_, i) => i !== idx) : p));
  const updateItem = (idx: number, field: "productName" | "quantity", val: string) =>
    setItems((p) => p.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));

  const handleSave = async (downloadPdf: boolean) => {
    setError("");
    const validItems = items.filter((it) => it.productName.trim().length > 0);
    if (validItems.length === 0) {
      setError("Please enter at least one Product Name.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/sales/packing-lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: validItems }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save packing list.");
        setSaving(false);
        return;
      }

      if (downloadPdf) {
        await generatePackingListPdf({ items: validItems });
      }
      setItems([{ productName: "", quantity: "01" }]);
      await fetchRecords();
    } catch {
      setError("Failed to save packing list.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this packing list?")) return;
    try {
      const res = await fetch(`/api/sales/packing-lists/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setRecords((prev) => prev.filter((r) => r.id !== id));
      }
    } catch {
      // ignore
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

  return (
    <AppLayout title="Packing List">
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Packing List
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Add products & quantities, save, and download Packing List PDF
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Products
            </h2>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Row
            </button>
          </div>

          <div className="space-y-2.5">
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2.5 items-center">
                <div className="col-span-8">
                  <input
                    type="text"
                    value={it.productName}
                    onChange={(e) => updateItem(idx, "productName", e.target.value)}
                    placeholder="Product Name"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div className="col-span-3">
                  <input
                    type="text"
                    value={it.quantity}
                    onChange={(e) => updateItem(idx, "quantity", e.target.value)}
                    placeholder="Quantity (e.g. 04)"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-center"
                  />
                </div>
                <div className="col-span-1 flex justify-end">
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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Save & Download PDF
            </button>
          </div>
        </div>

        {/* Saved Packing Lists Table */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-semibold text-sm text-slate-900 dark:text-white">
            Saved Packing Lists
          </div>
          {loadingList ? (
            <div className="p-10 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading...
            </div>
          ) : records.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No packing lists saved yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Products</th>
                    <th className="px-4 py-3">Created By</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {records.map((rec) => {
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
