import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const fishSeed = [
  { name: "Rohu", price: 220, unit: "KG" as const, category: "RIVER" as const, stockQty: 18, lowStockAt: 5, imageUrl: "/uploads/rohu.jpg" },
  { name: "Catla", price: 200, unit: "KG" as const, category: "RIVER" as const, stockQty: 22, lowStockAt: 5, imageUrl: "/uploads/catla.jpg" },
  { name: "Tilapia", price: 180, unit: "KG" as const, category: "RIVER" as const, stockQty: 15, lowStockAt: 5, imageUrl: "/uploads/tilapia.jpg" },
  { name: "Pomfret (White)", price: 550, unit: "KG" as const, category: "SEA" as const, stockQty: 6, lowStockAt: 4, imageUrl: "/uploads/pomfret-white.jpg" },
  { name: "Pomfret (Black)", price: 320, unit: "KG" as const, category: "SEA" as const, stockQty: 9, lowStockAt: 4, imageUrl: "/uploads/pomfret-black.jpg" },
  { name: "Mackerel (Bangda)", price: 180, unit: "KG" as const, category: "SEA" as const, stockQty: 25, lowStockAt: 6, imageUrl: "/uploads/mackerel.jpg" },
  { name: "Sardine (Mathi)", price: 140, unit: "KG" as const, category: "SEA" as const, stockQty: 30, lowStockAt: 6, imageUrl: "/uploads/sardine.jpg" },
  { name: "Hilsa (Ilish)", price: 650, unit: "KG" as const, category: "SEA" as const, stockQty: 4, lowStockAt: 3, imageUrl: "/uploads/hilsa.png" },
  { name: "Seer Fish (Vanjaram)", price: 700, unit: "KG" as const, category: "SEA" as const, stockQty: 5, lowStockAt: 3, imageUrl: "/uploads/seer-fish.jpg" },
  { name: "Anchovy (Netli)", price: 120, unit: "KG" as const, category: "SEA" as const, stockQty: 20, lowStockAt: 5, imageUrl: "/uploads/anchovy.jpg" },
  { name: "Prawns (Medium)", price: 420, unit: "KG" as const, category: "PRAWNS_CRAB" as const, stockQty: 8, lowStockAt: 4, imageUrl: "/uploads/prawns.jpg" },
  { name: "Crab", price: 380, unit: "KG" as const, category: "PRAWNS_CRAB" as const, stockQty: 3, lowStockAt: 3, imageUrl: "/uploads/crab.jpg" },
  { name: "Squid", price: 340, unit: "KG" as const, category: "PRAWNS_CRAB" as const, stockQty: 7, lowStockAt: 4, imageUrl: "/uploads/squid.jpg" },
];

async function main() {
  for (const f of fishSeed) {
    const existing = await prisma.fish.findFirst({ where: { name: f.name } });
    if (existing) {
      await prisma.fish.update({ where: { id: existing.id }, data: f });
    } else {
      await prisma.fish.create({ data: f });
      console.log(`Added ${f.name}`);
    }
  }

  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  if (!settings) {
    await prisma.settings.create({ data: { id: 1, shopName: "My Fish Shop" } });
    console.log("Added default settings");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
