import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const paymentsThisMonth = await prisma.payment.findMany({
    where: { paidAt: { gte: startOfMonth } },
  });
  const receivedThisMonth = Math.round(paymentsThisMonth.reduce((s, p) => s + p.amount, 0) * 100) / 100;

  const recentPayments = await prisma.payment.findMany({
    orderBy: { paidAt: "desc" },
    take: 20,
    include: { sale: { include: { vendor: true } } },
  });

  const recent = recentPayments.map((p) => ({
    id: p.id,
    amount: p.amount,
    method: p.method,
    paidAt: p.paidAt,
    vendorName: p.sale.vendor.name,
    vendorId: p.sale.vendorId,
  }));

  return NextResponse.json({ receivedThisMonth, recent });
}
