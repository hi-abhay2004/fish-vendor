import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseVendorForm, errorResponse } from "@/lib/vendorForm";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const vendorId = parseInt(id, 10);
    const { name, phone, address, photoUrl, removePhoto } = await parseVendorForm(req, vendorId);
    const vendor = await prisma.vendor.update({
      where: { id: vendorId },
      data: { name, phone, address, ...(photoUrl ? { photoUrl } : removePhoto ? { photoUrl: null } : {}) },
    });
    return NextResponse.json(vendor);
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const vendorId = parseInt(id, 10);
  const body = await req.json();

  const data: { reminderNote?: string | null; reminderDate?: Date | null; isFavorite?: boolean } = {};
  if (typeof body.isFavorite === "boolean") data.isFavorite = body.isFavorite;
  if ("reminderNote" in body) data.reminderNote = body.reminderNote?.trim() || null;
  if ("reminderDate" in body) data.reminderDate = body.reminderDate ? new Date(body.reminderDate) : null;

  const vendor = await prisma.vendor.update({ where: { id: vendorId }, data });
  return NextResponse.json(vendor);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const vendorId = parseInt(id, 10);
  await prisma.vendor.update({ where: { id: vendorId }, data: { active: false } });
  return NextResponse.json({ ok: true });
}
