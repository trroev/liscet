ALTER TABLE "courses" ADD COLUMN "certificate_blob_pathname" varchar;--> statement-breakpoint
UPDATE "courses" SET "certificate_blob_pathname" = "media"."blob_pathname" FROM "media" WHERE "media"."id" = "courses"."certificate_id";--> statement-breakpoint
ALTER TABLE "courses" DROP CONSTRAINT "courses_certificate_id_media_id_fk";
--> statement-breakpoint
DROP INDEX "courses_certificate_idx";--> statement-breakpoint
ALTER TABLE "courses" DROP COLUMN "certificate_id";--> statement-breakpoint
DROP TABLE "media";
