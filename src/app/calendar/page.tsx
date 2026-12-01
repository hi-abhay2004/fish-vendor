"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import Loading from "@/components/Loading";

type DueEntry = {
  vendorId: number;
  vendorName: string;
  amount: number;
  dueDate: string;
  status: "OVERDUE" | "DUE_SOON" | "UPCOMING";
};

const STATUS_LABEL: Record<DueEntry["status"], string> = {
  OVERDUE: "Overdue",
  DUE_SOON: "Due soon",
  UPCOMING: "Promised",
};
const STATUS_CLASS: Record<DueEntry["status"], string> = {
  OVERDUE: "bg-red-50 text-red-600",
  DUE_SOON: "bg-orange-50 text-orange-700",
  UPCOMING: "bg-blue-50 text-blue-700",
};

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function CalendarPage() {
  const [cursor, setCursor] = useState<{ year: number; month: number } | null>(null);
  const [todayKey, setTodayKey] = useState("");
  const [dueByDate, setDueByDate] = useState<Record<string, number>>({});
  const [dueList, setDueList] = useState<DueEntry[]>([]);
  const [loadingDue, setLoadingDue] = useState(true);

  useEffect(() => {
    const now = new Date();
    setCursor({ year: now.getFullYear(), month: now.getMonth() });
    setTodayKey(now.toISOString().slice(0, 10));
    fetch("/api/calendar")
      .then((r) => r.json())
      .then((d) => {
        setDueByDate(d.dueByDate || {});
        setDueList(d.dueList || []);
        setLoadingDue(false);
      });
  }, []);

  const weeks = useMemo(() => {
    if (!cursor) return [];
    const first = new Date(cursor.year, cursor.month, 1);
    const startOffset = first.getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();

    const cells: ({ day: number; key: string } | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ day: d, key });
    }
    const rows: (typeof cells)[] = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
  }, [cursor]);

  if (!cursor) return <Loading />;

  return (
    <div className="space-y-4 pb-2">
      <PageHeader title="Calendar" subtitle="Credit due dates" />

      <div className="-mt-3 space-y-4 px-4">
        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <button
              onClick={() => setCursor((c) => (c ? { year: c.month === 0 ? c.year - 1 : c.year, month: (c.month + 11) % 12 } : c))}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600"
            >
              ‹
            </button>
            <p className="font-semibold text-gray-900">
              {MONTH_NAMES[cursor.month]} {cursor.year}
            </p>
            <button
              onClick={() => setCursor((c) => (c ? { year: c.month === 11 ? c.year + 1 : c.year, month: (c.month + 1) % 12 } : c))}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600"
            >
              ›
            </button>
          </div>

          <div className="grid grid-cols-7 gap-y-1 text-center text-xs text-gray-400">
            {WEEKDAYS.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          {weeks.map((row, i) => (
            <div key={i} className="grid grid-cols-7 gap-y-1 text-center">
              {row.map((cell, j) =>
                cell ? (
                  <div key={j} className="flex flex-col items-center py-1">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-sm ${
                        cell.key === todayKey ? "bg-blue-800 text-white font-semibold" : "text-gray-800"
                      }`}
                    >
                      {cell.day}
                    </span>
                    <span className={`mt-0.5 h-1.5 w-1.5 rounded-full ${dueByDate[cell.key] ? "bg-orange-500" : "bg-transparent"}`} />
                  </div>
                ) : (
                  <div key={j} />
                ),
              )}
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <h2 className="mb-2 font-semibold text-gray-900">Payment due dates</h2>
          {loadingDue ? (
            <Loading />
          ) : dueList.length === 0 ? (
            <p className="text-sm text-gray-400">No credit due dates set.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {dueList.map((d, i) => (
                <li key={i} className="flex items-center justify-between py-2.5">
                  <Link href={`/vendors/${d.vendorId}`} className="min-w-0 flex-1">
                    <p className="truncate font-medium text-gray-900">{d.vendorName}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(d.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </p>
                  </Link>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-orange-600">₹{d.amount.toLocaleString("en-IN")}</p>
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_CLASS[d.status]}`}>
                      {STATUS_LABEL[d.status]}
                    </span>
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
