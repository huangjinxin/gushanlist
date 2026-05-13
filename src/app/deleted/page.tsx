export const dynamic = "force-dynamic";

import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { getDeletedTransactions, recoverTransaction } from "@/lib/ledger";
import { RecoverButton } from "./recover-button";

export default async function DeletedPage() {
  const deleted = await getDeletedTransactions();

  return (
    <div className="mx-auto w-full max-w-lg px-5 pt-12 pb-8 sm:max-w-xl md:max-w-2xl lg:max-w-4xl lg:px-8">
      <div className="mb-8 flex items-center gap-4">
        <Link
          href="/"
          className="flex size-9 items-center justify-center rounded-xl bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 transition-colors"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold tracking-tight">回收站</h1>
          <p className="mt-0.5 text-sm text-neutral-500">
            最近删除的记录，可一键恢复
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
        {deleted.length === 0 && (
          <p className="text-center text-sm text-neutral-400 py-12 md:col-span-2 lg:col-span-3">暂无删除记录</p>
        )}
        {deleted.map((d) => {
          const entries = JSON.parse(d.entriesJson) as Array<{
            accountName: string;
            amount: number;
          }>;
          const expenseEntry = entries.find((e) => e.amount < 0);
          return (
            <div
              key={d.id}
              className="rounded-2xl bg-neutral-50 p-4 ring-1 ring-neutral-200/50 dark:bg-neutral-900 dark:ring-neutral-700/50"
            >
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-neutral-700 truncate dark:text-neutral-200">
                    {d.description}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-neutral-400">
                    <span>
                      {new Date(d.date).toLocaleDateString("zh-CN", {
                        year: "numeric", month: "2-digit", day: "2-digit",
                      })}
                    </span>
                    <span>·</span>
                    <span>
                      删于 {new Date(d.deletedAt).toLocaleDateString("zh-CN", {
                        month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {entries.map((e, i) => (
                      <span
                        key={i}
                        className={`text-[10px] px-1.5 py-0.5 rounded ${
                          e.amount < 0
                            ? "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-300"
                            : "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300"
                        }`}
                      >
                        {e.accountName} {e.amount < 0 ? `-¥${Math.abs(e.amount)}` : `+¥${e.amount}`}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="shrink-0 ml-3">
                  <RecoverButton id={d.id} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
