"use client";

import { useState, useRef, useActionState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { quickEntry } from "@/lib/ledger";
import type { ExpenseCategory } from "@/lib/categories";
import { Check, Loader2, Plus } from "lucide-react";

type QuickEntryProps = {
  categories: ExpenseCategory[];
  defaultAssetAccountId: string;
};

type State = {
  success: boolean;
  error?: string;
};

export function QuickEntry({ categories, defaultAssetAccountId }: QuickEntryProps) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showCategories, setShowCategories] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const [state, formAction, pending] = useActionState<State, FormData>(
    async () => {
      const parsed = parseFloat(amount);
      if (isNaN(parsed) || parsed <= 0) {
        return { success: false, error: "请输入有效金额" };
      }
      if (!selectedCategory) {
        return { success: false, error: "请选择分类" };
      }
      try {
        await quickEntry(
          note || "快速记账",
          parsed,
          selectedCategory,
          defaultAssetAccountId
        );
        return { success: true };
      } catch {
        return { success: false, error: "记账失败，请重试" };
      }
    },
    { success: false }
  );

  useEffect(() => {
    if (state.success) {
      setAmount("");
      setNote("");
      setSelectedCategory(null);
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [state.success]);

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setShowCategories(true);

    const match = val.match(/^(\d+(?:\.\d{0,2})?)\s*(.*)$/);
    if (match) {
      setAmount(match[1]);
      setNote(match[2]);
    } else {
      setAmount("");
      setNote(val);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && amount && selectedCategory) {
      e.preventDefault();
      formAction(new FormData());
    }
  }

  if (state.success) {
    return (
      <Card size="sm">
        <CardContent className="flex items-center justify-center gap-2 py-6">
          <div className="flex size-10 items-center justify-center rounded-full bg-green-500/10 animate-in fade-in zoom-in">
            <Check className="size-5 text-green-500" />
          </div>
          <span className="text-sm text-muted-foreground">
            {note || "记账"} ¥{amount} 已记录
          </span>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-2">
      <form action={formAction}>
        <div className="relative">
          <div className="flex items-center gap-2 rounded-xl border border-input bg-background px-3 py-2.5 shadow-xs transition-colors focus-within:border-ring focus-within:ring-1 focus-within:ring-ring">
            <span className="text-sm font-medium text-muted-foreground shrink-0">
              ¥
            </span>
            <Input
              ref={inputRef}
              value={note ? `${amount} ${note}` : amount || note}
              onChange={handleInputChange}
              onFocus={() => setShowCategories(true)}
              onKeyDown={handleKeyDown}
              placeholder="金额 备注 例如: 32.5 午餐"
              className="h-auto border-0 p-0 text-base shadow-none focus-visible:ring-0"
            />
            <button
              type="button"
              onClick={() => setShowCategories(!showCategories)}
              className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-muted transition-colors"
            >
              <Plus className="size-4" />
            </button>
          </div>
          {state.error && (
            <p className="mt-1 px-1 text-xs text-destructive">{state.error}</p>
          )}
        </div>

        {showCategories && (
          <Card size="sm" className="mt-2">
            <CardContent className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setShowCategories(false);
                    inputRef.current?.focus();
                  }}
                  className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    backgroundColor:
                      selectedCategory === cat.id
                        ? "hsl(var(--primary))"
                        : "hsl(var(--secondary))",
                    color:
                      selectedCategory === cat.id
                        ? "hsl(var(--primary-foreground))"
                        : "hsl(var(--secondary-foreground))",
                  }}
                >
                  {cat.icon}
                  {cat.label}
                </button>
              ))}
            </CardContent>
          </Card>
        )}
      </form>

      <button
        type="button"
        disabled={!amount || !selectedCategory || pending}
        onClick={() => formAction(new FormData())}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-40"
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            记账中...
          </>
        ) : (
          <>
            <Check className="size-4" />
            确认记账
          </>
        )}
      </button>
    </div>
  );
}
