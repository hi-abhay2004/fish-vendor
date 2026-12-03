import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseRange, round2 } from "@/lib/range";

export async function GET(req: NextRequest) {
  const { start, end, range } = parseRange(new URL(req.url).searchParams);

  const sales = await prisma.sale.findMany({
    where: { createdAt: { gte: start, lte: end } },
    include: { items: { include: { fish: true } }, vendor: { select: { id: true, name: true } } },
  });
  const totalSales = round2(sales.reduce((s, sale) => s + sale.totalAmount, 0));

  const payments = await prisma.payment.findMany({ where: { paidAt: { gte: start, lte: end } } });
  const moneyReceived = round2(payments.reduce((s, p) => s + p.amount, 0));

  const allOpenSales = await prisma.sale.findMany({ include: { payments: true } });
  const vendorsOpening = await prisma.vendor.aggregate({ _sum: { openingBalance: true } });
  let billToReceive = vendorsOpening._sum.openingBalance || 0;
  for (const s of allOpenSales) {
    const paid = s.payments.reduce((sum, p) => sum + p.amount, 0);
    billToReceive += s.totalAmount - paid;
  }

  const fishTotals = new Map<string, { amount: number; qty: number; unit: string }>();
  const vendorTotals = new Map<number, { name: string; amount: number; count: number }>();
  for (const sale of sales) {
    const v = vendorTotals.get(sale.vendor.id) ?? { name: sale.vendor.name, amount: 0, count: 0 };
    v.amount += sale.totalAmount;
    v.count += 1;
    vendorTotals.set(sale.vendor.id, v);
    for (const item of sale.items) {
      const f = fishTotals.get(item.fish.name) ?? { amount: 0, qty: 0, unit: item.fish.unit };
      f.amount += item.subtotal;
      f.qty += item.quantity;
      fishTotals.set(item.fish.name, f);
    }
  }
  const bestSelling = Array.from(fishTotals.entries())
    .map(([name, f]) => ({ name, amount: round2(f.amount), qty: round2(f.qty), unit: f.unit }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);
  const topVendors = Array.from(vendorTotals.entries())
    .map(([id, v]) => ({ id, name: v.name, amount: round2(v.amount), count: v.count }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  return NextResponse.json({
    range,
    from: start.toISOString(),
    to: end.toISOString(),
    totalSales,
    moneyReceived,
    billToReceive: Math.max(0, round2(billToReceive)),
    salesCount: sales.length,
    creditGiven: round2(sales.reduce((s, x) => s + x.creditAmount, 0)),
    bestSelling,
    topVendors,
  });
}
