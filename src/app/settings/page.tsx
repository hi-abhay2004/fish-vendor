"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import PageHeader from "@/components/PageHeader";
import Loading from "@/components/Loading";

type Settings = {
  shopName: string;
  upiId: string | null;
  qrImageUrl: string | null;
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [shopName, setShopName] = useState("");
  const [upiId, setUpiId] = useState("");
  const [qrImage, setQrImage] = useState<File | null>(null);
  const [qrPreview, setQrPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s: Settings) => {
        setSettings(s);
        setShopName(s.shopName);
        setUpiId(s.upiId ?? "");
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const form = new FormData();
    form.set("shopName", shopName);
    form.set("upiId", upiId);
    if (qrImage) form.set("qrImage", qrImage);

    const res = await fetch("/api/settings", { method: "PUT", body: form });
    const updated = await res.json();
    setSettings(updated);
    setQrImage(null);
    setQrPreview(null);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (!settings) return <Loading />;

  const qrToShow = qrPreview ?? settings.qrImageUrl;

  return (
    <div className="space-y-4 pb-2">
      <PageHeader title="Settings" subtitle="Shop details & UPI" />

      <form onSubmit={handleSave} className="-mt-3 space-y-4 px-4">
        <div className="rounded-xl border border-gray-100 bg-white p-4 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Shop Name</label>
            <input
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
              placeholder="e.g. Ramesh Fish Supply"
            />
            <p className="mt-1 text-xs text-gray-400">Shown on invoices and payment requests you send to vendors.</p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">UPI ID</label>
            <input
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
              placeholder="yourname@upi"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">UPI QR Code</label>
            {qrToShow ? (
              <div className="relative mb-2 h-40 w-40 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                <Image src={qrToShow} alt="UPI QR" fill sizes="160px" className="object-contain" />
              </div>
            ) : (
              <div className="mb-2 flex h-40 w-40 items-center justify-center rounded-lg border border-dashed border-gray-300 text-xs text-gray-400">
                No QR uploaded
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setQrImage(file);
                setQrPreview(file ? URL.createObjectURL(file) : null);
              }}
              className="w-full text-sm"
            />
            <p className="mt-1 text-xs text-gray-400">
              Your UPI ID and QR are sent along automatically with every invoice and payment reminder.
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-blue-800 py-3.5 text-base font-semibold text-white disabled:opacity-50 active:bg-blue-900"
        >
          {saving ? "Saving…" : saved ? "Saved" : "Save Settings"}
        </button>
      </form>
    </div>
  );
}
