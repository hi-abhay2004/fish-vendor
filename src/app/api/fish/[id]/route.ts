import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { uploadToStorage } from "@/lib/supabase";

const CATEGORIES = ["SEA", "RIVER", "PRAWNS_CRAB"];

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fishId = parseInt(id, 10);
  const form = await req.formData();
  const name = (form.get("name") as string)?.trim();
  const price = parseFloat(form.get("price") as string);
  const unit = (form.get("unit") as string) === "PIECE" ? "PIECE" : "KG";
  const categoryRaw = form.get("category") as string;
  const category = CATEGORIES.includes(categoryRaw) ? categoryRaw : "SEA";
  const stockQty = parseFloat(form.get("stockQty") as string) || 0;
  const lowStockAt = parseFloat(form.get("lowStockAt") as string) || 5;
  const image = form.get("image") as File | null;

  if (!name || !price || price <= 0) {
    return NextResponse.json({ error: "Name and valid price required" }, { status: 400 });
  }

  let imageUrl: string | undefined;
  if (image && image.size > 0) {
    imageUrl = await uploadToStorage(image, "fish");
  }

  const fish = await prisma.fish.update({
    where: { id: fishId },
    data: {
      name,
      price,
      unit,
      category: category as "SEA" | "RIVER" | "PRAWNS_CRAB",
      stockQty,
      lowStockAt,
      ...(imageUrl ? { imageUrl } : {}),
    },
  });
  return NextResponse.json(fish);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fishId = parseInt(id, 10);
  await prisma.fish.update({ where: { id: fishId }, data: { active: false } });
  return NextResponse.json({ ok: true });
}
