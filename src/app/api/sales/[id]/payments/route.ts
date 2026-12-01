import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const saleId = parseInt(id, 10);
  const body = await req.json();
  const amount = parseFloat(body.amount);
  const method: string = body.method === "UPI" ? "UPI" : "CASH";

  if (!amount || amount <= 0) {
    return NextResponse.json({ error: "Valid payment amount required" }, { status: 400 });
  }

  const sale = await prisma.sale.findUnique({ where: { id: saleId }, include: { payments: true } });
  if (!sale) {
    return NextResponse.json({ error: "Sale not found" }, { status: 404 });
  }

  const alreadyPaid = sale.payments.reduce((s, p) => s + p.amount, 0);
  const outstanding = sale.totalAmount - alreadyPaid;
  if (amount > outstanding + 0.01) {
    return NextResponse.json({ error: `Amount exceeds outstanding balance of ${outstanding}` }, { status: 400 });
  }

  const payment = await prisma.payment.create({ data: { saleId, amount, method } });
  return NextResponse.json(payment, { status: 201 });
}
