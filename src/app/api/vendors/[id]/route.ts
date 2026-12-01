import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const vendorId = parseInt(id, 10);
  const body = await req.json();
  const name = body.name?.trim();
  const phone = body.phone?.trim();
  const address = body.address?.trim() || null;

  if (!name || !phone) {
    return NextResponse.json({ error: "Name and phone required" }, { status: 400 });
  }

  const vendor = await prisma.vendor.update({
    where: { id: vendorId },
    data: { name, phone, address },
  });
  return NextResponse.json(vendor);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const vendorId = parseInt(id, 10);
  const body = await req.json();

  const data: { reminderNote?: string | null; reminderDate?: Date | null } = {};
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
