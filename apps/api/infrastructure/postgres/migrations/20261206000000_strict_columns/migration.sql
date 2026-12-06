-- Invariants Prisma cannot model, so the database refuses a row the domain could not load.

ALTER TABLE "restaurants"
  ADD CONSTRAINT "restaurants_reservation_duration_is_positive" CHECK ("reservation_duration_minutes" > 0),
  ADD CONSTRAINT "restaurants_slot_interval_is_positive" CHECK ("slot_interval_minutes" > 0),
  ADD CONSTRAINT "restaurants_no_show_threshold_is_positive" CHECK ("no_show_threshold" > 0);

-- "HH:mm" text compares in time order, so the shift check needs no cast.
ALTER TABLE "shifts"
  ADD CONSTRAINT "shifts_weekday_is_iso" CHECK ("weekday" BETWEEN 1 AND 7),
  ADD CONSTRAINT "shifts_opens_at_is_hh_mm" CHECK ("opens_at" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  ADD CONSTRAINT "shifts_closes_at_is_hh_mm" CHECK ("closes_at" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  ADD CONSTRAINT "shifts_closes_after_it_opens" CHECK ("closes_at" > "opens_at");

ALTER TABLE "tables"
  ADD CONSTRAINT "tables_capacity_is_positive" CHECK ("capacity" > 0);

ALTER TABLE "customers"
  ADD CONSTRAINT "customers_no_show_count_is_not_negative" CHECK ("no_show_count" >= 0);

ALTER TABLE "reservations"
  ADD CONSTRAINT "reservations_party_size_is_positive" CHECK ("party_size" > 0);
