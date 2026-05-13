"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  RotateCcw, Trash2, Plus, X, Palette, Globe, Database, User,
  Sun, Moon, Check, Shield,
} from "lucide-react";
import { recoverTransaction, deleteTag, createTag } from "@/lib/ledger";

type DeletedItem = {
  id: string; description: string; date: string; deletedAt: string; entriesJson: string;
};

type TagItem = { id: string; name: string; color: string; userId: string | null };

type Stats = { transactions: number; users: number; accounts: number };

export function SettingsClient({
  isAdmin, username,
  deleted: initialDeleted,
  tags: initialTags,
  stats,
}: {
  isAdmin: boolean; username: string;
  deleted: DeletedItem[];
  tags: TagItem[];
  stats: Stats;
}) {
  const router = useRouter();
  const [deleted, setDeleted] = useState(initialDeleted);
  const [tags, setTags] = useState(initialTags);
  const [newTagName, setNewTagName] = useState("");
  const [lang, setLang] = useState<"zh" | "en">("zh");
  const [theme, setTheme] = useState<"light" | "dark">("light");

  async function handleRecover(id: string) {
    if (!confirm("恢复此交易？")) return;
    await recoverTransaction(id);
    router.refresh();
    setDeleted((prev) => prev.filter((d) => d.id !== id));
  }

  async function handleDeleteTag(id: string) {
    if (!confirm("删除此标签？")) return;
    await deleteTag(id);
    router.refresh();
  }

  async function handleCreateTag() {
    if (!newTagName.trim()) return;
    await createTag({ name: newTagName.trim() });
    setNewTagName("");
    router.refresh();
  }

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  return (
    <div className="space-y-4">
      {/* 个人信息 */}
      <Section icon={<User className="size-4" />} title="个人信息">
        <div className="flex items-center gap-4">
          <div className="flex size-14 items-center justify-center rounded-full bg-neutral-200 text-lg font-semibold text-neutral-500 dark:bg-neutral-700">
            {username.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-neutral-700 dark:text-neutral-200">{username}</span>
              {isAdmin && <span className="text-[10px] font-medium text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded dark:bg-amber-900/30 dark:text-amber-400">ADMIN</span>}
            </div>
            <div className="text-xs text-neutral-400">本地数据库 · {stats.transactions} 笔交易</div>
          </div>
          {isAdmin && (
            <Link href="/admin"
              className="flex items-center gap-1 rounded-xl bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 transition-colors">
              <Shield className="size-3.5" /> 管理
            </Link>
          )}
        </div>
      </Section>

      {/* 数据存储 */}
      <Section icon={<Database className="size-4" />} title="数据存储">
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "交易记录", value: stats.transactions },
            { label: "用户", value: stats.users },
            { label: "自定义账户", value: stats.accounts },
            { label: "标签", value: tags.length },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-neutral-100 px-4 py-3 dark:bg-neutral-800">
              <div className="text-xs text-neutral-400">{s.label}</div>
              <div className="mt-0.5 text-lg font-semibold text-neutral-700 dark:text-neutral-200">{s.value}</div>
            </div>
          ))}
        </div>
      </Section>

      {/* 主题 */}
      <Section icon={<Palette className="size-4" />} title="主题颜色">
        <div className="flex items-center justify-between">
          <span className="text-sm text-neutral-600 dark:text-neutral-300">深色模式</span>
          <button
            type="button"
            onClick={toggleTheme}
            className={`relative h-6 w-11 rounded-full transition-colors ${theme === "dark" ? "bg-emerald-500" : "bg-neutral-300"}`}
          >
            <motion.div
              className="absolute top-0.5 left-0.5 flex size-5 items-center justify-center rounded-full bg-white shadow-sm"
              animate={{ x: theme === "dark" ? 20 : 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              {theme === "dark" ? <Moon className="size-3 text-neutral-600" /> : <Sun className="size-3 text-amber-500" />}
            </motion.div>
          </button>
        </div>
      </Section>

      {/* 语言 */}
      <Section icon={<Globe className="size-4" />} title="语言">
        <div className="flex gap-2">
          {(["zh", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                lang === l
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-black"
                  : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-400"
              }`}
            >
              {l === "zh" ? "中文" : "English"}
              {lang === l && <Check className="size-3.5" />}
            </button>
          ))}
        </div>
      </Section>

      {/* 标签管理 */}
      <Section icon={<Plus className="size-4" />} title="标签管理">
        <div className="space-y-2">
          {tags.map((t) => (
            <div key={t.id} className="group flex items-center gap-2">
              <span className="size-3 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
              <span className="flex-1 text-sm text-neutral-700 dark:text-neutral-200">{t.name}</span>
              <button
                type="button"
                onClick={() => handleDeleteTag(t.id)}
                className="opacity-0 group-hover:opacity-100 p-1 text-neutral-400 hover:text-red-500 transition-all"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <input
            value={newTagName}
            onChange={(e) => setNewTagName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreateTag()}
            placeholder="新标签名称"
            className="flex-1 rounded-lg bg-white px-3 py-2 text-sm outline-none ring-1 ring-neutral-300 focus:ring-emerald-500 dark:bg-neutral-800 dark:ring-neutral-600"
          />
          <button
            type="button"
            onClick={handleCreateTag}
            disabled={!newTagName.trim()}
            className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-medium text-white disabled:opacity-40 hover:bg-emerald-600 transition-colors"
          >
            <Plus className="size-3.5" /> 添加
          </button>
        </div>
      </Section>

      {/* 回收站 */}
      <Section icon={<Trash2 className="size-4" />} title="回收站">
        {deleted.length === 0 ? (
          <p className="text-sm text-neutral-400">暂无删除记录</p>
        ) : (
          <div className="space-y-2">
            {deleted.map((d) => {
              const entries = JSON.parse(d.entriesJson) as Array<{ accountName: string; amount: number }>;
              const expenseEntry = entries.find((e) => e.amount < 0);
              return (
                <div
                  key={d.id}
                  className="rounded-2xl bg-neutral-100 p-3 dark:bg-neutral-800"
                >
                  <div className="flex items-center justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-neutral-700 truncate dark:text-neutral-200">
                        {d.description}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-neutral-400">
                        <span>{new Date(d.date).toLocaleDateString("zh-CN")}</span>
                        <span>·</span>
                        <span>删于 {new Date(d.deletedAt).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRecover(d.id)}
                      className="shrink-0 ml-2 flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-600 transition-colors"
                    >
                      <RotateCcw className="size-3" /> 恢复
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </div>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl bg-neutral-50 p-5 ring-1 ring-neutral-200/50 dark:bg-neutral-900 dark:ring-neutral-700/50">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-emerald-500">{icon}</span>
        <h2 className="text-xs font-medium text-neutral-500 uppercase tracking-wider">{title}</h2>
      </div>
      {children}
    </div>
  );
}
