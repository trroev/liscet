ALTER TABLE "course_credits" DROP CONSTRAINT "course_credits_course_id_courses_id_fk";
--> statement-breakpoint
ALTER TABLE "course_credits" DROP CONSTRAINT "course_credits_license_id_licenses_id_fk";
--> statement-breakpoint
ALTER TABLE "courses" DROP CONSTRAINT "courses_practitioner_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "licenses" DROP CONSTRAINT "licenses_practitioner_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "notification_log" DROP CONSTRAINT "notification_log_practitioner_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "notification_log" DROP CONSTRAINT "notification_log_license_id_licenses_id_fk";
--> statement-breakpoint
ALTER TABLE "course_credits" ADD CONSTRAINT "course_credits_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_credits" ADD CONSTRAINT "course_credits_license_id_licenses_id_fk" FOREIGN KEY ("license_id") REFERENCES "public"."licenses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_practitioner_id_user_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "licenses" ADD CONSTRAINT "licenses_practitioner_id_user_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_log" ADD CONSTRAINT "notification_log_practitioner_id_user_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_log" ADD CONSTRAINT "notification_log_license_id_licenses_id_fk" FOREIGN KEY ("license_id") REFERENCES "public"."licenses"("id") ON DELETE cascade ON UPDATE no action;