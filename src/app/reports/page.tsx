"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import Loading from "@/components/Loading";
import Avatar from "@/components/Avatar";

type ReportData = {
  totalSales: number;
  moneyReceived: number;
  billToReceive: number;
  salesCount: number;
  creditGiven: number;
  bestSelling: { name: string; amount: number; qty: number; unit: string }[];
  topVendors: { id: number; name: string; amount: number; count: number }[];
};
type VendorRow = {
  id: number;
  name: string;
  phone: string;
  photoUrl: string | null;
  isFavorite: boolean;
  sales: number;
  salesCount: number;
  received: number;
  outstanding: number;
};
type VendorDetail = {
  vendor: { id: number; name: string; phone: string; photoUrl: string | null };
  totalSales: number;
  salesCount: number;
  received: number;
  outstanding: number;
  fish: { name: string; qty: number; amount: number; unit: string }[];
  sales: { id: number; date: string; total: number; paid: number; due: number }[];
};

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const qtyLabel = (q: number, u: string) => `${q}${u === "KG" ? "kg" : "pc"}`;
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const RANGES = [
  { key: "today", label: "Today" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "custom", label: "Custom" },
];

export default function ReportsPage() {
  const [tab, setTab] = useState<"overall" | "vendors">("overall");
  const [range, setRange] = useState("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<ReportData | null>(null);
  const [rows, setRows] = useState<VendorRow[]>([]);
  const [detail, setDetail] = useState<VendorDetail | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [vSearch, setVSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const qs = `range=${range}${range === "custom" ? `&from=${from}&to=${to}` : ""}`;
  const badRange = range === "custom" && from > to;

  useEffect(() => {
    if (badRange) return;
    let cancelled = false;
    setLoading(true);
    const url =
      tab === "overall"
        ? `/api/reports?${qs}`
        : detailId
          ? `/api/reports/vendors/${detailId}?${qs}`
          : `/api/reports/vendors?${qs}`;
    fetch(url)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (tab === "overall") setData(d);
        else if (detailId) setDetail(d);
        else setRows(d);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, qs, detailId, badRange]);

  const maxAmount = data?.bestSelling[0]?.amount || 1;
  const vq = vSearch.trim().toLowerCase();
  const visibleRows = rows.filter((r) => !vq || r.name.toLowerCase().includes(vq));

  async function handleDownload() {
    if (!data) return;
    setGenerating(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const margin = 40;
      let y = margin;

      doc.setFontSize(16);
      doc.text(`Report - ${RANGES.find((r) => r.key === range)?.label}${range === "custom" ? ` (${from} to ${to})` : ""}`, margin, y);
      y += 24;
      doc.setFontSize(11);
      doc.text(`Total sales: Rs.${data.totalSales.toLocaleString("en-IN")}`, margin, y);
      y += 18;
      doc.text(`Money received: Rs.${data.moneyReceived.toLocaleString("en-IN")}`, margin, y);
      y += 18;
      doc.text(`Bill to receive: Rs.${data.billToReceive.toLocaleString("en-IN")}`, margin, y);
      y += 30;

      doc.setFont("helvetica", "bold");
      doc.text("Best selling fish", margin, y);
      doc.setFont("helvetica", "normal");
      y += 20;
      for (const f of data.bestSelling) {
        doc.text(f.name, margin, y);
        doc.text(`Rs.${f.amount.toLocaleString("en-IN")}`, 555, y, { align: "right" });
        y += 20;
      }

      doc.save(`report-${range}.pdf`);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-4 pb-6">
      <PageHeader title="Reports" subtitle="Sales performance at a glance" />

      <div className="mt-4 space-y-4 px-4">
        {!detailId && (
          <div className="flex rounded-xl bg-gray-100 p-1">
            {(["overall", "vendors"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold ${
                  tab === t ? "bg-white text-blue-800 shadow-sm" : "text-gray-500"
                }`}
              >
                {t === "overall" ? "Overall" : "By Vendor"}
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-1.5">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => {
                if (r.key === "custom" && !from) {
                  setFrom(todayStr());
                  setTo(todayStr());
                }
                setRange(r.key);
              }}
              className={`min-w-0 flex-1 rounded-full py-2 text-[13px] font-semibold ${
                range === r.key ? "bg-blue-800 text-white" : "bg-white text-gray-600 border border-gray-200"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {range === "custom" && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={from}
              max={to}
              onChange={(e) => setFrom(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm"
            />
            <span className="text-gray-400">to</span>
            <input
              type="date"
              value={to}
              min={from}
              onChange={(e) => setTo(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm"
            />
          </div>
        )}
        {badRange && <p className="text-sm text-red-600">From date must be on or before To date.</p>}

        {loading && !badRange ? (
          <Loading />
        ) : badRange ? null : tab === "vendors" ? (
          detailId ? (
            <VendorDetailView detail={detail} onBack={() => { setDetailId(null); setDetail(null); }} />
          ) : (
            <>
              <input
                value={vSearch}
                onChange={(e) => setVSearch(e.target.value)}
                placeholder="Search vendor"
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5"
              />
              <ul className="space-y-2">
                {visibleRows.map((r) => (
                  <li key={r.id}>
                    <button
                      onClick={() => { setDetail(null); setDetailId(r.id); }}
                      className="w-full rounded-xl border border-gray-100 bg-white p-3 text-left active:bg-blue-50"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar name={r.name} photoUrl={r.photoUrl} size={40} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-gray-900">{r.name}</p>
                          <p className="text-xs text-gray-500">
                            {r.salesCount} sale{r.salesCount === 1 ? "" : "s"} in period
                          </p>
                        </div>
                        <p className="font-bold text-gray-900">{inr(r.sales)}</p>
                      </div>
                      <div className="mt-2 flex justify-between border-t border-gray-100 pt-2 text-xs text-gray-500">
                        <span>Received <b className="text-green-700">{inr(r.received)}</b></span>
                        <span>Pending (total) <b className="text-orange-600">{inr(r.outstanding)}</b></span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
              {visibleRows.length === 0 && <p className="text-center text-sm text-gray-400">No vendors found.</p>}
            </>
          )
        ) : (
        <>
        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <p className="text-xs text-gray-500">Total sales</p>
          <p className="text-2xl font-bold text-gray-900">₹{data?.totalSales.toLocaleString("en-IN") ?? "—"}</p>
          <p className="text-xs text-gray-400">
            {data?.salesCount ?? 0} sale{data?.salesCount === 1 ? "" : "s"} · credit given {inr(data?.creditGiven ?? 0)}
          </p>
          <div className="mt-2 flex items-center justify-between border-t border-gray-100 pt-2 text-sm">
            <span className="text-gray-500">
              Money received <span className="font-semibold text-green-700">₹{data?.moneyReceived.toLocaleString("en-IN") ?? "—"}</span>
            </span>
            <span className="text-gray-500">
              Bill to receive <span className="font-semibold text-orange-600">₹{data?.billToReceive.toLocaleString("en-IN") ?? "—"}</span>
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <h2 className="mb-3 font-semibold text-gray-900">Best selling fish</h2>
          {!data || data.bestSelling.length === 0 ? (
            <p className="text-sm text-gray-400">No sales in this period yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.bestSelling.map((f) => (
                <li key={f.name}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-800">{f.name} <span className="text-xs text-gray-400">{qtyLabel(f.qty, f.unit)}</span></span>
                    <span className="font-semibold text-gray-900">₹{f.amount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{ width: `${Math.max(4, Math.round((f.amount / maxAmount) * 100))}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <h2 className="mb-3 font-semibold text-gray-900">Top vendors</h2>
          {!data || data.topVendors.length === 0 ? (
            <p className="text-sm text-gray-400">No sales in this period yet.</p>
          ) : (
            <ul className="space-y-2">
              {data.topVendors.map((v) => (
                <li key={v.id} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-800">
                    {v.name} <span className="text-xs text-gray-400">{v.count} sale{v.count === 1 ? "" : "s"}</span>
                  </span>
                  <span className="font-semibold text-gray-900">{inr(v.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        </>
        )}

        {tab === "overall" && <button
          onClick={handleDownload}
          disabled={generating || !data}
          className="w-full rounded-xl bg-blue-800 py-3.5 text-base font-semibold text-white disabled:opacity-50 active:bg-blue-900"
        >
          {generating ? "Preparing…" : "Download Report"}
        </button>}
      </div>
    </div>
  );
}

function VendorDetailView({ detail, onBack }: { detail: VendorDetail | null; onBack: () => void }) {
  if (!detail) return <Loading />;
  const maxF = detail.fish[0]?.amount || 1;
  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-sm font-medium text-blue-700">
        ← All vendors
      </button>
      <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
        <Avatar name={detail.vendor.name} photoUrl={detail.vendor.photoUrl} size={48} />
        <div>
          <p className="font-semibold text-gray-900">{detail.vendor.name}</p>
          <p className="text-sm text-gray-500">{detail.vendor.phone}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-gray-100 bg-white p-3">
          <p className="text-xs text-gray-500">Purchases ({detail.salesCount})</p>
          <p className="text-lg font-bold text-gray-900">{inr(detail.totalSales)}</p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-white p-3">
          <p className="text-xs text-gray-500">Paid in period</p>
          <p className="text-lg font-bold text-green-700">{inr(detail.received)}</p>
        </div>
        <div className="col-span-2 rounded-xl border border-gray-100 bg-white p-3">
          <p className="text-xs text-gray-500">Total pending balance</p>
          <p className="text-lg font-bold text-orange-600">{inr(detail.outstanding)}</p>
        </div>
      </div>

      <div className="rounded-xl border border-gray-100 bg-white p-4">
        <h2 className="mb-3 font-semibold text-gray-900">Fish bought</h2>
        {detail.fish.length === 0 ? (
          <p className="text-sm text-gray-400">No purchases in this period.</p>
        ) : (
          <ul className="space-y-3">
            {detail.fish.map((f) => (
              <li key={f.name}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-800">
                    {f.name} <span className="text-xs text-gray-400">{qtyLabel(f.qty, f.unit)}</span>
                  </span>
                  <span className="font-semibold text-gray-900">{inr(f.amount)}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.max(4, Math.round((f.amount / maxF) * 100))}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-gray-100 bg-white p-4">
        <h2 className="mb-3 font-semibold text-gray-900">Sales</h2>
        {detail.sales.length === 0 ? (
          <p className="text-sm text-gray-400">No sales in this period.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {detail.sales.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                <span className="text-gray-700">
                  #{s.id} · {new Date(s.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </span>
                <span className="text-right">
                  <span className="font-semibold text-gray-900">{inr(s.total)}</span>
                  {s.due > 0 && <span className="ml-2 text-xs font-medium text-orange-600">due {inr(s.due)}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
