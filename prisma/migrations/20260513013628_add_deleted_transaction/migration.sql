-- CreateTable
CREATE TABLE "deleted_transactions" (
    "id" TEXT NOT NULL,
    "originalId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "currencyCode" TEXT NOT NULL DEFAULT 'CNY',
    "entriesJson" TEXT NOT NULL,
    "deletedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recoveredAt" TIMESTAMP(3),

    CONSTRAINT "deleted_transactions_pkey" PRIMARY KEY ("id")
);
