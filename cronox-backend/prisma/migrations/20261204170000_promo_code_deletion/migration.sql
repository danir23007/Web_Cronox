-- Preserve order/redemption references and reserve deleted code strings forever.
ALTER TABLE "PromoCode" ADD COLUMN "deletedAt" TIMESTAMP(3);
ALTER TABLE "PromoCode" ADD CONSTRAINT "PromoCode_deleted_inactive"
  CHECK ("deletedAt" IS NULL OR NOT "isActive");
