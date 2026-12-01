"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import Loading from "@/components/Loading";

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

type Vendor = {
  id: number;
  name: string;
  phone: string;
  address: string | null;
  outstanding: number;
  overdue: boolean;
  dueDate: string | null;
};

const FILTERS = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "CLEARED", label: "Cleared" },
];

export default function VendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const load = () =>
    fetch("/api/vendors")
      .then((r) => r.json())
      .then((d) => {
        setVendors(d);
        setLoading(false);
      });

  useEffect(() => {
    load();
  }, []);

  const totalPending = vendors.reduce((s, v) => s + v.outstanding, 0);

  const visible = vendors.filter((v) => {
    if (search && !v.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === "PENDING") return v.outstanding > 0;
    if (filter === "CLEARED") return v.outstanding <= 0;
    return true;
  });

  return (
    <div className="space-y-4 pb-28">
      <PageHeader title="Vendors" subtitle="Who you sell to, and who owes what" />

      <div className="-mt-3 space-y-4 px-4">
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search vendor or shop name"
        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5"
      />

      <div className="flex justify-end">
        <Link href="/vendors/statement" className="text-sm font-medium text-blue-700">
          All statements →
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <p className="text-xs text-gray-500">Total pending</p>
          <p className="text-2xl font-bold text-orange-600">₹{totalPending.toLocaleString("en-IN")}</p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <p className="text-xs text-gray-500">Vendors</p>
          <p className="text-2xl font-bold text-gray-900">{vendors.length}</p>
        </div>
      </div>

      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              filter === f.key ? "bg-blue-800 text-white" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Loading />
      ) : (
      <ul className="space-y-2">
        {visible.map((v) => (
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
                {v.outstanding > 0 ? (
                  <>
                    <p className="font-bold text-orange-600">₹{v.outstanding.toLocaleString("en-IN")}</p>
                    {v.overdue ? (
                      <span className="inline-block rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600">
                        Overdue
                      </span>
                    ) : v.dueDate ? (
                      <span className="inline-block rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-700">
                        Pays {new Date(v.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </span>
                    ) : null}
                  </>
                ) : (
                  <>
                    <p className="font-bold text-green-700">₹0</p>
                    <span className="inline-block rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-700">
                      Paid
                    </span>
                  </>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      )}

      {!loading && visible.length === 0 && <p className="text-center text-sm text-gray-400">No vendors in this view.</p>}
      </div>

      <div className="fixed bottom-16 left-0 right-0 z-30 border-t border-gray-200 bg-white p-4">
        <button
          onClick={() => setAdding(true)}
          className="w-full rounded-xl bg-blue-800 py-3.5 text-base font-semibold text-white active:bg-blue-900"
        >
          + Add Vendor
        </button>
      </div>

      {adding && (
        <VendorForm
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function VendorForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [openingBalance, setOpeningBalance] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/vendors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, address, openingBalance: parseFloat(openingBalance) || 0 }),
    });
    setSaving(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40">
      <form onSubmit={handleSubmit} className="w-full rounded-t-2xl bg-white p-5 space-y-4">
        <h2 className="text-lg font-bold text-gray-900">Add Vendor</h2>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Vendor Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Phone Number</label>
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Address (optional)</label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Opening balance already owed (₹, optional)</label>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            value={openingBalance}
            onChange={(e) => setOpeningBalance(e.target.value)}
            placeholder="0"
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
          />
          <p className="mt-1 text-xs text-gray-400">If this vendor already owes you money from before using this app.</p>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg bg-gray-100 py-3 font-medium text-gray-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-lg bg-blue-800 py-3 font-semibold text-white active:bg-blue-900 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
