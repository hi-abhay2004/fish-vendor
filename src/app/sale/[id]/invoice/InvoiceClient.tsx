"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import PageHeader from "@/components/PageHeader";
import Loading from "@/components/Loading";

type SaleItem = { id: number; quantity: number; unitPrice: number; subtotal: number; fish: { name: string; unit: string } };
type Payment = { id: number; amount: number; method: string; paidAt: string };
type SaleDetail = {
  id: number;
  createdAt: string;
  totalAmount: number;
  balance: number;
  vendor: { name: string; phone: string };
  items: SaleItem[];
  payments: Payment[];
  settings: { shopName: string; upiId: string | null; qrImageUrl: string | null };
};

export default function InvoiceClient({ id }: { id: string }) {
  const [sale, setSale] = useState<SaleDetail | null>(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetch(`/api/sales/${id}`)
      .then((r) => r.json())
      .then(setSale);
  }, [id]);

  if (!sale) return <Loading />;

  const paidSoFar = sale.payments.reduce((s, p) => s + p.amount, 0);
  const status = sale.balance <= 0 ? "Paid" : paidSoFar > 0 ? "Part paid" : "Unpaid";
  const statusColor =
    status === "Paid" ? "bg-green-50 text-green-700" : status === "Part paid" ? "bg-orange-50 text-orange-700" : "bg-red-50 text-red-600";
  const invoiceDate = new Date(sale.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  async function handleDownloadPdf() {
    setGenerating(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const margin = 40;
      let y = margin;

      doc.setFontSize(18);
      doc.text(sale!.settings.shopName, margin, y);
      y += 18;
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Invoice #INV-${sale!.id}  -  ${invoiceDate}`, margin, y);
      y += 16;
      doc.text(`Bill to: ${sale!.vendor.name}  -  ${sale!.vendor.phone}`, margin, y);
      y += 24;

      doc.setTextColor(0);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("Item", margin, y);
      doc.text("Qty", 300, y);
      doc.text("Amount", 460, y, { align: "right" });
      doc.setFont("helvetica", "normal");
      y += 10;
      doc.line(margin, y, 555, y);
      y += 16;

      for (const it of sale!.items) {
        doc.text(it.fish.name, margin, y);
        doc.text(`${it.quantity}${it.fish.unit === "KG" ? "kg" : "pc"} x Rs.${it.unitPrice}`, 300, y);
        doc.text(`Rs.${it.subtotal.toLocaleString("en-IN")}`, 555, y, { align: "right" });
        y += 20;
      }

      y += 6;
      doc.line(margin, y, 555, y);
      y += 20;

      doc.setFont("helvetica", "bold");
      doc.text("Total", margin, y);
      doc.text(`Rs.${sale!.totalAmount.toLocaleString("en-IN")}`, 555, y, { align: "right" });
      y += 20;
      doc.setFont("helvetica", "normal");
      doc.text("Paid", margin, y);
      doc.text(`Rs.${paidSoFar.toLocaleString("en-IN")}`, 555, y, { align: "right" });
      y += 20;
      doc.setFont("helvetica", "bold");
      doc.text("Balance pending", margin, y);
      doc.text(`Rs.${Math.max(0, sale!.balance).toLocaleString("en-IN")}`, 555, y, { align: "right" });
      y += 30;

      if (sale!.balance > 0 && sale!.settings.upiId) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text(`Pay via UPI: ${sale!.settings.upiId}`, margin, y);
        y += 14;
      }

      doc.save(`invoice-${sale!.id}.pdf`);
    } finally {
      setGenerating(false);
    }
  }

  async function handleShare() {
    const text = `${sale!.settings.shopName} — Invoice #INV-${sale!.id}\nBill to: ${sale!.vendor.name}\nTotal: ₹${sale!.totalAmount.toLocaleString("en-IN")}\nPaid: ₹${paidSoFar.toLocaleString("en-IN")}\nBalance pending: ₹${Math.max(0, sale!.balance).toLocaleString("en-IN")}${sale!.balance > 0 && sale!.settings.upiId ? `\nPay via UPI: ${sale!.settings.upiId}` : ""}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: `Invoice #INV-${sale!.id}`, text });
        return;
      } catch {
        // fall through to WhatsApp link
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  return (
    <div className="space-y-4 pb-6">
      <PageHeader title="Invoice" subtitle={`#INV-${sale.id} · ${invoiceDate}`} />

      <div className="-mt-3 space-y-4 px-4">
        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <div className="flex items-start justify-between">
            <p className="font-bold text-gray-900">{sale.settings.shopName}</p>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusColor}`}>{status}</span>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            Invoice #INV-{sale.id} · {invoiceDate}
          </p>
          <p className="text-xs text-gray-500">
            Bill to <span className="font-medium text-gray-700">{sale.vendor.name}</span> · {sale.vendor.phone}
          </p>

          <ul className="mt-3 divide-y divide-gray-100 border-t border-gray-100">
            {sale.items.map((it) => (
              <li key={it.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-medium text-gray-900">{it.fish.name}</p>
                  <p className="text-xs text-gray-500">
                    {it.quantity}
                    {it.fish.unit === "KG" ? "kg" : "pc"} × ₹{it.unitPrice}
                  </p>
                </div>
                <p className="text-sm font-semibold text-gray-900">₹{it.subtotal.toLocaleString("en-IN")}</p>
              </li>
            ))}
          </ul>

          <div className="mt-3 space-y-1.5 border-t border-gray-100 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Total</span>
              <span className="font-bold text-gray-900">₹{sale.totalAmount.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Paid</span>
              <span className="font-semibold text-green-700">₹{paidSoFar.toLocaleString("en-IN")}</span>
            </div>
            {sale.balance > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Balance pending</span>
                <span className="font-bold text-orange-600">₹{sale.balance.toLocaleString("en-IN")}</span>
              </div>
            )}
          </div>

          {sale.balance > 0 && (sale.settings.upiId || sale.settings.qrImageUrl) && (
            <div className="mt-3 flex items-center gap-3 rounded-lg bg-blue-50 p-3">
              {sale.settings.qrImageUrl && (
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded bg-white">
                  <Image src={sale.settings.qrImageUrl} alt="UPI QR" fill sizes="64px" className="object-contain" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs text-blue-700">Pay via UPI</p>
                {sale.settings.upiId && <p className="truncate text-sm font-semibold text-blue-800">{sale.settings.upiId}</p>}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleDownloadPdf}
            disabled={generating}
            className="flex-1 rounded-xl border border-blue-800 py-3 text-sm font-semibold text-blue-800 disabled:opacity-50"
          >
            {generating ? "Preparing…" : "Download PDF"}
          </button>
          <button
            onClick={handleShare}
            className="flex-1 rounded-xl bg-blue-800 py-3 text-sm font-semibold text-white active:bg-blue-900"
          >
            Share on WhatsApp
          </button>
        </div>
      </div>
    </div>
  );
}
