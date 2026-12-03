"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import Loading from "@/components/Loading";
import Avatar from "@/components/Avatar";
import VendorForm from "@/components/VendorForm";

type Payment = { id: number; amount: number; method: string; paidAt: string };
type SaleItem = { id: number; quantity: number; unitPrice: number; subtotal: number; fish: { name: string; unit: string } };
type Sale = {
  id: number;
  totalAmount: number;
  outstanding: number;
  dueDate: string | null;
  createdAt: string;
  items: SaleItem[];
  payments: Payment[];
};
type Entry = { type: "opening" | "sale" | "payment"; date: string; label: string; amount: number; runningBalance: number };
type Vendor = {
  id: number;
  name: string;
  phone: string;
  address: string | null;
  photoUrl: string | null;
  isFavorite: boolean;
  reminderNote: string | null;
  reminderDate: string | null;
};
type LedgerData = {
  vendor: Vendor;
  sales: Sale[];
  entries: Entry[];
  totalOutstanding: number;
  totalBilled: number;
  totalReceived: number;
};

export default function VendorLedgerClient({ id }: { id: string }) {
  const [data, setData] = useState<LedgerData | null>(null);
  const [payingFor, setPayingFor] = useState<Sale | null>(null);
  const [editingReminder, setEditingReminder] = useState(false);
  const [editingVendor, setEditingVendor] = useState(false);
  const [showLedger, setShowLedger] = useState(false);

  const load = () => fetch(`/api/vendors/${id}/ledger`).then((r) => r.json()).then(setData);

  useEffect(() => {
    load();
  }, [id]);

  async function toggleFav() {
    if (!data) return;
    await fetch(`/api/vendors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFavorite: !data.vendor.isFavorite }),
    });
    load();
  }

  if (!data) return <Loading />;

  const now = new Date();

  async function handleShareStatement() {
    const lines = [
      `${data!.vendor.name} — Statement`,
      `Billed: ₹${data!.totalBilled.toLocaleString("en-IN")}`,
      `Received: ₹${data!.totalReceived.toLocaleString("en-IN")}`,
      `Balance: ₹${data!.totalOutstanding.toLocaleString("en-IN")}`,
    ];
    const text = lines.join("\n");
    if (navigator.share) {
      try {
        await navigator.share({ title: `${data!.vendor.name} — Statement`, text });
        return;
      } catch {
        // fall through
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  return (
    <div className="space-y-4 pb-2">
      <PageHeader title={data.vendor.name} subtitle={data.vendor.phone} />

      <div className="mt-4 space-y-4 px-4">
        <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
          <Avatar name={data.vendor.name} photoUrl={data.vendor.photoUrl} size={48} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-gray-900">{data.vendor.name}</p>
            <p className="truncate text-sm text-gray-500">{data.vendor.address || data.vendor.phone}</p>
          </div>
          <button
            onClick={toggleFav}
            aria-label={data.vendor.isFavorite ? "Unpin vendor" : "Pin vendor"}
            className="flex h-9 w-9 items-center justify-center"
          >
            <svg viewBox="0 0 24 24" className={`h-6 w-6 ${data.vendor.isFavorite ? "fill-amber-400 text-amber-400" : "fill-none text-gray-300"}`} stroke="currentColor" strokeWidth="1.8">
              <path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8L12 3Z" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            onClick={() => setEditingVendor(true)}
            className="rounded-lg bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700"
          >
            Edit
          </button>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <p className="text-xs text-gray-500">Total Outstanding</p>
          <p className="text-2xl font-bold text-orange-600">₹{data.totalOutstanding.toLocaleString("en-IN")}</p>
          <div className="mt-2 flex items-center justify-between border-t border-gray-100 pt-2 text-sm">
            <span className="text-gray-500">
              Billed <span className="font-medium text-gray-800">₹{data.totalBilled.toLocaleString("en-IN")}</span>
            </span>
            <span className="text-gray-500">
              Received <span className="font-medium text-green-700">₹{data.totalReceived.toLocaleString("en-IN")}</span>
            </span>
          </div>
        </div>

        {data.vendor.reminderNote || data.vendor.reminderDate ? (
          <button
            onClick={() => setEditingReminder(true)}
            className="flex w-full items-center justify-between rounded-xl bg-blue-50 p-4 text-left active:bg-blue-100"
          >
            <p className="text-sm text-blue-700">
              {data.vendor.reminderNote}
              {data.vendor.reminderDate &&
                ` · ${new Date(data.vendor.reminderDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}
            </p>
            <span className="shrink-0 text-sm font-medium text-blue-700">Edit</span>
          </button>
        ) : (
          <button
            onClick={() => setEditingReminder(true)}
            className="w-full rounded-xl border border-dashed border-blue-300 bg-blue-50/50 py-3 text-sm font-medium text-blue-700"
          >
            + Add reminder
          </button>
        )}

        <div className="flex gap-3">
          <button
            onClick={() => setShowLedger(true)}
            className="flex-1 rounded-xl border border-blue-800 py-3 text-sm font-semibold text-blue-800"
          >
            View Ledger
          </button>
          <button
            onClick={handleShareStatement}
            className="flex-1 rounded-xl bg-blue-800 py-3 text-sm font-semibold text-white active:bg-blue-900"
          >
            Share Statement
          </button>
        </div>

        <div className="space-y-3">
          {data.sales.map((sale) => {
            const overdue = sale.dueDate && new Date(sale.dueDate) < now && sale.outstanding > 0;
            const paid = sale.payments.reduce((s, p) => s + p.amount, 0);
            return (
              <div key={sale.id} className="rounded-xl border border-gray-100 bg-white p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    {new Date(sale.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                  <p className="font-semibold text-gray-900">₹{sale.totalAmount.toLocaleString("en-IN")}</p>
                </div>

                <ul className="mt-2 space-y-0.5">
                  {sale.items.map((it) => (
                    <li key={it.id} className="text-xs text-gray-600">
                      {it.fish.name} × {it.quantity}
                      {it.fish.unit === "KG" ? "kg" : "pc"} = ₹{it.subtotal}
                    </li>
                  ))}
                </ul>

                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="font-medium text-green-700">Paid ₹{paid.toLocaleString("en-IN")}</span>
                  {sale.outstanding > 0 ? (
                    <span className={`font-semibold ${overdue ? "text-red-600" : "text-orange-600"}`}>
                      Due ₹{sale.outstanding.toLocaleString("en-IN")}
                      {overdue ? " (overdue)" : ""}
                    </span>
                  ) : (
                    <span className="font-semibold text-green-600">Settled</span>
                  )}
                </div>

                <div className="mt-3 flex gap-2">
                  <Link
                    href={`/sale/${sale.id}/invoice`}
                    className="flex-1 rounded-lg bg-gray-100 py-2 text-center text-sm font-medium text-gray-700 active:bg-gray-200"
                  >
                    Invoice
                  </Link>
                  {sale.outstanding > 0 && (
                    <button
                      onClick={() => setPayingFor(sale)}
                      className="flex-1 rounded-lg bg-green-600 py-2 text-sm font-semibold text-white active:bg-green-700"
                    >
                      Record Payment
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {data.sales.length === 0 && <p className="text-center text-sm text-gray-400">No transactions yet.</p>}
        </div>
      </div>

      {payingFor && (
        <PaymentForm
          sale={payingFor}
          onClose={() => setPayingFor(null)}
          onSaved={() => {
            setPayingFor(null);
            load();
          }}
        />
      )}

      {editingVendor && (
        <VendorForm
          vendor={data.vendor}
          onClose={() => setEditingVendor(false)}
          onSaved={() => {
            setEditingVendor(false);
            load();
          }}
        />
      )}

      {editingReminder && (
        <ReminderForm
          vendorId={data.vendor.id}
          initialNote={data.vendor.reminderNote}
          initialDate={data.vendor.reminderDate}
          onClose={() => setEditingReminder(false)}
          onSaved={() => {
            setEditingReminder(false);
            load();
          }}
        />
      )}

      {showLedger && <LedgerSheet entries={data.entries} onClose={() => setShowLedger(false)} />}
    </div>
  );
}

function PaymentForm({ sale, onClose, onSaved }: { sale: Sale; onClose: () => void; onSaved: () => void }) {
  const [amount, setAmount] = useState(sale.outstanding.toString());
  const [method, setMethod] = useState<"CASH" | "UPI">("CASH");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch(`/api/sales/${sale.id}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: parseFloat(amount), method }),
    });
    if (!res.ok) {
      const body = await res.json();
      setError(body.error || "Failed to record payment");
      setSaving(false);
      return;
    }
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40">
      <form onSubmit={handleSubmit} className="w-full rounded-t-2xl bg-white p-5 space-y-4">
        <h2 className="text-lg font-bold text-gray-900">Record Payment</h2>
        <p className="text-sm text-gray-500">Outstanding: ₹{sale.outstanding.toLocaleString("en-IN")}</p>

        <input
          type="number"
          inputMode="decimal"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
        />

        <div className="flex gap-2">
          {(["CASH", "UPI"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`flex-1 rounded-lg py-2.5 text-sm font-medium ${
                method === m ? "bg-blue-800 text-white" : "bg-gray-100 text-gray-600"
              }`}
            >
              {m === "CASH" ? "Cash" : "UPI"}
            </button>
          ))}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-lg bg-gray-100 py-3 font-medium text-gray-700">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-lg bg-green-600 py-3 font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save Payment"}
          </button>
        </div>
      </form>
    </div>
  );
}

function ReminderForm({
  vendorId,
  initialNote,
  initialDate,
  onClose,
  onSaved,
}: {
  vendorId: number;
  initialNote: string | null;
  initialDate: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [note, setNote] = useState(initialNote ?? "");
  const [date, setDate] = useState(initialDate ? initialDate.slice(0, 10) : "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch(`/api/vendors/${vendorId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reminderNote: note, reminderDate: date || null }),
    });
    setSaving(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40">
      <form onSubmit={handleSubmit} className="w-full rounded-t-2xl bg-white p-5 space-y-4">
        <h2 className="text-lg font-bold text-gray-900">Add Reminder</h2>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Note</label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Will pay ₹20,000"
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-lg bg-gray-100 py-3 font-medium text-gray-700">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-lg bg-blue-800 py-3 font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

function LedgerSheet({ entries, onClose }: { entries: Entry[]; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={onClose}>
      <div
        className="max-h-[80vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 text-lg font-bold text-gray-900">Ledger</h2>
        {entries.length === 0 ? (
          <p className="text-sm text-gray-400">No entries yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {entries.map((e, i) => (
              <li key={i} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-medium text-gray-900">{e.label}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(e.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${e.amount >= 0 ? "text-gray-900" : "text-green-700"}`}>
                    {e.amount >= 0 ? "+" : ""}
                    {e.amount < 0 ? "-" : ""}₹{Math.abs(e.amount).toLocaleString("en-IN")}
                  </p>
                  <p className="text-xs text-gray-400">Bal ₹{e.runningBalance.toLocaleString("en-IN")}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
