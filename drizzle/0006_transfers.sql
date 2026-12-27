ALTER TABLE "bookings" ADD COLUMN "paid_by_user_id" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "transfer_token_hash" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_paid_by_user_id_user_id_fk" FOREIGN KEY ("paid_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bookings_paid_by_user_id_idx" ON "bookings" USING btree ("paid_by_user_id");--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_transfer_token_hash_unique" UNIQUE("transfer_token_hash");