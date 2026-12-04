"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/components/AppLayout";
import { ArrowLeft, Plus, Trash2, Download, Save, Loader2 } from "lucide-react";
import { generateSalesHandoverPdf } from "@/lib/salesDocsPdfGenerator";

const DEFAULT_ACK =
  "I hereby acknowledge that I have received and thoroughly inspected all of the goods that have been delivered. After careful examination, I am pleased to accept all of the goods as they conform to the specifications, quantities, and quality requirements outlined in the purchase agreement. By accepting these goods, I understand that any future claims regarding the condition or quality of the goods shall not be honored.";

export default function CreateSalesHandoverPage() {
  const router = useRouter();
  const [regNo, setRegNo] = useState("Reg No - WF19731");
  const [dateText, setDateText] = useState(
    new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  );
  const [recipientAddress, setRecipientAddress] = useState("");
  const [items, setItems] = useState([{ description: "", quantity: "1" }]);
  const [acknowledgementText, setAcknowledgementText] = useState(DEFAULT_ACK);
  const [saving, setSaving] = useState(false);

  const addItem = () => setItems((p) => [...p, { description: "", quantity: "1" }]);
  const removeItem = (idx: number) =>
    setItems((p) => (p.length > 1 ? p.filter((_, i) => i !== idx) : p));
  const updateItem = (idx: number, field: "description" | "quantity", val: string) =>
    setItems((p) => p.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));

  const handleSave = async (downloadPdf: boolean) => {
    setSaving(true);
    try {
      const payload = {
        regNo,
        dateText,
        recipientAddress,
        items,
        acknowledgementText,
      };
      const res = await fetch("/api/sales/handover-letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        if (downloadPdf) {
          await generateSalesHandoverPdf(payload);
        }
        router.push("/sales/handover");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Create Handover Letter">
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/sales/handover"
            className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Create Handover Letter
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Generate Goods Handover Letter PDF
            </p>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                Reg No
              </label>
              <input
                type="text"
                value={regNo}
                onChange={(e) => setRegNo(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Recipient / Company Address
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
                Add Row
              </button>
            </div>

            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2.5 items-center">
                <div className="col-span-8">
                  <input
                    type="text"
                    value={it.description}
                    onChange={(e) => updateItem(idx, "description", e.target.value)}
                    placeholder="Description"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div className="col-span-3">
                  <input
                    type="text"
                    value={it.quantity}
                    onChange={(e) => updateItem(idx, "quantity", e.target.value)}
                    placeholder="Qty"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-center"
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

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Acknowledgement Text
            </label>
            <textarea
              rows={4}
              value={acknowledgementText}
              onChange={(e) => setAcknowledgementText(e.target.value)}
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
              Save
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold disabled:opacity-50"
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
