ALTER TABLE "user" ADD COLUMN "slug" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "timezone" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
UPDATE "user" SET "slug" = "users"."slug", "timezone" = "users"."timezone", "deleted_at" = "users"."deleted_at" AT TIME ZONE 'UTC' FROM "users" WHERE "users"."better_auth_id" = "user"."id";--> statement-breakpoint
ALTER TABLE "courses" DROP CONSTRAINT "courses_practitioner_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "licenses" DROP CONSTRAINT "licenses_practitioner_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "notification_log" DROP CONSTRAINT "notification_log_practitioner_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "courses" ALTER COLUMN "practitioner_id" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "licenses" ALTER COLUMN "practitioner_id" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "notification_log" ALTER COLUMN "practitioner_id" SET DATA TYPE text;--> statement-breakpoint
UPDATE "courses" SET "practitioner_id" = "users"."better_auth_id" FROM "users" WHERE "users"."id"::text = "courses"."practitioner_id" AND "users"."better_auth_id" IS NOT NULL;--> statement-breakpoint
UPDATE "licenses" SET "practitioner_id" = "users"."better_auth_id" FROM "users" WHERE "users"."id"::text = "licenses"."practitioner_id" AND "users"."better_auth_id" IS NOT NULL;--> statement-breakpoint
UPDATE "notification_log" SET "practitioner_id" = "users"."better_auth_id" FROM "users" WHERE "users"."id"::text = "notification_log"."practitioner_id" AND "users"."better_auth_id" IS NOT NULL;--> statement-breakpoint
DELETE FROM "course_credits" WHERE "license_id" IN (SELECT "id" FROM "licenses" WHERE "practitioner_id" NOT IN (SELECT "id" FROM "user")) OR "course_id" IN (SELECT "id" FROM "courses" WHERE "practitioner_id" NOT IN (SELECT "id" FROM "user"));--> statement-breakpoint
DELETE FROM "notification_log" WHERE "practitioner_id" NOT IN (SELECT "id" FROM "user") OR "license_id" IN (SELECT "id" FROM "licenses" WHERE "practitioner_id" NOT IN (SELECT "id" FROM "user"));--> statement-breakpoint
DELETE FROM "licenses" WHERE "practitioner_id" NOT IN (SELECT "id" FROM "user");--> statement-breakpoint
DELETE FROM "courses" WHERE "practitioner_id" NOT IN (SELECT "id" FROM "user");--> statement-breakpoint
DROP TABLE "users";--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_practitioner_id_user_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "licenses" ADD CONSTRAINT "licenses_practitioner_id_user_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_log" ADD CONSTRAINT "notification_log_practitioner_id_user_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_slug_unique" UNIQUE("slug");
