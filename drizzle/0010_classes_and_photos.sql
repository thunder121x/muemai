CREATE TYPE "public"."proposal_status" AS ENUM('draft', 'waiting', 'returned');--> statement-breakpoint
CREATE TABLE "admins" (
	"user_id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "class_proposals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"house_id" uuid NOT NULL,
	"status" "proposal_status" NOT NULL,
	"content" jsonb NOT NULL,
	"reason" text,
	"revision" uuid DEFAULT gen_random_uuid() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "duration_minutes" integer;--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "group_size" integer;--> statement-breakpoint
-- Classes that already exist take both from their latest round.
UPDATE "workshops" SET "duration_minutes" = "latest"."minutes", "group_size" = "latest"."capacity"
FROM (
	SELECT DISTINCT ON ("workshop_id") "workshop_id", "capacity",
		greatest(1, round(extract(epoch FROM "ends_at" - "starts_at") / 60))::integer AS "minutes"
	FROM "workshop_rounds" ORDER BY "workshop_id", "starts_at" DESC
) AS "latest"
WHERE "latest"."workshop_id" = "workshops"."id";--> statement-breakpoint
-- A class that never had a round.
UPDATE "workshops" SET "duration_minutes" = 120, "group_size" = 8 WHERE "duration_minutes" IS NULL;--> statement-breakpoint
ALTER TABLE "workshops" ALTER COLUMN "duration_minutes" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "workshops" ALTER COLUMN "group_size" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "admins" ADD CONSTRAINT "admins_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_proposals" ADD CONSTRAINT "class_proposals_house_id_houses_id_fk" FOREIGN KEY ("house_id") REFERENCES "public"."houses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "class_proposals_house_id_idx" ON "class_proposals" USING btree ("house_id");--> statement-breakpoint
CREATE INDEX "class_proposals_status_idx" ON "class_proposals" USING btree ("status","updated_at");--> statement-breakpoint
CREATE INDEX "photos_user_id_idx" ON "photos" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "workshops" ADD CONSTRAINT "workshops_duration_positive" CHECK ("workshops"."duration_minutes" > 0);--> statement-breakpoint
ALTER TABLE "workshops" ADD CONSTRAINT "workshops_group_size_positive" CHECK ("workshops"."group_size" > 0);