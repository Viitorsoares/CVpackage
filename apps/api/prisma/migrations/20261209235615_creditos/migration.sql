-- CreateEnum
CREATE TYPE "CreditEntryType" AS ENUM ('PURCHASE', 'USAGE', 'ADJUSTMENT', 'REFUND');

-- CreateTable
CREATE TABLE "credit_entries" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "CreditEntryType" NOT NULL,
    "amount" INTEGER NOT NULL,
    "resume_id" UUID,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resume_unlocks" (
    "id" UUID NOT NULL,
    "resume_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "credit_entry_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resume_unlocks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "credit_entries_user_id_created_at_idx" ON "credit_entries"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "resume_unlocks_resume_id_key" ON "resume_unlocks"("resume_id");

-- CreateIndex
CREATE UNIQUE INDEX "resume_unlocks_credit_entry_id_key" ON "resume_unlocks"("credit_entry_id");

-- CreateIndex
CREATE INDEX "resume_unlocks_user_id_idx" ON "resume_unlocks"("user_id");

-- AddForeignKey
ALTER TABLE "credit_entries" ADD CONSTRAINT "credit_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_entries" ADD CONSTRAINT "credit_entries_resume_id_fkey" FOREIGN KEY ("resume_id") REFERENCES "resumes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_unlocks" ADD CONSTRAINT "resume_unlocks_resume_id_fkey" FOREIGN KEY ("resume_id") REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_unlocks" ADD CONSTRAINT "resume_unlocks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_unlocks" ADD CONSTRAINT "resume_unlocks_credit_entry_id_fkey" FOREIGN KEY ("credit_entry_id") REFERENCES "credit_entries"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- Regra do extrato: toda movimentação muda o saldo (nunca zero).
ALTER TABLE "credit_entries" ADD CONSTRAINT "credit_entries_amount_not_zero" CHECK ("amount" <> 0);
