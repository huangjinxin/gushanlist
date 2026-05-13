export const dynamic = "force-dynamic";

import Link from "next/link";
import { getServerSession } from "next-auth";
import { authConfig } from "@/auth/config";
import { getTransactions } from "@/lib/ledger";
import { ArrowLeft } from "lucide-react";
import { DeleteButton } from "./delete-button";

export default async function TransactionsPage() {
  const session = await getServerSession(authConfig);
  if (!session?.user?.id) return null;

  const transactions = await getTransactions({ limit: 50 });

  return (
    <div className="mx-auto w-full max-w-lg px-5 pt-12 pb-8 sm:max-w-xl md:max-w-2xl lg:max-w-4xl lg:px-8">
      <div className="mb-8 flex items-center gap-4">
        <Link href="/" className="flex size-9 items-center justify-center rounded-xl bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 transition-colors">
          <ArrowLeft className="size-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold tracking-tight">交易历史</h1>
          <p className="mt-0.5 text-sm text-neutral-500">共 {transactions.length} 笔</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
        {transactions.length === 0 && <p className="text-center text-sm text-neutral-400 py-12">暂无交易记录</p>}
        {transactions.map((tx) => (
          <div key={tx.id} className="group rounded-2xl bg-neutral-50 px-4 py-3.5 ring-1 ring-neutral-200/50 dark:bg-neutral-900 dark:ring-neutral-700/50">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-neutral-700 truncate dark:text-neutral-200">{tx.description}</div>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-neutral-400">
                  <span>{new Date(tx.date).toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" })}</span>
                  <span>·</span>
                  <span>{new Date(tx.date).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</span>
                  <span>·</span>
                  <span>{tx.categoryName}</span>
                </div>
                {tx.tags.length > 0 && (
                  <div className="mt-1 flex gap-1">
                    {tx.tags.map((t) => <span key={t.id} className="size-1.5 rounded-full" style={{ backgroundColor: t.color }} />)}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-3">
                <div className="text-sm font-semibold text-red-500">-&yen;{Math.abs(tx.amount)}</div>
                <DeleteButton id={tx.id} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
