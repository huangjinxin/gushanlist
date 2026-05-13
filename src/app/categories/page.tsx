export const dynamic = "force-dynamic";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getExpenseDistribution, getExpenseAccounts } from "@/lib/ledger";
import { CategoriesClient } from "./client";

export default async function CategoriesPage() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const [distribution, accounts] = await Promise.all([
    getExpenseDistribution(year, month),
    getExpenseAccounts(),
  ]);

  const total = distribution.reduce((s, c) => s + c.total, 0);

  const serializedAccounts = accounts.map((a) => ({
    id: a.id, name: a.name, type: a.type, parentId: a.parentId, prompt: a.prompt,
  }));

  return (
    <div className="mx-auto w-full max-w-lg px-5 pt-12 pb-8 sm:max-w-xl md:max-w-2xl lg:max-w-4xl lg:px-8">
      <div className="mb-8 flex items-center gap-4">
        <Link href="/" className="flex size-9 items-center justify-center rounded-xl bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 transition-colors"><ArrowLeft className="size-4" /></Link>
        <div>
          <h1 className="text-xl font-bold tracking-tight">支出分布</h1>
          <p className="mt-0.5 text-sm text-neutral-500">{year}年{month}月 · 共 &yen;{total}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-3">
          {distribution.length === 0 && <p className="text-center text-sm text-neutral-400 py-12">本月暂无支出</p>}
          {distribution.map((c) => {
            const pct = total > 0 ? Math.round((c.total / total) * 100) : 0;
            return (
              <div key={c.name} className="rounded-2xl bg-neutral-50 p-4 ring-1 ring-neutral-200/50 dark:bg-neutral-900 dark:ring-neutral-700/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-neutral-700 dark:text-neutral-200">{c.name}</span>
                  <span className="text-sm font-semibold text-neutral-500">&yen;{c.total} · {pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        <CategoriesClient accounts={serializedAccounts} />
      </div>
    </div>
  );
}
