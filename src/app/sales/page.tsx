"use client";

import Link from "next/link";
import { AppLayout } from "@/components/AppLayout";
import { FileText, Receipt, ArrowRight, ShoppingBag, PackageCheck, FileCheck2, FileSpreadsheet } from "lucide-react";

export default function SalesPage() {
  return (
    <AppLayout title="Sales">
      <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
          <ShoppingBag className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Sales
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage customer quotations and invoices
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Link
          href="/quotations"
          className="group p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/60 dark:hover:border-indigo-500/60 transition-all shadow-sm hover:shadow-md flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                Quotations
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Create, manage, and export customer quotations.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-400">
            Open Quotations
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        <Link
          href="/sales/invoice"
          className="group p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 dark:hover:border-emerald-500/60 transition-all shadow-sm hover:shadow-md flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                Invoice
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Generate and track customer invoices.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
            Open Invoices
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        <Link
          href="/sales/packing-list"
          className="group p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500/60 transition-all shadow-sm hover:shadow-md flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/60 flex items-center justify-center text-teal-600 dark:text-teal-400">
              <PackageCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                Packing List
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Generate Packing List PDFs for customer deliveries.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-medium text-teal-600 dark:text-teal-400">
            Open Packing List
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        <Link
          href="/sales/handover"
          className="group p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 transition-all shadow-sm hover:shadow-md flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                Handover Letter
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Generate goods handover acknowledgement letters.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-medium text-amber-600 dark:text-amber-400">
            Open Handover Letter
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        <Link
          href="/sales/manual-bill"
          className="group p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/60 transition-all shadow-sm hover:shadow-md flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/60 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                Manual Bill
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Generate manual bills / company copy invoices.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-medium text-cyan-600 dark:text-cyan-400">
            Open Manual Bill
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>
      </div>
    </div>
    </AppLayout>
  );
}
