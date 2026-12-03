import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizePhone, PHONE_ERROR } from "@/lib/phone";
import { uploadToStorage } from "@/lib/supabase";
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/image";

export class ApiError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export async function parseVendorForm(req: Request, excludeId?: number) {
  const form = await req.formData();
  const name = (form.get("name") as string | null)?.trim();
  const phone = normalizePhone(form.get("phone") as string | null);
  const address = ((form.get("address") as string | null) ?? "").trim() || null;
  const photo = form.get("photo");

  if (!name) throw new ApiError("Name is required");
  if (!phone) throw new ApiError(PHONE_ERROR);

  const dup = await prisma.vendor.findFirst({
    where: { phone, ...(excludeId ? { id: { not: excludeId } } : {}) },
    select: { name: true },
  });
  if (dup) throw new ApiError(`Phone number already used by ${dup.name}`, 409);

  let photoUrl: string | undefined;
  if (photo instanceof File && photo.size > 0) {
    if (!ALLOWED_IMAGE_TYPES.includes(photo.type)) throw new ApiError("Photo must be JPG, PNG or WebP");
    if (photo.size > MAX_UPLOAD_BYTES) throw new ApiError("Photo too large (max 2 MB after compression)");
    photoUrl = await uploadToStorage(photo, "vendor");
  }
  const removePhoto = form.get("removePhoto") === "1";

  return { name, phone, address, photoUrl, removePhoto, form };
}

export function errorResponse(e: unknown) {
  if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
    return NextResponse.json({ error: "Phone number already in use" }, { status: 409 });
  }
  console.error(e);
  return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
}
