CREATE TYPE "public"."enum_courses_approving_body" AS ENUM('APA', 'NBCC', 'NHA', 'ANCC', 'ACCME');--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "approving_body" "enum_courses_approving_body";--> statement-breakpoint
UPDATE "courses" SET "approving_body" = upper(btrim("provider", E' \t\r\n'))::"enum_courses_approving_body" WHERE upper(btrim("provider", E' \t\r\n')) IN ('APA', 'NBCC', 'NHA', 'ANCC', 'ACCME');
