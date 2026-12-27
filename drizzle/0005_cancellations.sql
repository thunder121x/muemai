ALTER TYPE "public"."booking_status" ADD VALUE 'cancelled';--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "cancelled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "refund_satang" integer;