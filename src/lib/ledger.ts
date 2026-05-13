"use server";

import { prisma, getCurrentUserId } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";

// Helper: combine system (userId=null) + user accounts
function userFilter(userId: string) {
  return { OR: [{ userId }, { userId: null }] };
}

// --- Types ---

type EntryInput = { accountId: string; amount: number; currencyCode?: string };
type InstallmentInput = { totalMonths: number; interestRate?: number };
type RecurringInput = { frequency: "Daily" | "Weekly" | "Monthly" | "Yearly"; nextExecutionDate: Date };
type CreateTransactionInput = {
  date: Date; description: string; currencyCode?: string;
  entries: [EntryInput, EntryInput, ...EntryInput[]];
  tagIds?: string[]; installment?: InstallmentInput; recurring?: RecurringInput;
};

// --- Core ---

export async function createDoubleEntryTransaction(input: CreateTransactionInput) {
  const userId = await getCurrentUserId();
  const net = input.entries.reduce((s, e) => s + e.amount, 0);
  if (Math.abs(net) > 0.001) throw new Error(`借贷不平衡: ${net.toFixed(2)}`);

  return prisma.$transaction(async (tx) => {
    return tx.transaction.create({
      data: {
        userId,
        date: input.date,
        description: input.description,
        currencyCode: input.currencyCode ?? "CNY",
        entries: { create: input.entries.map((e) => ({ accountId: e.accountId, amount: new Prisma.Decimal(e.amount), currencyCode: e.currencyCode })) },
        tags: input.tagIds?.length ? { create: input.tagIds.map((tagId) => ({ tagId })) } : undefined,
        installment: input.installment ? { create: { totalMonths: input.installment.totalMonths, currentMonth: 1, interestRate: input.installment.interestRate ? new Prisma.Decimal(input.installment.interestRate) : undefined } } : undefined,
        recurring: input.recurring ? { create: { frequency: input.recurring.frequency, nextExecutionDate: input.recurring.nextExecutionDate } } : undefined,
      },
      include: { entries: true, tags: { include: { tag: true } }, installment: true, recurring: true },
    });
  });
}

export async function quickEntry(description: string, amount: number, expenseAccountId: string, assetAccountId: string) {
  return createDoubleEntryTransaction({
    date: new Date(), description,
    entries: [
      { accountId: expenseAccountId, amount: -Math.abs(amount) },
      { accountId: assetAccountId, amount: Math.abs(amount) },
    ],
  });
}

// --- Queries ---

export type TransactionFilter = {
  type?: "expense" | "income"; accountId?: string; categoryId?: string;
  tagIds?: string[]; dateFrom?: Date; dateTo?: Date; search?: string; limit?: number;
};
export type TransactionItem = {
  id: string; date: Date; description: string; amount: number;
  categoryName: string; counterpartyName: string;
  tags: { id: string; name: string; color: string }[];
};

export async function getTransactions(filter: TransactionFilter = {}): Promise<TransactionItem[]> {
  const userId = await getCurrentUserId();
  const where: any = { userId };
  const entryWhere: any = {};

  if (filter.categoryId) entryWhere.accountId = filter.categoryId;
  if (filter.type === "expense") entryWhere.amount = { lt: 0 };
  else if (filter.type === "income") entryWhere.amount = { gt: 0 };
  if (filter.dateFrom || filter.dateTo) { where.date = {}; if (filter.dateFrom) where.date.gte = filter.dateFrom; if (filter.dateTo) where.date.lte = filter.dateTo; }
  if (filter.search) where.description = { contains: filter.search, mode: "insensitive" };
  if (filter.tagIds?.length) where.tags = { some: { tagId: { in: filter.tagIds } } };
  if (Object.keys(entryWhere).length > 0) where.entries = { some: entryWhere };

  const transactions = await prisma.transaction.findMany({
    where, take: filter.limit ?? 50, orderBy: { date: "desc" },
    include: { entries: { include: { account: true } }, tags: { include: { tag: true } } },
  });

  return transactions.map((t) => {
    const negEntry = t.entries.find((e) => e.amount.isNegative());
    const posEntry = t.entries.find((e) => e.amount.isPositive());
    return {
      id: t.id, date: t.date, description: t.description,
      amount: Number(negEntry?.amount ?? posEntry?.amount ?? 0),
      categoryName: negEntry?.account.name ?? posEntry?.account.name ?? "未知",
      counterpartyName: posEntry?.account.name ?? negEntry?.account.name ?? "",
      tags: t.tags.map((tt) => ({ id: tt.tag.id, name: tt.tag.name, color: tt.tag.color })),
    };
  });
}

export async function getRecentTransactions(limit = 5): Promise<TransactionItem[]> {
  return getTransactions({ limit });
}

export type DailyExpense = { day: number; total: number };
export async function getDailyExpenses(year: number, month: number): Promise<DailyExpense[]> {
  const userId = await getCurrentUserId();
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);
  const entries = await prisma.entry.findMany({
    where: { amount: { lt: 0 }, transaction: { userId, date: { gte: start, lte: end } } },
    include: { transaction: true },
  });
  const daysInMonth = end.getDate();
  const daily: Record<number, number> = {};
  for (let d = 1; d <= daysInMonth; d++) daily[d] = 0;
  for (const e of entries) daily[e.transaction.date.getDate()] += Number(-e.amount);
  return Object.entries(daily).map(([day, total]) => ({ day: Number(day), total: Math.round(total * 100) / 100 }));
}

export type CategoryExpense = { name: string; total: number };
export async function getExpenseDistribution(year: number, month: number): Promise<CategoryExpense[]> {
  const userId = await getCurrentUserId();
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);
  const entries = await prisma.entry.findMany({
    where: { amount: { lt: 0 }, transaction: { userId, date: { gte: start, lte: end } } },
    include: { account: true },
  });
  const grouped: Record<string, number> = {};
  for (const e of entries) grouped[e.account.name] = (grouped[e.account.name] ?? 0) + Number(-e.amount);
  return Object.entries(grouped).map(([name, total]) => ({ name, total: Math.round(total * 100) / 100 })).sort((a, b) => b.total - a.total);
}

export type AccountBalance = { id: string; name: string; balance: number; isDefault: boolean };
export async function getAccountBalances(): Promise<AccountBalance[]> {
  const userId = await getCurrentUserId();
  const accounts = await prisma.account.findMany({
    where: { ...userFilter(userId), parentId: { not: null } },
    include: { entries: { where: { transaction: { userId } } } },
  });
  return accounts.map((a) => ({
    id: a.id, name: a.name, isDefault: a.isDefault,
    balance: Math.round(a.entries.reduce((s, e) => s + Number(e.amount), 0) * 100) / 100,
  }));
}

// --- Delete / Recover ---

export async function deleteTransaction(id: string) {
  const userId = await getCurrentUserId();
  return prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.findUnique({ where: { id }, include: { entries: { include: { account: true } } } });
    if (!transaction || transaction.userId !== userId) throw new Error("交易不存在");
    await tx.deletedTransaction.create({
      data: {
        userId, originalId: transaction.id, description: transaction.description,
        date: transaction.date, currencyCode: transaction.currencyCode,
        entriesJson: JSON.stringify(transaction.entries.map((e) => ({ accountId: e.accountId, accountName: e.account.name, amount: Number(e.amount), currencyCode: e.currencyCode }))),
      },
    });
    await tx.entry.deleteMany({ where: { transactionId: id } });
    await tx.transaction.delete({ where: { id } });
  });
}

export async function getDeletedTransactions() {
  const userId = await getCurrentUserId();
  return prisma.deletedTransaction.findMany({ where: { userId, recoveredAt: null }, orderBy: { deletedAt: "desc" }, take: 50 });
}

export async function recoverTransaction(id: string) {
  const userId = await getCurrentUserId();
  return prisma.$transaction(async (tx) => {
    const deleted = await tx.deletedTransaction.findUniqueOrThrow({ where: { id } });
    if (deleted.userId !== userId) throw new Error("无权操作");
    const entries = JSON.parse(deleted.entriesJson) as Array<{ accountId: string; amount: number; currencyCode?: string }>;
    await tx.transaction.create({
      data: {
        id: deleted.originalId, userId, date: deleted.date, description: deleted.description,
        currencyCode: deleted.currencyCode,
        entries: { create: entries.map((e) => ({ accountId: e.accountId, amount: e.amount, currencyCode: e.currencyCode })) },
      },
    });
    await tx.deletedTransaction.update({ where: { id }, data: { recoveredAt: new Date() } });
  });
}

// --- Account CRUD ---

export async function getAllAccounts() {
  const userId = await getCurrentUserId();
  return prisma.account.findMany({
    where: userFilter(userId),
    orderBy: [{ type: "asc" }, { name: "asc" }],
    include: { parent: true, _count: { select: { children: true } } },
  });
}

export async function createAccount(data: { name: string; type: "Assets" | "Liabilities" | "Equity" | "Revenue" | "Expense"; parentId?: string }) {
  const userId = await getCurrentUserId();
  return prisma.account.create({ data: { ...data, userId } });
}

export async function updateAccount(id: string, data: { name?: string; parentId?: string | null; prompt?: string | null; isDefault?: boolean }) {
  const userId = await getCurrentUserId();
  const account = await prisma.account.findFirst({ where: { id, ...userFilter(userId) } });
  if (!account) throw new Error("账户不存在");
  return prisma.account.update({ where: { id }, data });
}

export async function setDefaultAccount(id: string) {
  const userId = await getCurrentUserId();
  return prisma.$transaction(async (tx) => {
    await tx.account.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
    await tx.account.update({ where: { id, userId }, data: { isDefault: true } });
  });
}

export async function deleteAccount(id: string) {
  const userId = await getCurrentUserId();
  const acct = await prisma.account.findFirst({ where: { id, ...userFilter(userId) } });
  if (!acct) throw new Error("账户不存在");
  if (acct.userId === null) throw new Error("系统预置账户不能删除");
  const count = await prisma.entry.count({ where: { accountId: id } });
  if (count > 0) throw new Error("该账户下有交易记录，无法删除");
  return prisma.account.delete({ where: { id } });
}

// --- Tag CRUD ---

export async function getTags() {
  const userId = await getCurrentUserId();
  return prisma.tag.findMany({ where: userFilter(userId), orderBy: { name: "asc" } });
}

export async function createTag(data: { name: string; color?: string }) {
  const userId = await getCurrentUserId();
  return prisma.tag.create({ data: { name: data.name, color: data.color ?? "#6b7280", userId } });
}

export async function deleteTag(id: string) {
  const userId = await getCurrentUserId();
  const tag = await prisma.tag.findFirst({ where: { id, userId } });
  if (!tag) throw new Error("标签不存在");
  return prisma.tag.delete({ where: { id } });
}

// --- Category queries ---

export async function getExpenseAccounts() {
  const userId = await getCurrentUserId();
  return prisma.account.findMany({
    where: { ...userFilter(userId), type: "Expense", parentId: { not: null } },
    orderBy: { name: "asc" },
  });
}

export async function getIncomeAccounts() {
  const userId = await getCurrentUserId();
  return prisma.account.findMany({
    where: { ...userFilter(userId), type: "Revenue", parentId: { not: null } },
    orderBy: { name: "asc" },
  });
}

export async function getCategoryPrompts() {
  const userId = await getCurrentUserId();
  const accounts = await prisma.account.findMany({
    where: { ...userFilter(userId), type: "Expense", parentId: { not: null }, prompt: { not: null } },
    select: { id: true, name: true, prompt: true },
  });
  return Object.fromEntries(accounts.map((a) => [a.id, a.prompt!]));
}

export async function getDefaultAccount() {
  const userId = await getCurrentUserId();
  return prisma.account.findFirst({ where: { userId, isDefault: true, parentId: { not: null } } });
}

// --- Smart Tag Suggestions ---

export async function getTopTagsByCategory(categoryId: string, limit = 5) {
  const userId = await getCurrentUserId();
  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      entries: { some: { accountId: categoryId } },
      tags: { some: {} },
    },
    select: { tags: { select: { tag: { select: { id: true, name: true, color: true } } } } },
    orderBy: { date: "desc" }, take: 100,
  });
  const freq: Record<string, { id: string; name: string; color: string; count: number }> = {};
  for (const tx of transactions) for (const tt of tx.tags) {
    const key = tt.tag.id;
    if (!freq[key]) freq[key] = { ...tt.tag, count: 0 };
    freq[key].count++;
  }
  return Object.values(freq).sort((a, b) => b.count - a.count).slice(0, limit);
}

export async function createTagIfNotExists(name: string) {
  const userId = await getCurrentUserId();
  name = name.trim();
  if (!name) return null;
  const existing = await prisma.tag.findFirst({ where: { name, userId } });
  if (existing) return existing;
  const colors = ["#6b7280", "#f59e0b", "#ec4899", "#3b82f6", "#8b5cf6", "#14b8a6", "#f97316", "#ef4444"];
  return prisma.tag.create({ data: { name, color: colors[Math.floor(Math.random() * colors.length)], userId } });
}

// --- Admin ---

export async function getAllUsers() {
  return prisma.user.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, username: true, role: true, createdAt: true, _count: { select: { transactions: true } } } });
}

export async function createUser(data: { username: string; password: string; role: "ADMIN" | "USER" }) {
  const bcrypt = await import("bcryptjs");
  const hash = await bcrypt.hash(data.password, 10);
  return prisma.user.create({ data: { username: data.username, passwordHash: hash, role: data.role } });
}

export async function getSystemStats() {
  const [totalTx, totalUsers, totalAccounts] = await Promise.all([
    prisma.transaction.count(),
    prisma.user.count(),
    prisma.account.count({ where: { userId: { not: null } } }),
  ]);
  return { transactions: totalTx, users: totalUsers, accounts: totalAccounts };
}
