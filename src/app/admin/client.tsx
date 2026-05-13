"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Check } from "lucide-react";
import { createUser } from "@/lib/ledger";

export function AdminClient() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"USER" | "ADMIN">("USER");
  const [error, setError] = useState("");

  async function handleCreate() {
    setError("");
    if (!username.trim() || !password.trim()) { setError("请填写完整信息"); return; }
    if (password.length < 6) { setError("密码至少6位"); return; }
    try {
      await createUser({ username: username.trim(), password, role });
      setUsername(""); setPassword(""); setRole("USER"); setOpen(false);
      router.refresh();
    } catch {
      setError("创建失败，用户名可能已存在");
    }
  }

  return (
    <div className="rounded-3xl bg-neutral-50 p-5 ring-1 ring-neutral-200/50 dark:bg-neutral-900 dark:ring-neutral-700/50">
      {open ? (
        <div className="space-y-3">
          <h2 className="text-xs font-medium text-neutral-500 uppercase tracking-wider">创建用户</h2>
          <input value={username} onChange={(e) => setUsername(e.target.value)}
            placeholder="用户名" autoFocus
            className="w-full rounded-lg bg-white px-3 py-2 text-sm outline-none ring-1 ring-neutral-300 focus:ring-emerald-500 dark:bg-neutral-800 dark:ring-neutral-600" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password"
            placeholder="密码"
            className="w-full rounded-lg bg-white px-3 py-2 text-sm outline-none ring-1 ring-neutral-300 focus:ring-emerald-500 dark:bg-neutral-800 dark:ring-neutral-600" />
          <div className="flex gap-2">
            {(["USER", "ADMIN"] as const).map((r) => (
              <button key={r} type="button" onClick={() => setRole(r)}
                className={`flex-1 rounded-lg py-2 text-xs font-medium transition-colors ${role === r ? "bg-neutral-900 text-white dark:bg-white dark:text-black" : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400"}`}>
                {r === "ADMIN" ? "管理员" : "普通用户"}
              </button>
            ))}
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex gap-2">
            <button onClick={handleCreate}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-500 py-2 text-sm font-medium text-white hover:bg-emerald-600 transition-colors">
              <Check className="size-3.5" /> 创建
            </button>
            <button onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-1 rounded-lg bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 transition-colors">
              <X className="size-3.5" /> 取消
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setOpen(true)}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-neutral-100 py-3 text-sm font-medium text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 transition-colors">
          <Plus className="size-4" /> 创建新用户
        </button>
      )}
    </div>
  );
}
