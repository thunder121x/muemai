ALTER TABLE "houses" ADD COLUMN "teaches_in_english" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "description_th" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "description_en" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "included_th" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "included_en" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "is_solo_friendly" boolean DEFAULT false NOT NULL;