"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import Loading from "@/components/Loading";

type Vendor = { id: number; name: string; phone: string; outstanding: number };
type Category = "SEA" | "RIVER" | "PRAWNS_CRAB";
type Fish = {
  id: number;
  name: string;
  imageUrl: string | null;
  price: number;
  unit: "KG" | "PIECE";
  category: Category;
};
type CartItem = { fish: Fish; quantity: number };

const FILTERS: { key: string; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "SEA", label: "Sea" },
  { key: "RIVER", label: "River" },
  { key: "PRAWNS_CRAB", label: "Prawns & Crab" },
];

export default function NewSalePage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [fishList, setFishList] = useState<Fish[]>([]);
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [pickingVendor, setPickingVendor] = useState(false);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const [paidAmount, setPaidAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "UPI">("CASH");
  const [dueDate, setDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/vendors")
        .then((r) => r.json())
        .then((v: Vendor[]) => {
          setVendors(v);
          if (v.length > 0) setVendor((cur) => cur ?? v[0]);
        }),
      fetch("/api/fish").then((r) => r.json()).then(setFishList),
    ]).then(() => setLoading(false));
    const d = new Date();
    d.setDate(d.getDate() + 7);
    setDueDate(d.toISOString().slice(0, 10));
  }, []);

  const cartItems: CartItem[] = useMemo(
    () =>
      fishList
        .filter((f) => cart[f.id] > 0)
        .map((f) => ({ fish: f, quantity: cart[f.id] })),
    [fishList, cart],
  );

  const total = useMemo(
    () => Math.round(cartItems.reduce((s, c) => s + c.quantity * c.fish.price, 0) * 100) / 100,
    [cartItems],
  );
  const credit = useMemo(
    () => Math.max(0, Math.round((total - (parseFloat(paidAmount) || 0)) * 100) / 100),
    [total, paidAmount],
  );

  function setQty(fishId: number, qty: number) {
    setCart((prev) => ({ ...prev, [fishId]: Math.max(0, qty) }));
  }

  const visibleFish = fishList.filter((f) => {
    if (filter !== "ALL" && f.category !== filter) return false;
    if (search && !f.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  async function handleSubmit() {
    if (!vendor || cartItems.length === 0) return;
    setSubmitting(true);
    const res = await fetch("/api/sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vendorId: vendor.id,
        items: cartItems.map((c) => ({ fishId: c.fish.id, quantity: c.quantity, unitPrice: c.fish.price })),
        paidAmount: parseFloat(paidAmount) || 0,
        paymentMethod,
        dueDate: credit > 0 ? dueDate : null,
      }),
    });
    if (res.ok) {
      const sale = await res.json();
      router.push(`/sale/${sale.id}/invoice`);
    } else {
      setSubmitting(false);
      alert("Failed to save sale");
    }
  }

  if (step === 2) {
    return (
      <div className="space-y-4 pb-2">
        <PageHeader title="Payment" subtitle={vendor?.name} />
        <div className="-mt-3 space-y-4 px-4">
        <button onClick={() => setStep(1)} className="text-sm font-medium text-blue-700">
          ← Back
        </button>

        <div className="rounded-xl border border-gray-100 bg-white p-4">
          <p className="text-sm text-gray-500">Vendor</p>
          <p className="font-semibold text-gray-900">{vendor?.name}</p>
          <div className="mt-2 flex items-center justify-between border-t border-gray-100 pt-2">
            <span className="text-gray-700">Total Amount</span>
            <span className="text-xl font-bold text-gray-900">₹{total.toLocaleString("en-IN")}</span>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Amount Paid Now (₹)</label>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            value={paidAmount}
            onChange={(e) => setPaidAmount(e.target.value)}
            placeholder="0"
            className="w-full rounded-lg border border-gray-300 px-3 py-3 text-lg"
          />
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => setPaidAmount(total.toString())}
              className="rounded-md bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700"
            >
              Full Payment
            </button>
            <button
              onClick={() => setPaidAmount("0")}
              className="rounded-md bg-orange-50 px-3 py-1.5 text-xs font-medium text-orange-700"
            >
              All Credit
            </button>
          </div>
        </div>

        {(parseFloat(paidAmount) || 0) > 0 && (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Paid Via</label>
            <div className="flex gap-2">
              {(["CASH", "UPI"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`flex-1 rounded-lg py-2.5 text-sm font-medium ${
                    paymentMethod === m ? "bg-blue-800 text-white" : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {m === "CASH" ? "Cash" : "UPI"}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-xl bg-gray-100 p-4">
          <div className="flex items-center justify-between">
            <span className="text-gray-700">Credit (Due)</span>
            <span className={`text-lg font-bold ${credit > 0 ? "text-orange-600" : "text-green-600"}`}>
              ₹{credit.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {credit > 0 && (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Credit Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
            />
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full rounded-xl bg-blue-800 py-4 text-lg font-semibold text-white disabled:opacity-50 active:bg-blue-900"
        >
          {submitting ? "Saving…" : "Complete Sale"}
        </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-28">
      <PageHeader title="New Sale" subtitle="Pick a vendor, then fish & quantity" />
      <div className="-mt-3 space-y-3 px-4">
        <button
          onClick={() => setPickingVendor(true)}
          className="flex w-full items-center justify-between rounded-xl border border-gray-100 bg-white p-3"
        >
          <div className="text-left">
            <p className="text-xs text-gray-500">Vendor</p>
            <p className="font-semibold text-gray-900">{vendor?.name ?? "Select vendor"}</p>
          </div>
          <span className="text-sm font-medium text-blue-600">Change</span>
        </button>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search fish"
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
        />

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium ${
                filter === f.key ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : (
      <div className="space-y-2 px-4">
        {visibleFish.map((f) => {
          const qty = cart[f.id] || 0;
          const step = f.unit === "KG" ? 0.5 : 1;
          return (
            <div
              key={f.id}
              className={`flex items-center gap-3 rounded-xl border bg-white p-3 ${
                qty > 0 ? "border-blue-400" : "border-gray-200"
              }`}
            >
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                {f.imageUrl ? (
                  <Image src={f.imageUrl} alt={f.name} fill sizes="48px" className="object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-gray-900">{f.name}</p>
                <p className="text-xs text-gray-500">
                  ₹{f.price}/{f.unit === "KG" ? "kg" : "pc"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  onClick={() => setQty(f.id, qty - step)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-lg font-bold text-gray-600"
                >
                  −
                </button>
                <span className="w-12 text-center text-sm font-semibold text-gray-900">
                  {qty > 0 ? `${qty}${f.unit === "KG" ? "kg" : "pc"}` : "0"}
                </span>
                <button
                  onClick={() => setQty(f.id, qty + step)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-lg font-bold text-blue-600"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
        {visibleFish.length === 0 && <p className="text-center text-sm text-gray-400">No fish found.</p>}
      </div>
      )}

      {cartItems.length > 0 && (
        <div className="fixed bottom-16 left-0 right-0 z-30 border-t border-gray-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">
                {cartItems.length} item{cartItems.length > 1 ? "s" : ""}
              </p>
              <p className="text-lg font-bold text-gray-900">₹{total.toLocaleString("en-IN")}</p>
            </div>
            <button
              onClick={() => setStep(2)}
              className="rounded-xl bg-blue-800 px-6 py-3 font-semibold text-white active:bg-blue-900"
            >
              Review &amp; Invoice
            </button>
          </div>
        </div>
      )}

      {pickingVendor && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={() => setPickingVendor(false)}>
          <div
            className="max-h-[70vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-3 text-lg font-bold text-gray-900">Select Vendor</h2>
            <div className="space-y-2">
              {vendors.map((v) => (
                <button
                  key={v.id}
                  onClick={() => {
                    setVendor(v);
                    setPickingVendor(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border p-3 text-left ${
                    vendor?.id === v.id ? "border-blue-500 bg-blue-50" : "border-gray-200 bg-white"
                  }`}
                >
                  <div>
                    <p className="font-semibold text-gray-900">{v.name}</p>
                    <p className="text-sm text-gray-500">{v.phone}</p>
                  </div>
                  {v.outstanding > 0 && <p className="text-sm font-medium text-red-600">₹{v.outstanding}</p>}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
