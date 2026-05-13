import "dotenv/config";
import bcrypt from "bcryptjs";

async function main() {
  const { PrismaClient } = await import("../src/generated/prisma/client.js");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
  });

  const hash = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.create({
    data: { username: "admin", passwordHash: hash, role: "ADMIN" },
  });

  const tree: Record<string, { type: string; children: Record<string, { prompt?: string; isDefault?: boolean }> }> = {
    资产: { type: "Assets", children: { 现金: { isDefault: true }, 银行存款: {} } },
    负债: { type: "Liabilities", children: {} },
    权益: { type: "Equity", children: {} },
    收入: { type: "Revenue", children: { 工资收入: {} } },
    费用: { type: "Expense", children: { 餐饮: { prompt: "亲爱的吃了什么？" }, 交通: { prompt: "去哪里？坐了什么？" }, 购物: { prompt: "买了什么好东西？" }, 娱乐: { prompt: "今天玩了什么？" }, 居住: { prompt: "关于家的什么开销？" } } },
  };

  for (const [parentName, pd] of Object.entries(tree)) {
    const parent = await prisma.account.create({ data: { name: parentName, type: pd.type as any, userId: null } });
    for (const [childName, cd] of Object.entries(pd.children)) {
      await prisma.account.create({ data: { name: childName, type: pd.type as any, parentId: parent.id, userId: null, isDefault: cd.isDefault ?? false, prompt: cd.prompt ?? null } });
    }
  }

  await prisma.tag.createMany({
    data: [
      { name: "日常", color: "#6b7280", userId: null },
      { name: "必需", color: "#f59e0b", userId: null },
      { name: "享受", color: "#ec4899", userId: null },
      { name: "工作", color: "#3b82f6", userId: null },
      { name: "学习", color: "#8b5cf6", userId: null },
    ],
  });

  console.log("✓ Seed: admin + preset accounts + tags");
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
