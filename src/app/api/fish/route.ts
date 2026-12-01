import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { uploadToStorage } from "@/lib/supabase";

const CATEGORIES = ["SEA", "RIVER", "PRAWNS_CRAB"];

export async function GET() {
  const fish = await prisma.fish.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(fish);
}

export async function POST(req: NextRequest) {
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

  let imageUrl: string | null = null;
  if (image && image.size > 0) {
    imageUrl = await uploadToStorage(image, "fish");
  }

  const fish = await prisma.fish.create({
    data: { name, price, unit, category: category as "SEA" | "RIVER" | "PRAWNS_CRAB", stockQty, lowStockAt, imageUrl },
  });
  return NextResponse.json(fish, { status: 201 });
}
