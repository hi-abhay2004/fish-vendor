import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const vendorId = parseInt(id, 10);

  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
  if (!vendor) {
    return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
  }

  const sales = await prisma.sale.findMany({
    where: { vendorId },
    orderBy: { createdAt: "desc" },
    include: {
      items: { include: { fish: true } },
      payments: { orderBy: { paidAt: "desc" } },
    },
  });

  const salesWithOutstanding = sales.map((s) => {
    const paid = s.payments.reduce((p, pay) => p + pay.amount, 0);
    const outstanding = Math.round((s.totalAmount - paid) * 100) / 100;
    return { ...s, outstanding };
  });

  const totalOutstanding =
    Math.round(salesWithOutstanding.reduce((sum, s) => sum + s.outstanding, 0) * 100) / 100 + vendor.openingBalance;

  const totalBilled = Math.round(sales.reduce((sum, s) => sum + s.totalAmount, 0) * 100) / 100;
  const totalReceived =
    Math.round(sales.reduce((sum, s) => sum + s.payments.reduce((p, pay) => p + pay.amount, 0), 0) * 100) / 100;

  type Entry = {
    type: "opening" | "sale" | "payment";
    date: string;
    label: string;
    amount: number;
    saleId?: number;
    method?: string;
  };

  const entries: Entry[] = [];
  if (vendor.openingBalance !== 0) {
    entries.push({
      type: "opening",
      date: vendor.createdAt.toISOString(),
      label: "Opening balance (brought forward)",
      amount: vendor.openingBalance,
    });
  }
  for (const s of sales) {
    entries.push({
      type: "sale",
      date: s.createdAt.toISOString(),
      label: `Sale #${s.id} billed`,
      amount: s.totalAmount,
      saleId: s.id,
    });
    for (const p of s.payments) {
      entries.push({
        type: "payment",
        date: p.paidAt.toISOString(),
        label: `Payment received (${p.method === "UPI" ? "UPI" : "Cash"})`,
        amount: -p.amount,
        saleId: s.id,
        method: p.method,
      });
    }
  }
  entries.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let running = 0;
  const entriesWithBalance = entries.map((e) => {
    running = Math.round((running + e.amount) * 100) / 100;
    return { ...e, runningBalance: running };
  });

  return NextResponse.json({
    vendor,
    sales: salesWithOutstanding,
    entries: entriesWithBalance,
    totalOutstanding: Math.round(totalOutstanding * 100) / 100,
    totalBilled,
    totalReceived,
  });
}
