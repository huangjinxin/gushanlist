import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

async function main() {
  const prompts: Record<string, string> = {
    餐饮: "亲爱的吃了什么？",
    交通: "去哪里？坐了什么？",
    购物: "买了什么好东西？",
    娱乐: "今天玩了什么？",
    居住: "关于家的什么开销？",
  };

  for (const [name, prompt] of Object.entries(prompts)) {
    await prisma.account.updateMany({ where: { name }, data: { prompt } });
  }
  console.log("✓ Prompts updated");
}

main().finally(() => prisma.$disconnect());
