-- DropIndex
DROP INDEX "reservations_customer_id_idx";

-- CreateIndex
CREATE INDEX "reservations_customer_id_starts_at_id_idx" ON "reservations"("customer_id", "starts_at", "id");
