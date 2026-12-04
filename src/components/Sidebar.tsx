"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  FileSpreadsheet,
  Download,
  Users,
  LogOut,
  Truck,
  ShieldAlert,
  FileText,
  FlaskConical,
  ClipboardCheck,
  Database,
  ShoppingBag,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getEffectiveRole, clearOfflineAuthSession } from "@/lib/offlineAuth";

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = getEffectiveRole(session);
  const isShop = role === "SHOP";
  const isStaff = role === "STAFF";
  // User Management is strictly for ADMIN and SUPERADMIN only.
  // Explicitly hide for SHOP and STAFF users under all circumstances.
  const isAdmin = !isShop && !isStaff && (role === "ADMIN" || role === "SUPERADMIN");

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Product", href: "/products", icon: Package },
    ...(!isShop
      ? [
          { name: "Sales", href: "/sales", icon: ShoppingBag },
          { name: "R&D", href: "/rad", icon: FlaskConical },
          { name: "Download Pending Requests", href: "/products/pending-download", icon: Download },
          { name: "Supply", href: "/supply", icon: Truck },
        ]
      : []),
  ];

  const isSuperAdmin = role === "SUPERADMIN";
  const adminNavigation = isAdmin
    ? [
        { name: "User Management", href: "/users", icon: Users },
        ...(isSuperAdmin
          ? [{ name: "Storage & Backups", href: "/admin/storage", icon: Database }]
          : []),
      ]
    : [];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-screen sticky top-0 shrink-0 select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
        <div className="w-9 h-9 rounded-xl bg-slate-800/80 border border-slate-700/60 p-1 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
          <img
            src="/logo.png"
            alt="LK Tronics Logo"
            className="w-full h-full object-contain"
          />
        </div>
        <div>
          <h1 className="font-bold text-base text-white tracking-wide">
            PMS Enterprise
          </h1>
          <p className="text-[11px] text-slate-400 font-medium">
            Product Management
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 py-6 px-4 space-y-6 overflow-y-auto">
        <div>
          <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Main Operations
          </div>
          <nav className="space-y-1">
            {navigation.map((item) => {
              const isActive =
                item.href === "/products"
                  ? pathname === "/products" ||
                    (pathname.startsWith("/products/") &&
                      !pathname.startsWith("/products/pending-download"))
                  : item.href === "/sales"
                  ? pathname.startsWith("/sales") || pathname.startsWith("/quotations")
                  : item.href === "/rad"
                  ? pathname.startsWith("/rad") || pathname.startsWith("/checklist")
                  : pathname === item.href ||
                    (item.href !== "/dashboard" && pathname.startsWith(item.href));
              const Icon = item.icon;
              return (
                <div key={item.name} className="space-y-1">
                  <Link
                    href={item.href}
                    onClick={() => {
                      if (item.href === "/products") {
                        try {
                          sessionStorage.removeItem("pms_products_filter_state_v2");
                          sessionStorage.removeItem("pms_products_filter_state");
                        } catch (e) {}
                      }
                    }}
                    prefetch={true}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/25"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-slate-400"}`} />
                    {item.name}
                  </Link>

                  {/* Sales Submenu */}
                  {item.href === "/sales" && (pathname.startsWith("/sales") || pathname.startsWith("/quotations")) && (
                    <div className="pl-7 pr-1 py-1 space-y-1 border-l border-slate-800 ml-4 my-1">
                      <Link
                        href="/quotations"
                        className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          pathname.startsWith("/quotations")
                            ? "bg-indigo-950/80 text-indigo-300 font-semibold border border-indigo-800/60"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                        }`}
                      >
                        Quotations
                      </Link>
                      <Link
                        href="/sales/invoice"
                        className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          pathname.startsWith("/sales/invoice")
                            ? "bg-emerald-950/80 text-emerald-300 font-semibold border border-emerald-800/60"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                        }`}
                      >
                        Invoice
                      </Link>
                      <Link
                        href="/sales/packing-list"
                        className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          pathname.startsWith("/sales/packing-list")
                            ? "bg-teal-950/80 text-teal-300 font-semibold border border-teal-800/60"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                        }`}
                      >
                        Packing List
                      </Link>
                      <Link
                        href="/sales/handover"
                        className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          pathname.startsWith("/sales/handover")
                            ? "bg-amber-950/80 text-amber-300 font-semibold border border-amber-800/60"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                        }`}
                      >
                        Handover Letter
                      </Link>
                      <Link
                        href="/sales/manual-bill"
                        className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          pathname.startsWith("/sales/manual-bill")
                            ? "bg-cyan-950/80 text-cyan-300 font-semibold border border-cyan-800/60"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                        }`}
                      >
                        Manual Bill
                      </Link>
                    </div>
                  )}

                  {/* R&D Submenu */}
                  {item.href === "/rad" && (pathname.startsWith("/rad") || pathname.startsWith("/checklist")) && (
                    <div className="pl-7 pr-1 py-1 space-y-1 border-l border-slate-800 ml-4 my-1">
                      <Link
                        href="/rad/project-proposal"
                        className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          pathname.startsWith("/rad/project-proposal")
                            ? "bg-teal-950/80 text-teal-300 font-semibold border border-teal-800/60"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                        }`}
                      >
                        Project Proposals
                      </Link>
                      <Link
                        href="/rad/uni-quotation"
                        className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          pathname.startsWith("/rad/uni-quotation")
                            ? "bg-blue-950/80 text-blue-300 font-semibold border border-blue-800/60"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                        }`}
                      >
                        Uni Projects
                      </Link>
                      <Link
                        href="/rad/3d-print"
                        className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          pathname.startsWith("/rad/3d-print")
                            ? "bg-amber-950/80 text-amber-300 font-semibold border border-amber-800/60"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                        }`}
                      >
                        3D Print Quotations
                      </Link>
                      <Link
                        href="/rad/pcb"
                        className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          pathname.startsWith("/rad/pcb")
                            ? "bg-emerald-950/80 text-emerald-300 font-semibold border border-emerald-800/60"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                        }`}
                      >
                        PCB Fabrication Plans
                      </Link>
                      <Link
                        href="/rad/checklist"
                        className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          (pathname.startsWith("/rad/checklist") || pathname.startsWith("/checklist")) &&
                          !pathname.startsWith("/rad/handover") &&
                          !pathname.startsWith("/handover")
                            ? "bg-cyan-950/80 text-cyan-300 font-semibold border border-cyan-800/60"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                        }`}
                      >
                        QC Checklists
                      </Link>
                      <Link
                        href="/rad/handover"
                        className={`block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          pathname.startsWith("/rad/handover") || pathname.startsWith("/handover")
                            ? "bg-amber-950/80 text-amber-300 font-semibold border border-amber-800/60"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                        }`}
                      >
                        Handover Letters
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {isAdmin && adminNavigation.length > 0 && (
          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-amber-400/90 uppercase flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              Administration
            </div>
            <nav className="space-y-1">
              {adminNavigation.map((item) => {
                const isActive = pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    prefetch={true}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? "bg-amber-600 text-white shadow-lg shadow-amber-600/25"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-slate-400"}`} />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      {/* User Info & Logout */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/80">
        <div className="flex items-center justify-between gap-2 mb-3 px-1">
          <div className="overflow-hidden flex-1">
            <p className="text-sm font-medium text-white truncate">
              {session?.user?.name || "Authenticated User"}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                  role === "SUPERADMIN"
                    ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                    : role === "ADMIN"
                    ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                    : role === "SHOP"
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                    : "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                }`}
              >
                {role}
              </span>
              <span className="text-xs text-slate-400 truncate">
                @{(session?.user as any)?.username || "user"}
              </span>
            </div>
          </div>
          <ThemeToggle />
        </div>

        <button
          onClick={() => {
            clearOfflineAuthSession();
            signOut({ callbackUrl: "/login" });
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-300 hover:bg-rose-500/10 hover:text-rose-200 border border-rose-500/20 transition-all"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
