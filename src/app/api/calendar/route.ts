import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const sales = await prisma.sale.findMany({
    where: { dueDate: { not: null } },
    include: { vendor: true, payments: true },
  });

  const now = new Date();
  const dueByDate: Record<string, number> = {};
  const dueList: {
    vendorId: number;
    vendorName: string;
    amount: number;
    dueDate: string;
    status: "OVERDUE" | "DUE_SOON" | "UPCOMING";
  }[] = [];

  for (const s of sales) {
    const paid = s.payments.reduce((sum, p) => sum + p.amount, 0);
    const outstanding = Math.round((s.totalAmount - paid) * 100) / 100;
    if (outstanding <= 0 || !s.dueDate) continue;

    const dateKey = s.dueDate.toISOString().slice(0, 10);
    dueByDate[dateKey] = (dueByDate[dateKey] || 0) + outstanding;

    const daysUntil = (s.dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    const status = daysUntil < 0 ? "OVERDUE" : daysUntil <= 3 ? "DUE_SOON" : "UPCOMING";

    dueList.push({
      vendorId: s.vendorId,
      vendorName: s.vendor.name,
      amount: outstanding,
      dueDate: s.dueDate.toISOString(),
      status,
    });
  }

  dueList.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  for (const key of Object.keys(dueByDate)) {
    dueByDate[key] = Math.round(dueByDate[key] * 100) / 100;
  }

  return NextResponse.json({ dueByDate, dueList });
}
