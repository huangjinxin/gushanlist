"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Check, X, ChevronRight, Star } from "lucide-react";
import { createAccount, updateAccount, deleteAccount, setDefaultAccount } from "@/lib/ledger";

const ACCOUNT_TYPES = ["Assets", "Liabilities", "Equity", "Revenue", "Expense"] as const;
const TYPE_LABELS: Record<string, string> = {
  Assets: "资产", Liabilities: "负债", Equity: "权益",
  Revenue: "收入", Expense: "费用",
};

type AccountRow = {
  id: string; name: string; type: string; parentId: string | null;
  isDefault: boolean; prompt: string | null; userId: string | null;
  parent: { id: string; name: string } | null;
  balance: number; _count: { children: number };
};

export function AccountsClient({ accounts: initial }: { accounts: AccountRow[] }) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(initial);
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [newAccount, setNewAccount] = useState({ name: "", type: "Expense", parentId: "" });

  async function refresh() {
    router.refresh();
  }

  async function handleUpdate(id: string) {
    if (!editName.trim()) return;
    await updateAccount(id, { name: editName.trim() });
    setEditing(null);
    refresh();
    window.location.reload();
  }

  async function handleCreate() {
    if (!newAccount.name.trim()) return;
    await createAccount({
      name: newAccount.name.trim(),
      type: newAccount.type as any,
      parentId: newAccount.parentId || undefined,
    });
    setNewAccount({ name: "", type: "Expense", parentId: "" });
    window.location.reload();
  }

  async function handleSetDefault(id: string) {
    await setDefaultAccount(id);
    window.location.reload();
  }

  async function handleDelete(id: string) {
    if (!confirm("确定删除此账户？")) return;
    try {
      await deleteAccount(id);
      window.location.reload();
    } catch {
      alert("该账户下有交易记录，无法删除");
    }
  }

  const parents = accounts.filter((a) => a._count.children > 0 || a.parent === null);

  const grouped = ACCOUNT_TYPES.map((type) => ({
    type,
    label: TYPE_LABELS[type],
    items: accounts.filter((a) => a.type === type),
  }));

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {grouped.map((g) =>
        g.items.length > 0 ? (
          <div key={g.type} className="rounded-3xl bg-neutral-50 p-5 ring-1 ring-neutral-200/50 dark:bg-neutral-900 dark:ring-neutral-700/50">
            <h2 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-3">{g.label}</h2>
            <div className="space-y-1">
              {g.items.map((a) => (
                <div key={a.id} className="group flex items-center gap-2 py-1.5">
                  {editing === a.id ? (
                    <div className="flex flex-1 items-center gap-1.5">
                      <input value={editName} onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleUpdate(a.id)}
                        className="flex-1 rounded-lg bg-white px-3 py-1.5 text-sm outline-none ring-1 ring-neutral-300 focus:ring-emerald-500 dark:bg-neutral-800 dark:ring-neutral-600" autoFocus />
                      <button onClick={() => handleUpdate(a.id)} className="p-1 text-emerald-500"><Check className="size-3.5" /></button>
                      <button onClick={() => setEditing(null)} className="p-1 text-neutral-400"><X className="size-3.5" /></button>
                    </div>
                  ) : (
                    <>
                      <ChevronRight className="size-3 text-neutral-300 shrink-0" />
                      {a.isDefault && <Star className="size-3 text-amber-500 shrink-0" />}
                      <span className="flex-1 text-sm text-neutral-700 dark:text-neutral-200 truncate">
                        {a.name}
                        {!a.userId && <span className="text-neutral-300 ml-1 text-[10px]">预设</span>}
                        {a.parent && <span className="text-neutral-400 ml-1">({a.parent.name})</span>}
                      </span>
                      <span className={`text-xs font-medium ${a.balance >= 0 ? "text-neutral-500" : "text-red-500"}`}>
                        &yen;{a.balance}
                      </span>
                      <button onClick={() => handleSetDefault(a.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-amber-500 hover:text-amber-600 transition-all"
                        title={a.isDefault ? "已设为默认" : "设为默认"}>
                        <Star className="size-3" />
                      </button>
                      <button onClick={() => { setEditing(a.id); setEditName(a.name); }}
                        className="opacity-0 group-hover:opacity-100 p-1 text-neutral-400 hover:text-emerald-500 transition-all">
                        <Pencil className="size-3" />
                      </button>
                      <button onClick={() => handleDelete(a.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-neutral-400 hover:text-red-500 transition-all">
                        <X className="size-3" />
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : null
      )}

      {/* Add Account */}
      <div className="md:col-span-2 lg:col-span-3 rounded-3xl bg-neutral-50 p-5 ring-1 ring-neutral-200/50 dark:bg-neutral-900 dark:ring-neutral-700/50">
        <h2 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-4">新建账户</h2>
        <div className="space-y-3">
          <input value={newAccount.name} onChange={(e) => setNewAccount({ ...newAccount, name: e.target.value })}
            placeholder="账户名称"
            className="w-full rounded-lg bg-white px-3 py-2 text-sm outline-none ring-1 ring-neutral-300 focus:ring-emerald-500 dark:bg-neutral-800 dark:ring-neutral-600" />
          <select value={newAccount.type} onChange={(e) => setNewAccount({ ...newAccount, type: e.target.value })}
            className="w-full rounded-lg bg-white px-3 py-2 text-sm outline-none ring-1 ring-neutral-300 focus:ring-emerald-500 dark:bg-neutral-800 dark:ring-neutral-600">
            {ACCOUNT_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
          </select>
          <select value={newAccount.parentId} onChange={(e) => setNewAccount({ ...newAccount, parentId: e.target.value })}
            className="w-full rounded-lg bg-white px-3 py-2 text-sm outline-none ring-1 ring-neutral-300 focus:ring-emerald-500 dark:bg-neutral-800 dark:ring-neutral-600">
            <option value="">无父账户（顶级）</option>
            {parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button onClick={handleCreate} disabled={!newAccount.name.trim()}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 py-2.5 text-sm font-medium text-white disabled:opacity-40 hover:bg-emerald-600 transition-colors">
            <Plus className="size-4" /> 创建账户
          </button>
        </div>
      </div>
    </div>
  );
}
