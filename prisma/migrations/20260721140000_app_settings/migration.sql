-- CreateTable
CREATE TABLE "app_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "brand_name" TEXT NOT NULL DEFAULT 'MESSI',
    "brand_tagline" TEXT NOT NULL DEFAULT 'Printing Press',
    "color_ink" TEXT NOT NULL DEFAULT '#0A1628',
    "color_ink_soft" TEXT NOT NULL DEFAULT '#152238',
    "color_brand" TEXT NOT NULL DEFAULT '#E8B923',
    "color_brand_dark" TEXT NOT NULL DEFAULT '#C99A12',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("id")
);
