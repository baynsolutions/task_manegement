-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "completed_at" TIMESTAMP(3),
ADD COLUMN     "rated_at" TIMESTAMP(3),
ADD COLUMN     "rated_by_id" TEXT,
ADD COLUMN     "rating" INTEGER,
ADD COLUMN     "rating_note" TEXT;

-- CreateIndex
CREATE INDEX "tasks_rating_idx" ON "tasks"("rating");

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_rated_by_id_fkey" FOREIGN KEY ("rated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
