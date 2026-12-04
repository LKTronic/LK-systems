"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/components/AppLayout";
import { ArrowLeft, Plus, Trash2, Download, Save, Loader2 } from "lucide-react";
import { generatePackingListPdf } from "@/lib/salesDocsPdfGenerator";

export default function CreatePackingListPage() {
  const router = useRouter();
  const [items, setItems] = useState([{ productName: "", quantity: "01" }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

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
      router.push("/sales/packing-list");
    } catch {
      setError("Failed to save packing list.");
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Create Packing List">
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/sales/packing-list"
            className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Create Packing List
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Add products and quantities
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
            <h2 className="text-sm font-semibold">Products</h2>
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
      </div>
    </AppLayout>
  );
}
