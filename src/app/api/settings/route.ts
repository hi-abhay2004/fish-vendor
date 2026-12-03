import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { uploadToStorage } from "@/lib/supabase";

export async function GET() {
  const settings =
    (await prisma.settings.findUnique({ where: { id: 1 } })) ??
    (await prisma.settings.create({ data: { id: 1, shopName: "My Fish Shop" } }));
  return NextResponse.json(settings);
}

export async function PUT(req: NextRequest) {
  const form = await req.formData();
  const shopName = (form.get("shopName") as string)?.trim() || "My Fish Shop";
  const upiId = (form.get("upiId") as string)?.trim() || null;
  const qrImage = form.get("qrImage") as File | null;

  let qrImageUrl: string | undefined;
  if (qrImage && qrImage.size > 0) {
    qrImageUrl = await uploadToStorage(qrImage, "qr");
  }

  const settings = await prisma.settings.upsert({
    where: { id: 1 },
    update: { shopName, upiId, ...(qrImageUrl ? { qrImageUrl } : {}) },
    create: { id: 1, shopName, upiId, qrImageUrl },
  });
  return NextResponse.json(settings);
}
