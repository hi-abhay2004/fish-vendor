"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import Loading from "@/components/Loading";

type ReportData = {
  totalSales: number;
  moneyReceived: number;
  billToReceive: number;
  bestSelling: { name: string; amount: number }[];
};

const RANGES = [
  { key: "today", label: "Today" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

export default function ReportsPage() {
  const [range, setRange] = useState("month");
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/reports?range=${range}`)
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      });
  }, [range]);

  const maxAmount = data?.bestSelling[0]?.amount || 1;

  async function handleDownload() {
    if (!data) return;
    setGenerating(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const margin = 40;
      let y = margin;

      doc.setFontSize(16);
      doc.text(`Report - ${RANGES.find((r) => r.key === range)?.label}`, margin, y);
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

      <div className="-mt-3 space-y-4 px-4">
        <div className="flex gap-2">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={`flex-1 rounded-full py-2 text-sm font-semibold ${
                range === r.key ? "bg-blue-800 text-white" : "bg-white text-gray-600 border border-gray-200"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {loading ? (
          <Loading />
        ) : (
        <>
        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <p className="text-xs text-gray-500">Total sales</p>
          <p className="text-2xl font-bold text-gray-900">₹{data?.totalSales.toLocaleString("en-IN") ?? "—"}</p>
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
                    <span className="font-medium text-gray-800">{f.name}</span>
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
        </>
        )}

        <button
          onClick={handleDownload}
          disabled={generating || !data}
          className="w-full rounded-xl bg-blue-800 py-3.5 text-base font-semibold text-white disabled:opacity-50 active:bg-blue-900"
        >
          {generating ? "Preparing…" : "Download Report"}
        </button>
      </div>
    </div>
  );
}
