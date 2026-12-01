"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import Loading from "@/components/Loading";

type Vendor = {
  id: number;
  name: string;
  phone: string;
  outstanding: number;
  overdue: boolean;
  dueDate: string | null;
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default function AllVendorsStatementPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetch("/api/vendors")
      .then((r) => r.json())
      .then((d) => {
        setVendors(d);
        setLoading(false);
      });
  }, []);

  const totalPending = vendors.reduce((s, v) => s + v.outstanding, 0);

  function statusFor(v: Vendor) {
    if (v.outstanding <= 0) return { label: "Paid", cls: "bg-green-50 text-green-700" };
    if (v.overdue) return { label: "Overdue", cls: "bg-red-50 text-red-600" };
    if (v.dueDate) {
      return {
        label: `Pays ${new Date(v.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`,
        cls: "bg-orange-50 text-orange-700",
      };
    }
    return { label: "Pending", cls: "bg-orange-50 text-orange-700" };
  }

  async function handleDownloadAll() {
    setGenerating(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const margin = 40;
      let y = margin;

      doc.setFontSize(16);
      doc.text("All Vendors Statement", margin, y);
      y += 20;
      doc.setFontSize(10);
      doc.text(`As of ${new Date().toLocaleDateString("en-IN")}`, margin, y);
      y += 14;
      doc.text(`Total pending: Rs.${totalPending.toLocaleString("en-IN")}`, margin, y);
      y += 24;

      doc.setFont("helvetica", "bold");
      doc.text("Vendor", margin, y);
      doc.text("Status", 320, y);
      doc.text("Amount", 555, y, { align: "right" });
      doc.setFont("helvetica", "normal");
      y += 10;
      doc.line(margin, y, 555, y);
      y += 16;

      for (const v of vendors) {
        const status = statusFor(v);
        doc.text(v.name, margin, y);
        doc.text(status.label, 320, y);
        doc.text(`Rs.${v.outstanding.toLocaleString("en-IN")}`, 555, y, { align: "right" });
        y += 20;
      }

      doc.save("all-vendors-statement.pdf");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-4 pb-6">
      <PageHeader title="All Vendors" subtitle="Statement across every vendor" />

      <div className="-mt-3 space-y-4 px-4">
        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <p className="text-xs text-gray-500">Total pending from all vendors</p>
          <p className="text-2xl font-bold text-orange-600">₹{totalPending.toLocaleString("en-IN")}</p>
        </div>

        {loading ? (
          <Loading />
        ) : (
        <ul className="space-y-2">
          {vendors.map((v) => {
            const status = statusFor(v);
            return (
              <li key={v.id}>
                <Link
                  href={`/vendors/${v.id}`}
                  className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-4"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">
                    {initials(v.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-gray-900">{v.name}</p>
                    <p className="text-sm text-gray-500">{v.phone}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`font-bold ${v.outstanding > 0 ? "text-orange-600" : "text-green-700"}`}>
                      ₹{v.outstanding.toLocaleString("en-IN")}
                    </p>
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${status.cls}`}>
                      {status.label}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
        )}

        {!loading && vendors.length === 0 && <p className="text-center text-sm text-gray-400">No vendors yet.</p>}

        <button
          onClick={handleDownloadAll}
          disabled={generating}
          className="w-full rounded-xl bg-blue-800 py-3.5 text-base font-semibold text-white disabled:opacity-50 active:bg-blue-900"
        >
          {generating ? "Preparing…" : "Download All (PDF)"}
        </button>
      </div>
    </div>
  );
}
