ALTER TABLE "course_credits" ADD COLUMN "credited_categories" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "subject_categories" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
UPDATE "courses" SET "subject_categories" = "texts"."categories" FROM (SELECT "parent_id", array_agg("text" ORDER BY "order") AS "categories" FROM "courses_texts" WHERE "path" = 'subjectCategories' AND "text" IS NOT NULL GROUP BY "parent_id") AS "texts" WHERE "texts"."parent_id" = "courses"."id";--> statement-breakpoint
UPDATE "course_credits" SET "credited_categories" = "texts"."categories" FROM (SELECT "parent_id", array_agg("text" ORDER BY "order") AS "categories" FROM "course_credits_texts" WHERE "path" = 'creditedCategories' AND "text" IS NOT NULL GROUP BY "parent_id") AS "texts" WHERE "texts"."parent_id" = "course_credits"."id";--> statement-breakpoint
DROP TABLE "course_credits_texts";--> statement-breakpoint
DROP TABLE "courses_texts";
