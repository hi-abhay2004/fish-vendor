import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseRange, round2 } from "@/lib/range";

export async function GET(req: NextRequest) {
  const { start, end } = parseRange(new URL(req.url).searchParams);

  const vendors = await prisma.vendor.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
    include: { sales: { include: { payments: true } } },
  });

  const rows = vendors.map((v) => {
    let sales = 0;
    let count = 0;
    let received = 0;
    let outstanding = v.openingBalance;
    for (const s of v.sales) {
      const paidAll = s.payments.reduce((a, p) => a + p.amount, 0);
      outstanding += s.totalAmount - paidAll;
      if (s.createdAt >= start && s.createdAt <= end) {
        sales += s.totalAmount;
        count += 1;
      }
      for (const p of s.payments) if (p.paidAt >= start && p.paidAt <= end) received += p.amount;
    }
    return {
      id: v.id,
      name: v.name,
      phone: v.phone,
      photoUrl: v.photoUrl,
      isFavorite: v.isFavorite,
      sales: round2(sales),
      salesCount: count,
      received: round2(received),
      outstanding: round2(outstanding),
    };
  });

  return NextResponse.json(rows);
}
