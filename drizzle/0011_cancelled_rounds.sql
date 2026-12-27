ALTER TABLE "workshop_rounds" DROP CONSTRAINT "workshop_rounds_workshop_start_unique";--> statement-breakpoint
ALTER TABLE "workshop_rounds" ADD COLUMN "cancelled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "workshop_rounds" ADD COLUMN "cancel_reason" text;--> statement-breakpoint
CREATE UNIQUE INDEX "workshop_rounds_workshop_start_unique" ON "workshop_rounds" USING btree ("workshop_id","starts_at") WHERE "workshop_rounds"."cancelled_at" is null;