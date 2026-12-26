CREATE TYPE "public"."booking_status" AS ENUM('held', 'confirmed', 'released');--> statement-breakpoint
CREATE TABLE "booking_guests" (
	"booking_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	CONSTRAINT "booking_guests_booking_id_position_pk" PRIMARY KEY("booking_id","position"),
	CONSTRAINT "booking_guests_position_after_first" CHECK ("booking_guests"."position" >= 2)
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"round_id" uuid NOT NULL,
	"status" "booking_status" DEFAULT 'held' NOT NULL,
	"people" integer NOT NULL,
	"price_satang" integer NOT NULL,
	"held_until" timestamp with time zone NOT NULL,
	"note_to_teacher" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_people_positive" CHECK ("bookings"."people" > 0),
	CONSTRAINT "bookings_price_positive" CHECK ("bookings"."price_satang" > 0)
);
--> statement-breakpoint
ALTER TABLE "booking_guests" ADD CONSTRAINT "booking_guests_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_round_id_workshop_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."workshop_rounds"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bookings_round_id_idx" ON "bookings" USING btree ("round_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_one_hold_per_user" ON "bookings" USING btree ("user_id") WHERE "bookings"."status" = 'held';