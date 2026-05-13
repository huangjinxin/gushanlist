"use client";

import { Trash2 } from "lucide-react";
import { deleteTransaction } from "@/lib/ledger";
import { useRouter } from "next/navigation";

export function DeleteButton({ id }: { id: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={async () => {
        if (!confirm("确定删除这条记录？")) return;
        await deleteTransaction(id);
        router.refresh();
      }}
      className="opacity-0 group-hover:opacity-100 p-1.5 text-neutral-400 hover:text-red-500 transition-all rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
    >
      <Trash2 className="size-3.5" />
    </button>
  );
}
