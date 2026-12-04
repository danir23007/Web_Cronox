-- Additive, opt-in metadata only. No historical stock, cost or sales writes.
ALTER TABLE "InventoryLot" ADD COLUMN "backInStockEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "InventoryLot" ADD COLUMN "backInStockDate" DATE;
ALTER TABLE "InventoryLot" ADD CONSTRAINT "InventoryLot_back_in_stock_later_edition"
  CHECK (NOT "backInStockEnabled" OR COALESCE(number, 0) >= 2);

-- Capture the first unavailable -> available transition in every stock path
-- (receipts, adjustments and returns). Never overwrite a recorded date.
CREATE FUNCTION cronox_back_in_stock_received() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE previous_available INTEGER := 0; total_available BIGINT;
BEGIN
  IF TG_OP = 'UPDATE' THEN previous_available := OLD.available; END IF;
  IF NEW.available <= previous_available THEN RETURN NEW; END IF;
  PERFORM id FROM "InventoryLot" WHERE id = NEW."lotId" FOR UPDATE;
  -- Inactive sizes do not constitute a return to purchasable stock. For the
  -- active edition use the live projection; other editions use their profile.
  IF NOT EXISTS (
    SELECT 1 FROM "InventoryLot" l JOIN "Product" p ON p.id=l."productId"
    JOIN "ProductVariant" v ON v.id=NEW."variantId"
    WHERE l.id=NEW."lotId" AND CASE WHEN p."activeLotId"=l.id THEN v."isActive"
      ELSE EXISTS (SELECT 1 FROM jsonb_array_elements(l.profile->'variants') x
        WHERE (x->>'id')::int=v.id AND COALESCE((x->>'isActive')::boolean,true)) END
  ) THEN RETURN NEW; END IF;
  SELECT COALESCE(sum(s.available), 0) INTO total_available
    FROM "InventoryLotSlice" s JOIN "InventoryLot" l ON l.id=s."lotId"
    JOIN "Product" p ON p.id=l."productId" JOIN "ProductVariant" v ON v.id=s."variantId"
    WHERE s."lotId"=NEW."lotId" AND CASE WHEN p."activeLotId"=l.id THEN v."isActive"
      ELSE EXISTS (SELECT 1 FROM jsonb_array_elements(l.profile->'variants') x
        WHERE (x->>'id')::int=v.id AND COALESCE((x->>'isActive')::boolean,true)) END;
  IF total_available - NEW.available + previous_available <= 0 THEN
    UPDATE "InventoryLot" SET "backInStockDate" = (CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Madrid')::date
      WHERE id = NEW."lotId" AND number >= 2 AND "backInStockEnabled" AND "backInStockDate" IS NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER lot_back_in_stock_received AFTER INSERT OR UPDATE OF available ON "InventoryLotSlice"
  FOR EACH ROW EXECUTE FUNCTION cronox_back_in_stock_received();
