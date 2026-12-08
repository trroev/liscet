ALTER TABLE "course_credits" ALTER COLUMN "completed_at" SET DATA TYPE date USING ("completed_at" AT TIME ZONE 'UTC')::date;--> statement-breakpoint
ALTER TABLE "courses" ALTER COLUMN "completed_at" SET DATA TYPE date USING ("completed_at" AT TIME ZONE 'UTC')::date;--> statement-breakpoint
ALTER TABLE "licenses" ALTER COLUMN "issued_at" SET DATA TYPE date USING ("issued_at" AT TIME ZONE 'UTC')::date;--> statement-breakpoint
ALTER TABLE "licenses" ALTER COLUMN "expires_at" SET DATA TYPE date USING ("expires_at" AT TIME ZONE 'UTC')::date;--> statement-breakpoint
ALTER TABLE "licenses" ALTER COLUMN "reactivation_date" SET DATA TYPE date USING ("reactivation_date" AT TIME ZONE 'UTC')::date;--> statement-breakpoint
ALTER TABLE "notification_log" ALTER COLUMN "sent_for_date" SET DATA TYPE date USING ("sent_for_date" AT TIME ZONE 'UTC')::date;