-- Overall budgets use a NULL categoryId. Existing category-specific budgets remain unchanged.
ALTER TABLE "budgets" ALTER COLUMN "categoryId" DROP NOT NULL;
ALTER TABLE "budgets" ADD COLUMN "alertThreshold" INTEGER NOT NULL DEFAULT 80;
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_alertThreshold_check" CHECK ("alertThreshold" >= 1 AND "alertThreshold" <= 100);
