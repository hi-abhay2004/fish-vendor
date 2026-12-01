import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function startOfRange(range: string): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (range === "today") return d;
  if (range === "week") {
    const day = d.getDay();
    const diff = (day + 6) % 7; // Monday as start of week
    d.setDate(d.getDate() - diff);
    return d;
  }
  d.setDate(1);
  return d;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") || "month";
  const start = startOfRange(range);

  const sales = await prisma.sale.findMany({
    where: { createdAt: { gte: start } },
    include: { items: { include: { fish: true } } },
  });
  const totalSales = Math.round(sales.reduce((s, sale) => s + sale.totalAmount, 0) * 100) / 100;

  const payments = await prisma.payment.findMany({ where: { paidAt: { gte: start } } });
  const moneyReceived = Math.round(payments.reduce((s, p) => s + p.amount, 0) * 100) / 100;

  const allOpenSales = await prisma.sale.findMany({ include: { payments: true } });
  const vendorsOpening = await prisma.vendor.aggregate({ _sum: { openingBalance: true } });
  let billToReceive = vendorsOpening._sum.openingBalance || 0;
  for (const s of allOpenSales) {
    const paid = s.payments.reduce((sum, p) => sum + p.amount, 0);
    billToReceive += s.totalAmount - paid;
  }
  billToReceive = Math.round(billToReceive * 100) / 100;

  const fishTotals = new Map<string, number>();
  for (const sale of sales) {
    for (const item of sale.items) {
      fishTotals.set(item.fish.name, (fishTotals.get(item.fish.name) || 0) + item.subtotal);
    }
  }
  const bestSelling = Array.from(fishTotals.entries())
    .map(([name, amount]) => ({ name, amount: Math.round(amount * 100) / 100 }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  return NextResponse.json({
    range,
    totalSales,
    moneyReceived,
    billToReceive: Math.max(0, billToReceive),
    bestSelling,
  });
}
