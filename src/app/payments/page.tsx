"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import PageHeader from "@/components/PageHeader";
import Loading from "@/components/Loading";

type RecentPayment = {
  id: number;
  amount: number;
  method: string;
  paidAt: string;
  vendorName: string;
  vendorId: number;
};
type PendingPayment = {
  vendorId: number;
  vendorName: string;
  phone: string;
  amount: number;
  dueDate: string | null;
  overdue: boolean;
};
type Settings = { shopName: string; upiId: string | null; qrImageUrl: string | null };

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default function PaymentsPage() {
  const [tab, setTab] = useState<"RECEIVED" | "PENDING">("RECEIVED");
  const [receivedThisMonth, setReceivedThisMonth] = useState(0);
  const [recent, setRecent] = useState<RecentPayment[]>([]);
  const [pending, setPending] = useState<PendingPayment[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [showCollect, setShowCollect] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/payments")
        .then((r) => r.json())
        .then((d) => {
          setReceivedThisMonth(d.receivedThisMonth);
          setRecent(d.recent);
        }),
      fetch("/api/dashboard")
        .then((r) => r.json())
        .then((d) => setPending(d.pendingPayments || [])),
      fetch("/api/settings").then((r) => r.json()).then(setSettings),
    ]).then(() => setLoading(false));
  }, []);

  const totalPending = pending.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-4 pb-2">
      <PageHeader title="Payments" subtitle="What's come in, what's still due" />

      <div className="-mt-3 space-y-4 px-4">
        <div className="flex gap-2">
          <button
            onClick={() => setTab("RECEIVED")}
            className={`flex-1 rounded-full py-2 text-sm font-semibold ${
              tab === "RECEIVED" ? "bg-blue-800 text-white" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            Received
          </button>
          <button
            onClick={() => setTab("PENDING")}
            className={`flex-1 rounded-full py-2 text-sm font-semibold ${
              tab === "PENDING" ? "bg-blue-800 text-white" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            Pending
          </button>
        </div>

        {loading ? (
          <Loading />
        ) : tab === "RECEIVED" ? (
          <>
            <div className="rounded-xl border border-gray-100 bg-white p-4">
              <p className="text-xs text-gray-500">Received this month</p>
              <p className="text-2xl font-bold text-green-700">₹{receivedThisMonth.toLocaleString("en-IN")}</p>
            </div>

            <button
              onClick={() => setShowCollect(true)}
              className="w-full rounded-xl bg-blue-800 py-3 text-sm font-semibold text-white active:bg-blue-900"
            >
              Collect via UPI
            </button>

            <div className="rounded-xl border border-gray-100 bg-white p-4">
              <h2 className="mb-2 font-semibold text-gray-900">Recent payments</h2>
              {recent.length === 0 ? (
                <p className="text-sm text-gray-400">No payments recorded yet.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {recent.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 py-2.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">
                        {initials(p.vendorName)}
                      </span>
                      <Link href={`/vendors/${p.vendorId}`} className="min-w-0 flex-1">
                        <p className="truncate font-medium text-gray-900">{p.vendorName}</p>
                        <p className="text-xs text-gray-500">
                          {p.method === "UPI" ? "UPI" : "Cash"} ·{" "}
                          {new Date(p.paidAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                        </p>
                      </Link>
                      <div className="shrink-0 text-right">
                        <p className="font-bold text-green-700">+₹{p.amount.toLocaleString("en-IN")}</p>
                        <span className="inline-block rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-700">
                          Received
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="rounded-xl border border-gray-100 bg-white p-4">
              <p className="text-xs text-gray-500">Total pending</p>
              <p className="text-2xl font-bold text-orange-600">₹{totalPending.toLocaleString("en-IN")}</p>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-4">
              {pending.length === 0 ? (
                <p className="text-sm text-gray-400">No pending payments.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {pending.map((p) => (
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
          </>
        )}
      </div>

      {showCollect && settings && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={() => setShowCollect(false)}>
          <div className="w-full rounded-t-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-3 text-lg font-bold text-gray-900">Collect via UPI</h2>
            {settings.qrImageUrl ? (
              <div className="relative mx-auto mb-3 h-48 w-48 overflow-hidden rounded-lg bg-gray-50">
                <Image src={settings.qrImageUrl} alt="UPI QR" fill sizes="192px" className="object-contain" />
              </div>
            ) : (
              <p className="mb-3 text-center text-sm text-gray-400">No QR uploaded yet. Add one in Settings.</p>
            )}
            {settings.upiId ? (
              <p className="text-center text-base font-semibold text-blue-800">{settings.upiId}</p>
            ) : (
              <p className="text-center text-sm text-gray-400">No UPI ID set. Add one in Settings.</p>
            )}
            <button
              onClick={() => setShowCollect(false)}
              className="mt-4 w-full rounded-xl bg-gray-100 py-3 font-medium text-gray-700"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
