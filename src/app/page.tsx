"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import Loading from "@/components/Loading";

type PendingPayment = {
  vendorId: number;
  vendorName: string;
  phone: string;
  amount: number;
  dueDate: string | null;
  overdue: boolean;
};

type DashboardData = {
  todayTotal: number;
  todayCount: number;
  totalOutstanding: number;
  pendingPayments: PendingPayment[];
  lowStockCount: number;
  lowStock: { id: number; name: string; stockQty: number }[];
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [shopName, setShopName] = useState("Fish Distributor");
  const [today, setToday] = useState("");

  useEffect(() => {
    fetch("/api/dashboard").then((r) => r.json()).then(setData);
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s) => setShopName(s.shopName || "Fish Distributor"));
    setToday(new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }));
  }, []);

  const soonestDue = data?.pendingPayments.find((p) => !p.overdue && p.dueDate);

  return (
    <div className="space-y-4 pb-2">
      <PageHeader title={shopName} subtitle={`Today · ${today}`} settingsLink />

      <div className="-mt-3 space-y-4 px-4">
        <div className="rounded-2xl bg-gradient-to-br from-blue-700 to-blue-900 p-5 text-white shadow-lg shadow-blue-900/20">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-blue-100">Today&apos;s Sales</p>
              <p className="text-3xl font-bold">₹{data?.todayTotal?.toLocaleString("en-IN") ?? "—"}</p>
              <p className="mt-0.5 text-xs text-blue-100">{data?.todayCount ?? 0} sales today</p>
            </div>
            <BarsIcon />
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-white/20 pt-3">
            <p className="text-xs text-blue-100">Credit Outstanding</p>
            <p className="font-semibold">₹{data?.totalOutstanding?.toLocaleString("en-IN") ?? "—"}</p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <Link href="/sale/new" className="flex flex-col items-center gap-1.5 rounded-xl border border-gray-100 bg-white py-3 active:bg-blue-50/60">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50">
              <PlusIcon />
            </span>
            <span className="text-[11px] font-medium text-gray-700">New Sale</span>
          </Link>
          <Link href="/payments" className="flex flex-col items-center gap-1.5 rounded-xl border border-gray-100 bg-white py-3 active:bg-blue-50/60">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50">
              <CardIcon />
            </span>
            <span className="text-[11px] font-medium text-gray-700">Payments</span>
          </Link>
          <Link href="/vendors" className="flex flex-col items-center gap-1.5 rounded-xl border border-gray-100 bg-white py-3 active:bg-blue-50/60">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50">
              <PeopleIcon />
            </span>
            <span className="text-[11px] font-medium text-gray-700">Vendors</span>
          </Link>
          <Link href="/inventory" className="flex flex-col items-center gap-1.5 rounded-xl border border-gray-100 bg-white py-3 active:bg-blue-50/60">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50">
              <BoxIcon />
            </span>
            <span className="text-[11px] font-medium text-gray-700">Inventory</span>
          </Link>
        </div>

        {data && data.lowStockCount > 0 && (
          <Link href="/inventory" className="flex items-center justify-between rounded-xl bg-orange-50 p-4 active:bg-orange-100">
            <div>
              <p className="text-sm font-semibold text-orange-700">
                {data.lowStockCount} fish item{data.lowStockCount > 1 ? "s" : ""} running low
              </p>
              <p className="text-xs text-orange-600">{data.lowStock.map((f) => f.name).join(", ")}</p>
            </div>
            <span className="shrink-0 text-sm font-medium text-orange-700 underline">View</span>
          </Link>
        )}

        {soonestDue && (
          <Link href={`/vendors/${soonestDue.vendorId}`} className="flex items-center gap-3 rounded-xl bg-blue-50 p-4 active:bg-blue-100">
            <BellIcon />
            <p className="flex-1 text-sm text-blue-700">
              <span className="font-semibold">{soonestDue.vendorName}</span> pays ₹
              {soonestDue.amount.toLocaleString("en-IN")} ·{" "}
              {new Date(soonestDue.dueDate!).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
            </p>
            <span className="shrink-0 text-sm font-medium text-blue-700 underline">View</span>
          </Link>
        )}

        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Pending Payments</h2>
            <Link href="/vendors" className="text-sm text-blue-600">
              See all
            </Link>
          </div>
          {!data ? (
            <Loading />
          ) : data.pendingPayments.length === 0 ? (
            <p className="text-sm text-gray-400">No pending payments.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {data.pendingPayments.slice(0, 5).map((p) => (
                <li key={p.vendorId} className="flex items-center gap-3 py-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">
                    {initials(p.vendorName)}
                  </span>
                  <Link href={`/vendors/${p.vendorId}`} className="min-w-0 flex-1">
                    <p className="truncate font-medium text-gray-900">{p.vendorName}</p>
                    <p className="text-xs text-gray-500">{p.phone}</p>
                  </Link>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-orange-600">₹{p.amount.toLocaleString("en-IN")}</p>
                    {p.overdue ? (
                      <span className="inline-block rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600">
                        Overdue
                      </span>
                    ) : p.dueDate ? (
                      <span className="inline-block rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-700">
                        Pays {new Date(p.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function BarsIcon() {
  return (
    <div className="flex items-end gap-0.5 opacity-80">
      {[6, 10, 14, 9, 16].map((h, i) => (
        <div key={i} className="w-1.5 rounded-sm bg-white" style={{ height: `${h}px` }} />
      ))}
    </div>
  );
}
function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 text-blue-700">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" strokeLinecap="round" />
    </svg>
  );
}
function CardIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 text-blue-700">
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 10h18" />
    </svg>
  );
}
function PeopleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 text-blue-700">
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" strokeLinecap="round" />
      <circle cx="17" cy="9" r="2.3" />
      <path d="M15.5 14.2c2.3.4 4.5 2.3 4.5 5.8" strokeLinecap="round" />
    </svg>
  );
}
function BoxIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 text-blue-700">
      <path d="M3 8l9-4 9 4-9 4-9-4Z" strokeLinejoin="round" />
      <path d="M3 8v8l9 4 9-4V8" strokeLinejoin="round" />
      <path d="M12 12v8" />
    </svg>
  );
}
function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 shrink-0 text-blue-700">
      <path d="M6 10a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10Z" strokeLinejoin="round" />
      <path d="M10 18a2 2 0 0 0 4 0" />
    </svg>
  );
}
