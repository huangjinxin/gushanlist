"use client";

import { RotateCcw } from "lucide-react";
import { recoverTransaction } from "@/lib/ledger";
import { useRouter } from "next/navigation";

export function RecoverButton({ id }: { id: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={async () => {
        if (!confirm("恢复此交易？")) return;
        await recoverTransaction(id);
        router.refresh();
      }}
      className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-600 transition-colors"
    >
      <RotateCcw className="size-3" />
      恢复
    </button>
  );
}
