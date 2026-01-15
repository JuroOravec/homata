-- Add slug column to Home table
ALTER TABLE "Home" ADD COLUMN "slug" TEXT;

-- Generate slugs for existing homes from their names
-- This uses a simple slug generation: lowercase, replace spaces with hyphens, remove special chars
UPDATE "Home" 
SET "slug" = LOWER(
  REGEXP_REPLACE(
    REGEXP_REPLACE(
      REGEXP_REPLACE(name, '[^a-zA-Z0-9\s-]', '', 'g'),
      '\s+', '-', 'g'
    ),
    '-+', '-', 'g'
  )
)
WHERE "slug" IS NULL;

-- Make slug unique and required
ALTER TABLE "Home" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "Home_slug_key" ON "Home"("slug");



