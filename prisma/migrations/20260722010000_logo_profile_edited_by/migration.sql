-- AlterTable
ALTER TABLE "app_settings" ADD COLUMN IF NOT EXISTS "logo_url" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "phone" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "job_title" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "bio" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "avatar_url" TEXT;

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN IF NOT EXISTS "edited_by_id" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "tasks_edited_by_id_idx" ON "tasks"("edited_by_id");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "tasks" ADD CONSTRAINT "tasks_edited_by_id_fkey"
    FOREIGN KEY ("edited_by_id") REFERENCES "users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
