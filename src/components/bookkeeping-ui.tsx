"use client";

import { useState, useRef, useActionState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createDoubleEntryTransaction, quickEntry } from "@/lib/ledger";
import type { ExpenseCategory } from "@/lib/categories";
import {
  Check, ArrowUpRight, Settings2, ChevronDown, CalendarDays,
  Tags, Repeat, Percent, Plus, X,
} from "lucide-react";

type Props = {
  categories: ExpenseCategory[];
  incomeCategories: ExpenseCategory[];
  defaultAssetAccountId: string;
  defaultAccountId: string;
  allAccounts: { id: string; name: string; isDefault: boolean }[];
  prompts?: Record<string, string>;
  tags: { id: string; name: string; color: string }[];
};

type State = { success: boolean; error?: string };

const ease = [0.16, 1, 0.3, 1] as const;

const accentMap = {
  expense: { hex: "#f43f5e" },
  income: { hex: "#10b981" },
} as const;
type Accent = (typeof accentMap)[keyof typeof accentMap];

function SegmentedCtrl({ value, onChange, accent }: {
  value: "expense" | "income";
  onChange: (v: "expense" | "income") => void;
  accent: Accent;
}) {
  return (
    <div className="inline-flex items-center rounded-full bg-neutral-100 p-0.5 dark:bg-neutral-800">
      {(["expense", "income"] as const).map((opt) => {
        const active = value === opt;
        return (
          <button key={opt} type="button" onClick={() => onChange(opt)}
            className="relative rounded-full px-4 py-1.5 text-xs font-medium transition-colors"
            style={active ? { backgroundColor: accent.hex, color: "white" } : { color: undefined }}
          >
            {opt === "expense" ? "支出" : "收入"}
          </button>
        );
      })}
    </div>
  );
}

function SelectRow({ label, value, options, onChange, accent }: {
  label: string; value: string;
  options: { id: string; name: string; isDefault?: boolean }[];
  onChange: (id: string) => void; accent: Accent;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.id === value);
  return (
    <div className="relative">
      <div className="text-xs text-neutral-500 mb-1.5">{label}</div>
      <button type="button" onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between rounded-xl bg-neutral-100 px-4 py-3 text-sm text-neutral-700 hover:bg-neutral-200 transition-colors dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700">
        <span className="flex items-center gap-2">
          {selected?.isDefault && <span className="text-amber-500 text-xs">⭐</span>}
          {selected?.name ?? "选择账户"}
        </span>
        <ChevronDown className={`size-4 text-neutral-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -4, height: 0 }} transition={{ duration: 0.2, ease }}
            className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl bg-white ring-1 ring-neutral-200 shadow-lg dark:bg-neutral-900 dark:ring-neutral-700">
            {options.map((opt) => (
              <button key={opt.id} type="button"
                onClick={() => { onChange(opt.id); setOpen(false); }}
                className={`w-full px-4 py-2.5 text-left text-sm transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-2 ${
                  opt.id === value ? "font-medium" : "text-neutral-600 dark:text-neutral-400"
                }`}
                style={opt.id === value ? { color: accent.hex } : undefined}>
                {opt.isDefault && <span className="text-amber-500 text-xs">⭐</span>}
                {opt.name}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function BookkeepingUI({ categories, incomeCategories, defaultAssetAccountId, defaultAccountId, allAccounts, prompts = {}, tags: allTags }: Props) {
  const [transactionType, setTransactionType] = useState<"expense" | "income">("expense");
  const [mode, setMode] = useState<"minimal" | "professional">("minimal");
  const [showAllCats, setShowAllCats] = useState(false);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Smart Tag (Minimal Mode)
  const [tagName, setTagName] = useState("");
  const [suggestedTags, setSuggestedTags] = useState<{ id: string; name: string; color: string }[]>([]);

  // Professional mode fields
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [outflowAccount, setOutflowAccount] = useState("");
  const [inflowAccount, setInflowAccount] = useState(defaultAccountId);

  // Tags (Pro Mode)
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showTagPicker, setShowTagPicker] = useState(false);

  // Installment
  const [enableInstallment, setEnableInstallment] = useState(false);
  const [instMonths, setInstMonths] = useState(3);
  const [instInterest, setInstInterest] = useState("");

  // Recurring
  const [enableRecurring, setEnableRecurring] = useState(false);
  const [recurFreq, setRecurFreq] = useState<"Monthly" | "Weekly" | "Yearly" | "Daily">("Monthly");

  // Fetch tag suggestions when category changes
  useEffect(() => {
    if (selectedCategory) {
      (async () => {
        const { getTopTagsByCategory } = await import("@/lib/ledger");
        const tags = await getTopTagsByCategory(selectedCategory, 5);
        setSuggestedTags(tags);
      })();
    } else {
      setSuggestedTags([]);
    }
  }, [selectedCategory]);

  const accent = accentMap[transactionType];
  const activeCategories = transactionType === "expense" ? categories : incomeCategories;
  const displayedCategories = showAllCats ? activeCategories : activeCategories.slice(0, 5);

  const [state, formAction, pending] = useActionState<State, FormData>(async () => {
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) return { success: false, error: "请输入有效金额" };
    if (mode === "minimal") {
      if (!selectedCategory) return { success: false, error: "请选择分类" };
      if (tagName.trim()) {
        const { createTagIfNotExists, createDoubleEntryTransaction } = await import("@/lib/ledger");
        const tag = await createTagIfNotExists(tagName.trim());
        await createDoubleEntryTransaction({
          date: new Date(),
          description: note || "快速记账",
          tagIds: tag ? [tag.id] : undefined,
          entries: [
            { accountId: selectedCategory, amount: -parsed },
            { accountId: defaultAssetAccountId, amount: parsed },
          ],
        });
      } else {
        await quickEntry(note || "快速记账", parsed, selectedCategory, defaultAssetAccountId);
      }
    } else {
      if (!outflowAccount || !inflowAccount) return { success: false, error: "请选择出入账户" };
      const isExpense = transactionType === "expense";
      await createDoubleEntryTransaction({
        date: new Date(txDate),
        description: note || "专业记账",
        tagIds: selectedTags.length > 0 ? selectedTags : undefined,
        installment: enableInstallment ? { totalMonths: instMonths, interestRate: instInterest ? parseFloat(instInterest) : undefined } : undefined,
        recurring: enableRecurring ? { frequency: recurFreq, nextExecutionDate: new Date(txDate) } : undefined,
        entries: [
          { accountId: isExpense ? outflowAccount : inflowAccount, amount: isExpense ? -parsed : parsed },
          { accountId: isExpense ? inflowAccount : outflowAccount, amount: isExpense ? parsed : -parsed },
        ],
      });
    }
    return { success: true };
  }, { success: false });

  useEffect(() => {
    if (state.success) {
      setAmount(""); setNote(""); setSelectedCategory(null); setTagName(""); setSuggestedTags([]);
      setSelectedTags([]);
      setEnableInstallment(false); setEnableRecurring(false);
      const timer = setTimeout(() => inputRef.current?.focus(), 1400);
      return () => clearTimeout(timer);
    }
  }, [state.success]);

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    const m = val.match(/^(\d+(?:\.\d{0,2})?)\s*(.*)$/);
    if (m) { setAmount(m[1]); setNote(m[2]); } else { setAmount(""); setNote(val); }
  }

  function handleConfirm() {
    const valid = mode === "minimal" ? amount && selectedCategory && !pending : amount && outflowAccount && inflowAccount && !pending;
    if (valid) formAction(new FormData());
  }

  const canSubmit = mode === "minimal" ? !!(amount && selectedCategory && !pending) : !!(amount && outflowAccount && inflowAccount && !pending);

  function toggleTag(id: string) {
    setSelectedTags((prev) => prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]);
  }

  return (
    <motion.div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col items-center px-5 pt-8 pb-8 sm:max-w-xl md:max-w-2xl lg:max-w-4xl lg:px-8"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, ease }}>
      {/* Top bar */}
      <div className="flex w-full max-w-xl lg:max-w-2xl items-center justify-between mb-8">
        <SegmentedCtrl value={transactionType} onChange={setTransactionType} accent={accent} />
        <button type="button" onClick={() => setMode(mode === "minimal" ? "professional" : "minimal")}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
            mode === "professional" ? "bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200"
              : "text-neutral-400 hover:text-neutral-600 dark:text-neutral-500 dark:hover:text-neutral-300"
          }`}>
          <Settings2 className="size-3.5" /> 专业
        </button>
      </div>

      <AnimatePresence mode="wait">
        {state.success ? (
          <motion.div key="success" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.4, ease }}
            className="flex flex-col items-center justify-center pt-32">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className="flex size-20 items-center justify-center rounded-full" style={{ backgroundColor: `${accent.hex}15` }}>
              <Check className="size-10" style={{ color: accent.hex }} />
            </motion.div>
            <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }} className="mt-5 text-base text-neutral-500">
              {note || "记账"} &yen;{amount} 已记录
            </motion.p>
          </motion.div>
        ) : (
          <motion.div key="input" className="flex w-full flex-col items-center"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}>
            {/* Hero Input */}
            <div className="w-full max-w-xl lg:max-w-2xl space-y-1">
              <div className={`relative transition-all duration-300 ${focused ? "-translate-y-1" : ""}`}>
                <div className="flex items-baseline gap-1">
                  <span className="text-[42px] font-light leading-none tracking-tight transition-colors duration-300 sm:text-6xl md:text-7xl lg:text-8xl"
                    style={{ color: focused ? `${accent.hex}66` : amount ? accent.hex : undefined }}>
                    &yen;
                  </span>
                  <input ref={inputRef}
                    value={note ? `${amount} ${note}` : amount || note}
                    onChange={handleInputChange}
                    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                    onKeyDown={(e) => e.key === "Enter" && handleConfirm()}
                    placeholder="0"
                    className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[42px] font-light leading-none tracking-tight outline-none placeholder:text-neutral-200 sm:text-6xl md:text-7xl lg:text-8xl dark:placeholder:text-neutral-700"
                    style={{ color: amount ? accent.hex : undefined }} />
                </div>
                <div className="mt-1 h-0.5 transition-all duration-500"
                  style={{ backgroundColor: focused ? `${accent.hex}99` : "oklch(0.922 0 0)" }} />
              </div>
              {state.error && <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-xs text-red-500">{state.error}</motion.p>}
            </div>

            {/* Professional Mode panels */}
            <AnimatePresence>
              {mode === "professional" && (
                <motion.div key="pro-fields" initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.35, ease }} className="w-full max-w-xl lg:max-w-2xl overflow-hidden">
                  <div className="mt-6 space-y-4">
                    {/* Date */}
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-neutral-500 mb-1.5"><CalendarDays className="size-3.5" /> 日期</div>
                      <input type="date" value={txDate} onChange={(e) => setTxDate(e.target.value)}
                        className="w-full rounded-xl bg-neutral-100 px-4 py-3 text-sm text-neutral-700 outline-none dark:bg-neutral-800 dark:text-neutral-200" />
                    </div>
                    {/* Accounts */}
                    {transactionType === "expense" ? (
                      <><SelectRow label="支出账户 (借)" value={outflowAccount} options={allAccounts} onChange={setOutflowAccount} accent={accent} />
                        <SelectRow label="资金账户 (贷)" value={inflowAccount} options={allAccounts} onChange={setInflowAccount} accent={accent} /></>
                    ) : (
                      <><SelectRow label="收入账户 (贷)" value={inflowAccount} options={allAccounts} onChange={setInflowAccount} accent={accent} />
                        <SelectRow label="资金账户 (借)" value={outflowAccount} options={allAccounts} onChange={setOutflowAccount} accent={accent} /></>
                    )}

                    {/* Tag Selector */}
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-neutral-500 mb-1.5"><Tags className="size-3.5" /> 标签</div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedTags.map((tid) => {
                          const t = allTags.find((x) => x.id === tid);
                          if (!t) return null;
                          return (
                            <span key={tid} className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-white"
                              style={{ backgroundColor: t.color }}>
                              {t.name}
                              <button onClick={() => toggleTag(tid)}><X className="size-3" /></button>
                            </span>
                          );
                        })}
                        <button type="button" onClick={() => setShowTagPicker(!showTagPicker)}
                          className="flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700">
                          <Plus className="size-3" /> {selectedTags.length === 0 ? "添加标签" : ""}
                        </button>
                      </div>
                      <AnimatePresence>
                        {showTagPicker && (
                          <motion.div initial={{ opacity: 0, y: -4, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }}
                            exit={{ opacity: 0, y: -4, height: 0 }} transition={{ duration: 0.2, ease }}
                            className="mt-2 flex flex-wrap gap-1.5 overflow-hidden">
                            {allTags.filter((t) => !selectedTags.includes(t.id)).map((t) => (
                              <button key={t.id} type="button" onClick={() => { toggleTag(t.id); setShowTagPicker(false); }}
                                className="rounded-full px-2.5 py-1 text-xs font-medium text-white transition-transform hover:scale-105"
                                style={{ backgroundColor: t.color }}>
                                {t.name}
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Installment Toggle */}
                    <div>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="flex items-center gap-1.5 text-xs text-neutral-500"><Percent className="size-3.5" /> 分期支付</span>
                        <div onClick={() => setEnableInstallment(!enableInstallment)}
                          className={`relative h-5 w-9 rounded-full transition-colors ${enableInstallment ? "bg-emerald-500" : "bg-neutral-300 dark:bg-neutral-600"}`}>
                          <motion.div className="absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm"
                            animate={{ x: enableInstallment ? 16 : 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} />
                        </div>
                      </label>
                      <AnimatePresence>
                        {enableInstallment && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25, ease }} className="mt-3 space-y-3 overflow-hidden">
                            <div>
                              <div className="text-xs text-neutral-500 mb-1.5">分期月数: {instMonths}</div>
                              <input type="range" min={2} max={36} value={instMonths}
                                onChange={(e) => setInstMonths(Number(e.target.value))}
                                className="w-full accent-emerald-500" />
                              <div className="flex justify-between text-[10px] text-neutral-400"><span>2月</span><span>36月</span></div>
                            </div>
                            <div>
                              <div className="text-xs text-neutral-500 mb-1">手续费/利率 (%)</div>
                              <input value={instInterest} onChange={(e) => setInstInterest(e.target.value)}
                                placeholder="0"
                                className="w-full rounded-xl bg-neutral-100 px-4 py-2.5 text-sm outline-none dark:bg-neutral-800" />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Recurring Toggle */}
                    <div>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="flex items-center gap-1.5 text-xs text-neutral-500"><Repeat className="size-3.5" /> 重复交易</span>
                        <div onClick={() => setEnableRecurring(!enableRecurring)}
                          className={`relative h-5 w-9 rounded-full transition-colors ${enableRecurring ? "bg-emerald-500" : "bg-neutral-300 dark:bg-neutral-600"}`}>
                          <motion.div className="absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm"
                            animate={{ x: enableRecurring ? 16 : 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} />
                        </div>
                      </label>
                      <AnimatePresence>
                        {enableRecurring && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25, ease }} className="mt-3 overflow-hidden">
                            <div className="flex gap-2">
                              {(["Daily", "Weekly", "Monthly", "Yearly"] as const).map((f) => (
                                <button key={f} type="button" onClick={() => setRecurFreq(f)}
                                  className={`flex-1 rounded-xl py-2 text-xs font-medium transition-colors ${
                                    recurFreq === f ? "bg-neutral-900 text-white dark:bg-white dark:text-black" : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400"
                                  }`}>
                                  {{ Daily: "每天", Weekly: "每周", Monthly: "每月", Yearly: "每年" }[f]}
                                </button>
                              ))}
                            </div>
                            <div className="mt-2 text-xs text-neutral-400 text-center">
                              下次执行: {new Date(txDate).toLocaleDateString("zh-CN")}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Categories */}
            <div className="mt-8 w-full max-w-xl lg:max-w-2xl space-y-3" style={{ display: mode === "professional" ? "none" : undefined }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  {transactionType === "expense" ? "支出分类" : "收入分类"}
                </span>
              </div>
              <motion.div layout className="flex flex-wrap gap-2">
                {activeCategories.length === 0 && (
                  <p className="text-xs text-neutral-400">暂无分类</p>
                )}
                {displayedCategories.map((cat, i) => (
                  <motion.button key={cat.id} layout
                    initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.025, ease }}
                    type="button" onClick={() => { setSelectedCategory(cat.id); inputRef.current?.focus(); }}
                    whileTap={{ scale: 0.93 }}
                    className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-all ${
                      selectedCategory === cat.id ? "text-white shadow-sm" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
                    }`}
                    style={selectedCategory === cat.id ? { backgroundColor: accent.hex } : undefined}>
                    {cat.icon}{cat.label}
                  </motion.button>
                ))}
                {activeCategories.length > 5 && (
                  <motion.button layout type="button" onClick={() => setShowAllCats(!showAllCats)}
                    whileTap={{ scale: 0.93 }}
                    className="flex items-center gap-1 rounded-full bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700">
                    {showAllCats ? "收起" : `+${activeCategories.length - 5}`}
                    <ChevronDown className={`size-3.5 transition-transform ${showAllCats ? "rotate-180" : ""}`} />
                  </motion.button>
                )}
              </motion.div>
            </div>

            {/* Smart Tag */}
            <div className="mt-8 w-full max-w-xl lg:max-w-2xl space-y-2">
              <input value={tagName} onChange={(e) => setTagName(e.target.value)}
                placeholder={selectedCategory ? "钱花到哪里了？(可选)" : "钱花到哪里了？(可选)"}
                className="w-full border-0 bg-transparent p-0 text-sm text-neutral-500 outline-none placeholder:text-neutral-300 dark:placeholder:text-neutral-600" />
              <div className="h-px bg-neutral-100 dark:bg-neutral-800" />
              <AnimatePresence mode="wait">
                {selectedCategory && !tagName.trim() && suggestedTags.length > 0 && (
                  <motion.div key={selectedCategory} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
                    className="flex flex-wrap gap-1.5">
                    {suggestedTags.map((t) => (
                      <button key={t.id} type="button" onClick={() => setTagName(t.name)}
                        className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700 transition-colors">
                        {t.name}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Note */}
            <div className="mt-6 w-full max-w-xl lg:max-w-2xl">
              <input value={note} onChange={(e) => setNote(e.target.value)}
                placeholder={selectedCategory ? prompts[selectedCategory] || "添加备注..." : "添加备注..."}
                className="w-full border-0 bg-transparent p-0 text-sm text-neutral-500 outline-none placeholder:text-neutral-300 dark:placeholder:text-neutral-600" />
              <div className="mt-1 h-px bg-neutral-100 dark:bg-neutral-800" />
            </div>

            {/* Confirm */}
            <div className="mt-6 w-full max-w-xl lg:max-w-2xl">
              <motion.button type="button" disabled={!canSubmit} onClick={handleConfirm}
                whileTap={canSubmit ? { scale: 0.96 } : undefined} whileHover={canSubmit ? { scale: 1.01 } : undefined}
                className={`group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl py-4 text-base font-medium text-white transition-all duration-300 ${
                  canSubmit ? "shadow-lg hover:shadow-xl" : "cursor-not-allowed opacity-40"
                }`}
                style={{ backgroundColor: canSubmit ? accent.hex : "oklch(0.922 0 0)" }}>
                {pending ? (
                  <><motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    className="size-4 rounded-full border-2 border-white/30 border-t-white" /> 记账中...</>
                ) : (
                  <>{mode === "minimal" ? "确认记账" : "确认分录"} <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></>
                )}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
