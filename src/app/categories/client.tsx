"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Check, X, MessageSquare } from "lucide-react";
import { createAccount, updateAccount, deleteAccount } from "@/lib/ledger";

type Account = { id: string; name: string; type: string; parentId: string | null; prompt: string | null };

export function CategoriesClient({ accounts: initial }: { accounts: Account[] }) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(initial);
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editingPrompt, setEditingPrompt] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState("");

  async function refresh() {
    router.refresh();
    const { getExpenseAccounts } = await import("@/lib/ledger");
    setAccounts(await getExpenseAccounts());
  }

  async function handleCreate() {
    if (!newName.trim()) return;
    await createAccount({ name: newName.trim(), type: "Expense" });
    setNewName("");
    refresh();
  }

  async function handleUpdate(id: string) {
    if (!editName.trim()) return;
    await updateAccount(id, { name: editName.trim() });
    setEditing(null);
    refresh();
  }

  async function handlePromptSave(id: string) {
    await updateAccount(id, { prompt: editPrompt || null });
    setEditingPrompt(null);
    refresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("确定删除此分类？已有交易的分类无法删除。")) return;
    try {
      await deleteAccount(id);
      refresh();
    } catch {
      alert("该分类下有交易记录，无法删除");
    }
  }

  return (
    <div className="rounded-3xl bg-neutral-50 p-5 ring-1 ring-neutral-200/50 dark:bg-neutral-900 dark:ring-neutral-700/50">
      <h2 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-4">管理分类</h2>

      <div className="space-y-2">
        {accounts.map((a) => (
          <div key={a.id}>
            {/* Name row */}
            <div className="flex items-center gap-2 group py-1">
              {editing === a.id ? (
                <div className="flex flex-1 items-center gap-1.5">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleUpdate(a.id)}
                    className="flex-1 rounded-lg bg-white px-3 py-1.5 text-sm outline-none ring-1 ring-neutral-300 focus:ring-emerald-500 dark:bg-neutral-800 dark:ring-neutral-600"
                    autoFocus
                  />
                  <button onClick={() => handleUpdate(a.id)} className="p-1 text-emerald-500 hover:text-emerald-600"><Check className="size-3.5" /></button>
                  <button onClick={() => setEditing(null)} className="p-1 text-neutral-400 hover:text-neutral-500"><X className="size-3.5" /></button>
                </div>
              ) : (
                <>
                  <span className="flex-1 text-sm text-neutral-700 dark:text-neutral-200">{a.name}</span>
                  <button
                    onClick={() => { setEditingPrompt(a.id); setEditPrompt(a.prompt || ""); }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-neutral-400 hover:text-emerald-500 transition-all"
                    title="编辑备注提示"
                  >
                    <MessageSquare className="size-3" />
                  </button>
                  <button
                    onClick={() => { setEditing(a.id); setEditName(a.name); }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-neutral-400 hover:text-emerald-500 transition-all"
                  >
                    <Pencil className="size-3" />
                  </button>
                  <button
                    onClick={() => handleDelete(a.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-neutral-400 hover:text-red-500 transition-all"
                  >
                    <X className="size-3" />
                  </button>
                </>
              )}
            </div>
            {/* Prompt row */}
            {editingPrompt === a.id && (
              <div className="flex items-center gap-1.5 ml-5 mt-1 mb-2">
                <input
                  value={editPrompt}
                  onChange={(e) => setEditPrompt(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handlePromptSave(a.id)}
                  placeholder="备注提示词"
                  className="flex-1 rounded-lg bg-white px-3 py-1.5 text-xs outline-none ring-1 ring-neutral-200 focus:ring-emerald-400 dark:bg-neutral-800 dark:ring-neutral-600"
                  autoFocus
                />
                <button onClick={() => handlePromptSave(a.id)} className="p-1 text-emerald-500 hover:text-emerald-600"><Check className="size-3" /></button>
                <button onClick={() => setEditingPrompt(null)} className="p-1 text-neutral-400 hover:text-neutral-500"><X className="size-3" /></button>
              </div>
            )}
            {editingPrompt !== a.id && a.prompt && (
              <div className="ml-5 text-[11px] text-neutral-400 italic">{a.prompt}</div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          placeholder="新分类名称"
          className="flex-1 rounded-lg bg-white px-3 py-2 text-sm outline-none ring-1 ring-neutral-300 focus:ring-emerald-500 dark:bg-neutral-800 dark:ring-neutral-600"
        />
        <button
          onClick={handleCreate}
          disabled={!newName.trim()}
          className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-medium text-white disabled:opacity-40 hover:bg-emerald-600 transition-colors"
        >
          <Plus className="size-3.5" />
          添加
        </button>
      </div>
    </div>
  );
}
