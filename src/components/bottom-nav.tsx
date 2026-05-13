"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Receipt, PieChart, Wallet, PlusCircle, Settings2 } from "lucide-react";

const tabs = [
  { href: "/", label: "记账", icon: PlusCircle },
  { href: "/transactions", label: "交易", icon: Receipt },
  { href: "/categories", label: "分类", icon: PieChart },
  { href: "/accounts", label: "账户", icon: Wallet },
  { href: "/settings", label: "设置", icon: Settings2 },
];

export function BottomNav() {
  const pathname = usePathname();

  if (pathname === "/login" || pathname.startsWith("/api/")) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-neutral-200 bg-white/80 backdrop-blur-xl dark:border-neutral-800 dark:bg-neutral-950/80">
      <div className="mx-auto flex max-w-lg items-center justify-around px-2 py-1.5 sm:max-w-xl md:max-w-2xl lg:max-w-4xl">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium transition-colors ${
                active
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-neutral-400 hover:text-neutral-600 dark:text-neutral-500 dark:hover:text-neutral-300"
              }`}
            >
              <tab.icon className="size-5" />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
