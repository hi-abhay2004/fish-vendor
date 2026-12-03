import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [todaySales, allSales, vendorsWithOpeningBalance, lowStockFish] = await Promise.all([
    prisma.sale.findMany({
      where: { createdAt: { gte: startOfDay } },
      select: { totalAmount: true },
    }),
    prisma.sale.findMany({
      where: { creditAmount: { gt: 0 } },
      select: {
        vendorId: true,
        totalAmount: true,
        dueDate: true,
        vendor: { select: { name: true, phone: true } },
        payments: { select: { amount: true } },
      },
    }),
    prisma.vendor.findMany({ where: { active: true, openingBalance: { gt: 0 } } }),
    prisma.fish.findMany({
      where: { active: true },
      select: { id: true, name: true, stockQty: true, lowStockAt: true },
    }),
  ]);
  const todayTotal = Math.round(todaySales.reduce((s, sale) => s + sale.totalAmount, 0) * 100) / 100;
  const todayCount = todaySales.length;

  const now = new Date();
  let totalOutstanding = 0;
  const vendorMap = new Map<
    number,
    { vendorId: number; vendorName: string; phone: string; amount: number; dueDate: Date | null; overdue: boolean }
  >();

  for (const sale of allSales) {
    const paid = sale.payments.reduce((s, p) => s + p.amount, 0);
    const outstanding = Math.round((sale.totalAmount - paid) * 100) / 100;
    if (outstanding <= 0) continue;
    totalOutstanding += outstanding;

    const overdue = !!(sale.dueDate && sale.dueDate < now);
    const existing = vendorMap.get(sale.vendorId);
    if (existing) {
      existing.amount += outstanding;
      existing.overdue = existing.overdue || overdue;
      if (sale.dueDate && (!existing.dueDate || sale.dueDate < existing.dueDate)) {
        existing.dueDate = sale.dueDate;
      }
    } else {
      vendorMap.set(sale.vendorId, {
        vendorId: sale.vendorId,
        vendorName: sale.vendor.name,
        phone: sale.vendor.phone,
        amount: outstanding,
        dueDate: sale.dueDate,
        overdue,
      });
    }
  }

  for (const v of vendorsWithOpeningBalance) {
    totalOutstanding += v.openingBalance;
    const existing = vendorMap.get(v.id);
    if (existing) {
      existing.amount = Math.round((existing.amount + v.openingBalance) * 100) / 100;
    } else {
      vendorMap.set(v.id, {
        vendorId: v.id,
        vendorName: v.name,
        phone: v.phone,
        amount: v.openingBalance,
        dueDate: null,
        overdue: false,
      });
    }
  }

  const pendingPayments = Array.from(vendorMap.values())
    .map((v) => ({ ...v, amount: Math.round(v.amount * 100) / 100 }))
    .sort((a, b) => (b.overdue ? 1 : 0) - (a.overdue ? 1 : 0) || b.amount - a.amount);

  const overdueVendors = pendingPayments.filter((v) => v.overdue);

  const lowStock = lowStockFish
    .filter((f) => f.stockQty <= f.lowStockAt)
    .map((f) => ({ id: f.id, name: f.name, stockQty: Math.max(0, f.stockQty) }));

  return NextResponse.json({
    todayTotal,
    todayCount,
    totalOutstanding: Math.round(totalOutstanding * 100) / 100,
    pendingPayments,
    overdueVendors,
    lowStockCount: lowStock.length,
    lowStock,
  });
}
