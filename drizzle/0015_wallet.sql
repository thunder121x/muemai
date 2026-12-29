CREATE TYPE "public"."wallet_entry_kind" AS ENUM('topUp', 'payment', 'refund');--> statement-breakpoint
CREATE TABLE "wallet_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"kind" "wallet_entry_kind" NOT NULL,
	"amount_satang" integer NOT NULL,
	"top_up_id" uuid,
	"booking_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wallet_entries_top_up_id_unique" UNIQUE("top_up_id"),
	CONSTRAINT "wallet_entries_amount_fits_kind" CHECK (case when "wallet_entries"."kind" = 'payment' then "wallet_entries"."amount_satang" < 0 else "wallet_entries"."amount_satang" > 0 end),
	CONSTRAINT "wallet_entries_source_fits_kind" CHECK (case when "wallet_entries"."kind" = 'topUp' then "wallet_entries"."top_up_id" is not null and "wallet_entries"."booking_id" is null else "wallet_entries"."top_up_id" is null and "wallet_entries"."booking_id" is not null end)
);
--> statement-breakpoint
CREATE TABLE "wallet_top_ups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"amount_satang" integer NOT NULL,
	"booking_id" uuid,
	"checkout_session_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wallet_top_ups_checkout_session_id_unique" UNIQUE("checkout_session_id"),
	CONSTRAINT "wallet_top_ups_amount_positive" CHECK ("wallet_top_ups"."amount_satang" > 0)
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "is_paid_from_wallet" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "is_refund_to_wallet" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_entries" ADD CONSTRAINT "wallet_entries_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_entries" ADD CONSTRAINT "wallet_entries_top_up_id_wallet_top_ups_id_fk" FOREIGN KEY ("top_up_id") REFERENCES "public"."wallet_top_ups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_entries" ADD CONSTRAINT "wallet_entries_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_top_ups" ADD CONSTRAINT "wallet_top_ups_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_top_ups" ADD CONSTRAINT "wallet_top_ups_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "wallet_entries_user_id_idx" ON "wallet_entries" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "wallet_entries_booking_kind_unique" ON "wallet_entries" USING btree ("booking_id","kind");--> statement-breakpoint
CREATE INDEX "wallet_top_ups_user_id_idx" ON "wallet_top_ups" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "wallet_top_ups_booking_id_idx" ON "wallet_top_ups" USING btree ("booking_id");