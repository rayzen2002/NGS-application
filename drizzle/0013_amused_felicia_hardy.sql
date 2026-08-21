ALTER TABLE "reports" ADD COLUMN "state" varchar(2);--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "trello_card_title" varchar(1000);--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "state_synced_at" timestamp;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "state_sync_status" varchar(32);--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "state_sync_error" varchar(500);--> statement-breakpoint
CREATE INDEX "reports_closing_state_idx" ON "reports" USING btree ("activity_type","state");--> statement-breakpoint
CREATE INDEX "reports_state_sync_status_idx" ON "reports" USING btree ("activity_type","state_sync_status");--> statement-breakpoint
CREATE INDEX "reports_started_at_idx" ON "reports" USING btree ("started_at");