export const dynamic = "force-dynamic";

import { getServerSession } from "next-auth";
import { authConfig } from "@/auth/config";
import { getDeletedTransactions, getTags, getSystemStats } from "@/lib/ledger";
import { SettingsClient } from "./client";

export default async function SettingsPage() {
  const session = await getServerSession(authConfig);
  const isAdmin = session?.user?.role === "ADMIN";

  const [deleted, tags, stats] = await Promise.all([
    getDeletedTransactions(),
    getTags(),
    getSystemStats(),
  ]);

  return (
    <div className="mx-auto w-full max-w-lg px-5 pt-12 pb-8 sm:max-w-xl md:max-w-2xl lg:max-w-4xl lg:px-8">
      <div className="mb-8">
        <h1 className="text-xl font-bold tracking-tight">设置</h1>
        <p className="mt-0.5 text-sm text-neutral-500">管理你的标签、回收站和数据</p>
      </div>

      <SettingsClient
        isAdmin={isAdmin}
        username={session?.user?.name ?? "用户"}
        deleted={deleted.map((d) => ({
          id: d.id, description: d.description,
          date: d.date.toISOString(), deletedAt: d.deletedAt.toISOString(),
          entriesJson: d.entriesJson,
        }))}
        tags={tags.map((t) => ({ id: t.id, name: t.name, color: t.color, userId: t.userId }))}
        stats={stats}
      />
    </div>
  );
}
