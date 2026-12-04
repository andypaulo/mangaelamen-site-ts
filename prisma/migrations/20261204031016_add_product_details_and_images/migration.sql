-- AlterTable
ALTER TABLE "products" ADD COLUMN "author" TEXT;
ALTER TABLE "products" ADD COLUMN "genres" TEXT;
ALTER TABLE "products" ADD COLUMN "isbn" TEXT;
ALTER TABLE "products" ADD COLUMN "language" TEXT;
ALTER TABLE "products" ADD COLUMN "page_count" INTEGER;
ALTER TABLE "products" ADD COLUMN "publication_year" INTEGER;
ALTER TABLE "products" ADD COLUMN "publisher" TEXT;
ALTER TABLE "products" ADD COLUMN "series_name" TEXT;
ALTER TABLE "products" ADD COLUMN "volume" INTEGER;

-- CreateTable
CREATE TABLE "product_images" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "product_id" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "product_images_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "product_images_product_id_position_idx" ON "product_images"("product_id", "position");
