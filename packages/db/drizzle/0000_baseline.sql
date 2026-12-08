CREATE TYPE "public"."enum_courses_format" AS ENUM('live', 'home-study', 'in-person');--> statement-breakpoint
CREATE TYPE "public"."enum_courses_source" AS ENUM('manual', 'catalog');--> statement-breakpoint
CREATE TYPE "public"."enum_licenses_state" AS ENUM('CA', 'MA', 'MI', 'CT');--> statement-breakpoint
CREATE TYPE "public"."enum_licenses_status" AS ENUM('active', 'lapsed', 'suspended', 'revoked');--> statement-breakpoint
CREATE TYPE "public"."enum_notification_log_notification_type" AS ENUM('renewal-90d', 'renewal-60d', 'renewal-30d', 'renewal-7d', 'renewal-1d', 'category-shortfall', 'co-telehealth-90d', 'co-telehealth-60d', 'co-telehealth-30d', 'co-telehealth-7d', 'co-telehealth-1d');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "course_credits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"course_id" uuid NOT NULL,
	"license_id" uuid NOT NULL,
	"credited_hours" numeric NOT NULL,
	"completed_at" timestamp (3) with time zone NOT NULL,
	"format" varchar NOT NULL,
	"approving_body" varchar,
	"evaluated_at" timestamp (3) with time zone NOT NULL,
	"rule_set_key" varchar NOT NULL,
	"rule_set_version" numeric NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "course_credits_texts" (
	"id" serial PRIMARY KEY NOT NULL,
	"order" integer NOT NULL,
	"parent_id" uuid NOT NULL,
	"path" varchar NOT NULL,
	"text" varchar
);
--> statement-breakpoint
CREATE TABLE "courses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"title" varchar NOT NULL,
	"provider" varchar,
	"completed_at" timestamp (3) with time zone NOT NULL,
	"hours" numeric NOT NULL,
	"format" "enum_courses_format" NOT NULL,
	"certificate_id" uuid,
	"source" "enum_courses_source" DEFAULT 'manual',
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "courses_texts" (
	"id" serial PRIMARY KEY NOT NULL,
	"order" integer NOT NULL,
	"parent_id" uuid NOT NULL,
	"path" varchar NOT NULL,
	"text" varchar
);
--> statement-breakpoint
CREATE TABLE "licenses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"state" "enum_licenses_state" NOT NULL,
	"license_type" varchar NOT NULL,
	"status" "enum_licenses_status" DEFAULT 'active' NOT NULL,
	"license_number" varchar NOT NULL,
	"issued_at" timestamp (3) with time zone NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"reactivation_date" timestamp (3) with time zone,
	"renewal_cycle_months" numeric DEFAULT 24,
	"co_telehealth_registration_is_registered" boolean DEFAULT false,
	"co_telehealth_registration_registration_number" varchar,
	"co_telehealth_registration_expires_at" timestamp (3) with time zone,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"_order" varchar,
	"alt" varchar NOT NULL,
	"blob_pathname" varchar,
	"_objectkey" varchar,
	"url" varchar,
	"thumbnail_u_r_l" varchar,
	"filename" varchar,
	"mime_type" varchar,
	"filesize" numeric,
	"width" numeric,
	"height" numeric,
	"focal_x" numeric,
	"focal_y" numeric,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"license_id" uuid NOT NULL,
	"notification_type" "enum_notification_log_notification_type" NOT NULL,
	"sent_at" timestamp (3) with time zone NOT NULL,
	"sent_for_date" timestamp (3) with time zone NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar NOT NULL,
	"better_auth_id" varchar,
	"display_name" varchar,
	"image_url" varchar,
	"slug" varchar,
	"timezone" varchar,
	"deleted_at" timestamp (3) with time zone,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_credits" ADD CONSTRAINT "course_credits_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_credits" ADD CONSTRAINT "course_credits_license_id_licenses_id_fk" FOREIGN KEY ("license_id") REFERENCES "public"."licenses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_credits_texts" ADD CONSTRAINT "course_credits_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."course_credits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_practitioner_id_users_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_certificate_id_media_id_fk" FOREIGN KEY ("certificate_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "courses_texts" ADD CONSTRAINT "courses_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "licenses" ADD CONSTRAINT "licenses_practitioner_id_users_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_log" ADD CONSTRAINT "notification_log_practitioner_id_users_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_log" ADD CONSTRAINT "notification_log_license_id_licenses_id_fk" FOREIGN KEY ("license_id") REFERENCES "public"."licenses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE UNIQUE INDEX "course_license_idx" ON "course_credits" USING btree ("course_id","license_id");--> statement-breakpoint
CREATE INDEX "course_credits_course_idx" ON "course_credits" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "course_credits_license_idx" ON "course_credits" USING btree ("license_id");--> statement-breakpoint
CREATE INDEX "course_credits_updated_at_idx" ON "course_credits" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "course_credits_created_at_idx" ON "course_credits" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "course_credits_texts_order_parent" ON "course_credits_texts" USING btree ("order","parent_id");--> statement-breakpoint
CREATE INDEX "courses_practitioner_idx" ON "courses" USING btree ("practitioner_id");--> statement-breakpoint
CREATE INDEX "courses_certificate_idx" ON "courses" USING btree ("certificate_id");--> statement-breakpoint
CREATE INDEX "practitioner_completedAt_idx" ON "courses" USING btree ("practitioner_id","completed_at");--> statement-breakpoint
CREATE INDEX "courses_updated_at_idx" ON "courses" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "courses_created_at_idx" ON "courses" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "courses_texts_order_parent" ON "courses_texts" USING btree ("order","parent_id");--> statement-breakpoint
CREATE INDEX "licenses_practitioner_idx" ON "licenses" USING btree ("practitioner_id");--> statement-breakpoint
CREATE INDEX "practitioner_state_licenseType_idx" ON "licenses" USING btree ("practitioner_id","state","license_type");--> statement-breakpoint
CREATE INDEX "licenses_updated_at_idx" ON "licenses" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "licenses_created_at_idx" ON "licenses" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");--> statement-breakpoint
CREATE INDEX "media__order_idx" ON "media" USING btree ("_order");--> statement-breakpoint
CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "practitioner_license_notificationType_sentForDate_idx" ON "notification_log" USING btree ("practitioner_id","license_id","notification_type","sent_for_date");--> statement-breakpoint
CREATE INDEX "notification_log_practitioner_idx" ON "notification_log" USING btree ("practitioner_id");--> statement-breakpoint
CREATE INDEX "notification_log_license_idx" ON "notification_log" USING btree ("license_id");--> statement-breakpoint
CREATE INDEX "notification_log_updated_at_idx" ON "notification_log" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "notification_log_created_at_idx" ON "notification_log" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "users_better_auth_id_idx" ON "users" USING btree ("better_auth_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_slug_idx" ON "users" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "users_deleted_at_idx" ON "users" USING btree ("deleted_at");--> statement-breakpoint
CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");