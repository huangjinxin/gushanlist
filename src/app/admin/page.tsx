export const dynamic = "force-dynamic";

import { getServerSession } from "next-auth";
import { authConfig } from "@/auth/config";
import { redirect } from "next/navigation";
import { getAllUsers, getSystemStats } from "@/lib/ledger";
import { AdminClient } from "./client";

export default async function AdminPage() {
  const session = await getServerSession(authConfig);
  if (session?.user?.role !== "ADMIN") redirect("/");

  const [users, stats] = await Promise.all([getAllUsers(), getSystemStats()]);

  return (
    <div className="mx-auto w-full max-w-lg px-5 pt-12 pb-8 sm:max-w-xl md:max-w-2xl lg:max-w-4xl lg:px-8">
      <div className="mb-8">
        <h1 className="text-xl font-bold tracking-tight">管理后台</h1>
        <p className="mt-0.5 text-sm text-neutral-500">用户管理 · 系统概览</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: "交易", value: stats.transactions },
          { label: "用户", value: stats.users },
          { label: "账户", value: stats.accounts },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-neutral-50 p-4 ring-1 ring-neutral-200/50 dark:bg-neutral-900 dark:ring-neutral-700/50 text-center">
            <div className="text-2xl font-bold text-neutral-800 dark:text-neutral-100">{s.value}</div>
            <div className="text-xs text-neutral-400 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* User list */}
      <div className="rounded-3xl bg-neutral-50 p-5 ring-1 ring-neutral-200/50 dark:bg-neutral-900 dark:ring-neutral-700/50 mb-6">
        <h2 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-4">用户列表</h2>
        <div className="space-y-1">
          {users.map((u) => (
            <div key={u.id} className="flex items-center gap-3 py-2">
              <div className="flex size-8 items-center justify-center rounded-full bg-neutral-200 text-xs font-semibold text-neutral-500 dark:bg-neutral-700">
                {u.username.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-neutral-700 dark:text-neutral-200">{u.username}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${u.role === "ADMIN" ? "text-amber-600 bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400" : "text-neutral-500 bg-neutral-200 dark:bg-neutral-700 dark:text-neutral-300"}`}>
                    {u.role}
                  </span>
                </div>
                <div className="text-[11px] text-neutral-400">
                  创建于 {new Date(u.createdAt).toLocaleDateString("zh-CN")} · {u._count.transactions} 笔交易
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <AdminClient />
    </div>
  );
}
