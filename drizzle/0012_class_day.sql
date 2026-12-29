ALTER TABLE "workshop_rounds" ADD COLUMN "finished_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "fee_basis_points" integer DEFAULT 1500 NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_fee_is_a_part" CHECK ("bookings"."fee_basis_points" between 0 and 10000);--> statement-breakpoint
-- Classes that are already over keep the stains they gave, at the same moment as before.
UPDATE "workshop_rounds" SET "finished_at" = "ends_at" WHERE "ends_at" <= now() AND "cancelled_at" IS NULL;
