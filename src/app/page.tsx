export const dynamic = "force-dynamic";

import { getServerSession } from "next-auth";
import { authConfig } from "@/auth/config";
import { prisma } from "@/lib/prisma";
import { BookkeepingUI } from "@/components/bookkeeping-ui";
import { defaultCategories, defaultIncomeCategories } from "@/lib/categories";
import { getCategoryPrompts, getTags, getDefaultAccount } from "@/lib/ledger";

export default async function Home() {
  const session = await getServerSession(authConfig);
  const userId = session?.user?.id;
  if (!userId) return null;

  const names = ["餐饮", "交通", "购物", "娱乐", "居住"];
  const accounts = await Promise.all(
    names.map((name) => prisma.account.findFirst({ where: { name, OR: [{ userId }, { userId: null }] } }))
  );
  const [food, transport, shopping, entertainment, housing] = accounts;

  const incomeNames = ["工资收入"];
  const incomeAccs = await Promise.all(
    incomeNames.map((name) => prisma.account.findFirst({ where: { name, OR: [{ userId }, { userId: null }] } }))
  );

  const cash = await prisma.account.findFirst({ where: { name: "现金", OR: [{ userId }, { userId: null }] } });
  const defaultAcct = await getDefaultAccount();

  const allAccounts = await prisma.account.findMany({
    where: { OR: [{ userId }, { userId: null }], parentId: { not: null } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, type: true, isDefault: true, userId: true },
  });

  const [prompts, tags] = await Promise.all([getCategoryPrompts(), getTags()]);

  const cats = {
    food: food?.id ?? "", transport: transport?.id ?? "",
    shopping: shopping?.id ?? "", entertainment: entertainment?.id ?? "", housing: housing?.id ?? "",
  };
  const incomeCatIds = { salary: incomeAccs[0]?.id ?? "" };

  return (
    <BookkeepingUI
      categories={defaultCategories(cats)}
      incomeCategories={defaultIncomeCategories(incomeCatIds)}
      defaultAssetAccountId={cash?.id ?? ""}
      defaultAccountId={defaultAcct?.id ?? cash?.id ?? ""}
      allAccounts={allAccounts.map((a) => ({ id: a.id, name: a.name, isDefault: a.isDefault }))}
      prompts={prompts}
      tags={tags.map((t) => ({ id: t.id, name: t.name, color: t.color }))}
    />
  );
}
