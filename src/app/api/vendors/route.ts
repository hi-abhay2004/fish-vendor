import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseVendorForm, errorResponse } from "@/lib/vendorForm";

export async function GET() {
  const vendors = await prisma.vendor.findMany({
    where: { active: true },
    orderBy: [{ isFavorite: "desc" }, { name: "asc" }],
    include: {
      sales: {
        select: {
          totalAmount: true,
          dueDate: true,
          payments: { select: { amount: true } },
        },
      },
    },
  });

  const now = new Date();

  const withBalance = vendors.map((v) => {
    let outstanding = v.openingBalance;
    let overdue = false;
    let nextDueDate: Date | null = null;

    for (const s of v.sales) {
      const paid = s.payments.reduce((p, pay) => p + pay.amount, 0);
      const saleOutstanding = s.totalAmount - paid;
      outstanding += saleOutstanding;
      if (saleOutstanding > 0 && s.dueDate) {
        if (s.dueDate < now) overdue = true;
        if (!nextDueDate || s.dueDate < nextDueDate) nextDueDate = s.dueDate;
      }
    }

    return {
      id: v.id,
      name: v.name,
      phone: v.phone,
      photoUrl: v.photoUrl,
      isFavorite: v.isFavorite,
      address: v.address,
      outstanding: Math.round(outstanding * 100) / 100,
      overdue,
      dueDate: nextDueDate,
      reminderNote: v.reminderNote,
      reminderDate: v.reminderDate,
    };
  });

  return NextResponse.json(withBalance);
}

export async function POST(req: NextRequest) {
  try {
    const { name, phone, address, photoUrl, form } = await parseVendorForm(req);
    const openingBalance = parseFloat((form.get("openingBalance") as string) || "") || 0;
    const vendor = await prisma.vendor.create({
      data: { name, phone, address, openingBalance, photoUrl: photoUrl ?? null },
    });
    return NextResponse.json(vendor, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
