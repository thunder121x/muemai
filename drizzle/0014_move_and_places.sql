ALTER TABLE "houses" ADD COLUMN "latitude" double precision;--> statement-breakpoint
ALTER TABLE "houses" ADD COLUMN "longitude" double precision;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "moved_at" timestamp with time zone;