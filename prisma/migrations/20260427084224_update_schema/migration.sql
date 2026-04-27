/*
  Warnings:

  - You are about to drop the column `maxUsage` on the `promo_codes` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "events" ADD COLUMN     "createdBy" TEXT;

-- AlterTable
ALTER TABLE "order_status_logs" ADD COLUMN     "operatorId" TEXT,
ADD COLUMN     "remark" TEXT;

-- AlterTable
ALTER TABLE "promo_codes" DROP COLUMN "maxUsage",
ADD COLUMN     "description" TEXT,
ADD COLUMN     "maxUses" INTEGER;

-- AlterTable
ALTER TABLE "tickets" ADD COLUMN     "isUsed" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "phone" TEXT;

-- CreateIndex
CREATE INDEX "order_status_logs_operatorId_idx" ON "order_status_logs"("operatorId");

-- AddForeignKey
ALTER TABLE "order_status_logs" ADD CONSTRAINT "order_status_logs_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_seatId_fkey" FOREIGN KEY ("seatId") REFERENCES "seats"("id") ON DELETE SET NULL ON UPDATE CASCADE;
