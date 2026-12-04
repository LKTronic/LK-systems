"use client";

import { useEffect, useState, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { FileCheck2, Plus, Trash2, Download, Save, Loader2 } from "lucide-react";
import { generateSalesHandoverPdf } from "@/lib/salesDocsPdfGenerator";

const DEFAULT_ACK =
  "I hereby acknowledge that I have received and thoroughly inspected all of the goods that have been delivered. After careful examination, I am pleased to accept all of the goods as they conform to the specifications, quantities, and quality requirements outlined in the purchase agreement. By accepting these goods, I understand that any future claims regarding the condition or quality of the goods shall not be honored.";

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

export default function SalesHandoverPage() {
  const [tele, setTele] = useState("+94 76 357 31 31");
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
  const [records, setRecords] = useState<HandoverRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const fetchRecords = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/sales/handover-letters");
      if (res.ok) {
        const data = await res.json();
        setRecords(data.handoverLetters || []);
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

  const addItem = () => setItems((p) => [...p, { description: "", quantity: "1" }]);
  const removeItem = (idx: number) =>
    setItems((p) => (p.length > 1 ? p.filter((_, i) => i !== idx) : p));
  const updateItem = (idx: number, field: "description" | "quantity", val: string) =>
    setItems((p) => p.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));

  const handleSave = async (downloadPdf: boolean) => {
    setSaving(true);
    try {
      const payload = {
        tele,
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
        await fetchRecords();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this handover letter?")) return;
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

  return (
    <AppLayout title="Handover Letter">
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-600/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Handover Letter
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Generate & save Goods Handover Letters
            </p>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                Tele
              </label>
              <input
                type="text"
                value={tele}
                onChange={(e) => setTele(e.target.value)}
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

        {/* Saved Handover Letters Table */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-semibold text-sm">
            Saved Handover Letters
          </div>
          {loadingList ? (
            <div className="p-10 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading...
            </div>
          ) : records.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No handover letters saved yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Recipient</th>
                    <th className="px-4 py-3">Created By</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {records.map((rec) => (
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
