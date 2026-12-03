"use client";

import { useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import { compressImage } from "@/lib/image";

export type VendorFormValue = {
  id: number;
  name: string;
  phone: string;
  address: string | null;
  photoUrl: string | null;
};

export default function VendorForm({
  vendor,
  onClose,
  onSaved,
}: {
  vendor?: VendorFormValue;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = !!vendor;
  const [name, setName] = useState(vendor?.name ?? "");
  const [phone, setPhone] = useState(vendor?.phone ?? "");
  const [address, setAddress] = useState(vendor?.address ?? "");
  const [openingBalance, setOpeningBalance] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(vendor?.photoUrl ?? null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handlePick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setError("");
    try {
      const compressed = await compressImage(f);
      setPhoto(compressed);
      setRemovePhoto(false);
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
      setPreview(URL.createObjectURL(compressed));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid image");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setError("Enter a valid 10-digit mobile number");
      return;
    }
    setSaving(true);
    const fd = new FormData();
    fd.set("name", name);
    fd.set("phone", phone);
    fd.set("address", address);
    if (!editing) fd.set("openingBalance", openingBalance);
    if (photo) fd.set("photo", photo);
    if (removePhoto) fd.set("removePhoto", "1");
    try {
      const res = await fetch(editing ? `/api/vendors/${vendor!.id}` : "/api/vendors", {
        method: editing ? "PUT" : "POST",
        body: fd,
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "Failed to save vendor");
        setSaving(false);
        return;
      }
      onSaved();
    } catch {
      setError("Network error. Try again.");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40">
      <form
        onSubmit={handleSubmit}
        className="max-h-[92vh] w-full space-y-4 overflow-y-auto rounded-t-2xl bg-white p-5"
      >
        <h2 className="text-lg font-bold text-gray-900">{editing ? "Edit Vendor" : "Add Vendor"}</h2>

        <div className="flex items-center gap-4">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Preview" className="h-16 w-16 rounded-full object-cover" />
          ) : (
            <Avatar name={name || "?"} size={64} />
          )}
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="rounded-lg bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700"
            >
              {preview ? "Change photo" : "Add photo"}
            </button>
            {preview && (
              <button
                type="button"
                onClick={() => {
                  setPhoto(null);
                  setPreview(null);
                  setRemovePhoto(true);
                }}
                className="text-left text-xs font-medium text-red-600"
              >
                Remove photo
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePick}
            className="hidden"
          />
        </div>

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
            placeholder="10-digit mobile"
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

        {!editing && (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Opening balance already owed (₹, optional)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              placeholder="0"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
            />
            <p className="mt-1 text-xs text-gray-400">
              If this vendor already owes you money from before using this app.
            </p>
          </div>
        )}

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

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
