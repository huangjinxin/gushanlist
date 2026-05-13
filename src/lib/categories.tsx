import type { ReactNode } from "react";

export type ExpenseCategory = {
  id: string;
  label: string;
  icon: ReactNode;
};

export type CategoryIds = {
  food: string;
  transport: string;
  shopping: string;
  entertainment: string;
  housing: string;
};

export type IncomeCategoryIds = {
  salary: string;
};

export const CATEGORY_LABELS = ["餐饮", "交通", "购物", "娱乐", "居住"];

export function defaultCategories(ids: CategoryIds): ExpenseCategory[] {
  return [
    { id: ids.food, label: "餐饮", icon: <UtensilsIcon /> },
    { id: ids.transport, label: "交通", icon: <CarIcon /> },
    { id: ids.shopping, label: "购物", icon: <ShoppingBagIcon /> },
    { id: ids.entertainment, label: "娱乐", icon: <GamepadIcon /> },
    { id: ids.housing, label: "居住", icon: <HomeIcon /> },
  ];
}

export function defaultIncomeCategories(ids: IncomeCategoryIds): ExpenseCategory[] {
  return [
    { id: ids.salary, label: "工资", icon: <SalaryIcon /> },
  ];
}

function Icon({ children, viewBox = "0 0 24 24" }: { children: ReactNode; viewBox?: string }) {
  return (
    <svg className="size-3.5" viewBox={viewBox} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

function UtensilsIcon() {
  return (
    <Icon>
      <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" /><path d="M7 2v20" /><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
    </Icon>
  );
}

function CarIcon() {
  return (
    <Icon>
      <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2-4c-.3-.6-1-1-1.7-1H9.7c-.7 0-1.4.4-1.7 1L6 10l-2.5.1C2.7 10.3 2 11.1 2 12v3c0 .6.4 1 1 1h2" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" />
    </Icon>
  );
}

function ShoppingBagIcon() {
  return (
    <Icon>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" />
    </Icon>
  );
}

function GamepadIcon() {
  return (
    <Icon>
      <line x1="6" x2="10" y1="12" y2="12" /><line x1="8" x2="8" y1="10" y2="14" /><line x1="15" x2="15.01" y1="13" y2="13" /><line x1="18" x2="18.01" y1="11" y2="11" /><rect width="20" height="12" x="2" y="6" rx="2" />
    </Icon>
  );
}

function HomeIcon() {
  return (
    <Icon>
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
    </Icon>
  );
}

function SalaryIcon() {
  return (
    <Icon>
      <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </Icon>
  );
}
