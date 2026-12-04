"use client";

import Link from "next/link";
import { Receipt, ArrowLeft } from "lucide-react";

export default function SalesInvoicePlaceholderPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto">
          <Receipt className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
            Coming Soon
          </span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white pt-1">
            Sales Invoices
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            The Invoice module is queued for development. You can continue using Quotations under the Sales tab in the meantime.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/quotations"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Go to Quotations
          </Link>
        </div>
      </div>
    </div>
  );
}
