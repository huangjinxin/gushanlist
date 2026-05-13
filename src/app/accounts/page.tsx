export const dynamic = "force-dynamic";

import { getServerSession } from "next-auth";
import { authConfig } from "@/auth/config";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AccountsClient } from "./client";

export default async function AccountsPage() {
  const session = await getServerSession(authConfig);
  const userId = session?.user?.id;
  if (!userId) return null;

  const accounts = await prisma.account.findMany({
    where: { OR: [{ userId }, { userId: null }] },
    orderBy: [{ type: "asc" }, { name: "asc" }],
    include: {
      parent: { select: { id: true, name: true } },
      _count: { select: { children: true } },
      entries: { select: { amount: true } },
    },
  });

  const serialized = accounts.map((a) => ({
    id: a.id, name: a.name, type: a.type, parentId: a.parentId,
    isDefault: a.isDefault, prompt: a.prompt, userId: a.userId,
    parent: a.parent, _count: a._count,
    balance: Math.round(a.entries.reduce((s, e) => s + Number(e.amount), 0) * 100) / 100,
  }));

  return (
    <div className="mx-auto w-full max-w-lg px-5 pt-12 pb-8 sm:max-w-xl md:max-w-2xl lg:max-w-4xl lg:px-8">
      <div className="mb-8 flex items-center gap-4">
        <Link href="/" className="flex size-9 items-center justify-center rounded-xl bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 transition-colors">
          <ArrowLeft className="size-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold tracking-tight">账户管理</h1>
          <p className="mt-0.5 text-sm text-neutral-500">共 {accounts.length} 个账户</p>
        </div>
      </div>
      <AccountsClient accounts={serialized} />
    </div>
  );
}
