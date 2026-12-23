import type { RuleSetKey } from "@repo/rules-engine/rule-sets"
import type {
  ApprovingBody,
  CourseFormat,
  SubjectCategory,
} from "@repo/rules-engine/types/RuleSet"

import {
  APPROVING_BODIES,
  COURSE_FORMATS,
  RULE_SET_STATES,
} from "@repo/rules-engine/types/RuleSet"
import { relations, sql } from "drizzle-orm"
import {
  boolean,
  date,
  foreignKey,
  index,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"

import { user } from "./auth"

const timestamptz = (name: string) =>
  timestamp(name, { precision: 3, withTimezone: true, mode: "date" })

/**
 * A calendar date, read as a `Date` at UTC midnight, the shape every writer
 * produces from a `YYYY-MM-DD` value.
 */
const calendarDate = (name: string) => date(name, { mode: "date" })

const auditTimestamps = {
  updatedAt: timestamptz("updated_at").defaultNow().notNull(),
  createdAt: timestamptz("created_at").defaultNow().notNull(),
}

export const approvingBody = pgEnum(
  "enum_courses_approving_body",
  APPROVING_BODIES,
)

export const courseFormat = pgEnum("enum_courses_format", COURSE_FORMATS)

export const licenseState = pgEnum("enum_licenses_state", RULE_SET_STATES)

export const licenseStatus = pgEnum("enum_licenses_status", [
  "active",
  "lapsed",
  "suspended",
  "revoked",
])

export const notificationType = pgEnum(
  "enum_notification_log_notification_type",
  [
    "renewal-90d",
    "renewal-60d",
    "renewal-30d",
    "renewal-7d",
    "renewal-1d",
    "category-shortfall",
    "co-telehealth-90d",
    "co-telehealth-60d",
    "co-telehealth-30d",
    "co-telehealth-7d",
    "co-telehealth-1d",
  ],
)

export const licenses = pgTable(
  "licenses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    practitionerId: text("practitioner_id").notNull(),
    state: licenseState("state").notNull(),
    licenseType: varchar("license_type").notNull(),
    status: licenseStatus("status").default("active").notNull(),
    licenseNumber: varchar("license_number").notNull(),
    issuedAt: calendarDate("issued_at").notNull(),
    expiresAt: calendarDate("expires_at").notNull(),
    reactivationDate: calendarDate("reactivation_date"),
    coTelehealthRegistrationIsRegistered: boolean(
      "co_telehealth_registration_is_registered",
    ).default(false),
    coTelehealthRegistrationRegistrationNumber: varchar(
      "co_telehealth_registration_registration_number",
    ),
    coTelehealthRegistrationExpiresAt: timestamptz(
      "co_telehealth_registration_expires_at",
    ),
    ...auditTimestamps,
  },
  (table) => [
    index("licenses_practitioner_idx").on(table.practitionerId),
    index("practitioner_state_licenseType_idx").on(
      table.practitionerId,
      table.state,
      table.licenseType,
    ),
    index("licenses_updated_at_idx").on(table.updatedAt),
    index("licenses_created_at_idx").on(table.createdAt),
    foreignKey({
      name: "licenses_practitioner_id_user_id_fk",
      columns: [table.practitionerId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ],
)

export const courses = pgTable(
  "courses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    practitionerId: text("practitioner_id").notNull(),
    title: varchar("title").notNull(),
    provider: varchar("provider"),
    approvingBody: approvingBody("approving_body"),
    completedAt: calendarDate("completed_at").notNull(),
    hours: numeric("hours", { mode: "number" }).notNull(),
    format: courseFormat("format").notNull(),
    subjectCategories: text("subject_categories")
      .array()
      .default(sql`'{}'::text[]`)
      .notNull(),
    certificateBlobPathname: varchar("certificate_blob_pathname"),
    ...auditTimestamps,
  },
  (table) => [
    index("courses_practitioner_idx").on(table.practitionerId),
    index("practitioner_completedAt_idx").on(
      table.practitionerId,
      table.completedAt,
    ),
    index("courses_updated_at_idx").on(table.updatedAt),
    index("courses_created_at_idx").on(table.createdAt),
    foreignKey({
      name: "courses_practitioner_id_user_id_fk",
      columns: [table.practitionerId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ],
)

export const courseCredits = pgTable(
  "course_credits",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id").notNull(),
    licenseId: uuid("license_id").notNull(),
    creditedHours: numeric("credited_hours", { mode: "number" }).notNull(),
    completedAt: calendarDate("completed_at").notNull(),
    format: varchar("format").$type<CourseFormat>().notNull(),
    creditedCategories: text("credited_categories")
      .array()
      .$type<SubjectCategory[]>()
      .default(sql`'{}'::text[]`)
      .notNull(),
    approvingBody: varchar("approving_body").$type<ApprovingBody>(),
    evaluatedAt: timestamptz("evaluated_at").notNull(),
    ruleSetKey: varchar("rule_set_key").$type<RuleSetKey>().notNull(),
    ruleSetVersion: numeric("rule_set_version", { mode: "number" }).notNull(),
    ...auditTimestamps,
  },
  (table) => [
    uniqueIndex("course_license_idx").on(table.courseId, table.licenseId),
    index("course_credits_course_idx").on(table.courseId),
    index("course_credits_license_idx").on(table.licenseId),
    index("course_credits_updated_at_idx").on(table.updatedAt),
    index("course_credits_created_at_idx").on(table.createdAt),
    foreignKey({
      name: "course_credits_course_id_courses_id_fk",
      columns: [table.courseId],
      foreignColumns: [courses.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "course_credits_license_id_licenses_id_fk",
      columns: [table.licenseId],
      foreignColumns: [licenses.id],
    }).onDelete("cascade"),
  ],
)

export const notificationLog = pgTable(
  "notification_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    practitionerId: text("practitioner_id").notNull(),
    licenseId: uuid("license_id").notNull(),
    notificationType: notificationType("notification_type").notNull(),
    sentAt: timestamptz("sent_at").notNull(),
    sentForDate: date("sent_for_date", { mode: "string" }).notNull(),
    ...auditTimestamps,
  },
  (table) => [
    uniqueIndex("practitioner_license_notificationType_sentForDate_idx").on(
      table.practitionerId,
      table.licenseId,
      table.notificationType,
      table.sentForDate,
    ),
    index("notification_log_practitioner_idx").on(table.practitionerId),
    index("notification_log_license_idx").on(table.licenseId),
    index("notification_log_updated_at_idx").on(table.updatedAt),
    index("notification_log_created_at_idx").on(table.createdAt),
    foreignKey({
      name: "notification_log_practitioner_id_user_id_fk",
      columns: [table.practitionerId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "notification_log_license_id_licenses_id_fk",
      columns: [table.licenseId],
      foreignColumns: [licenses.id],
    }).onDelete("cascade"),
  ],
)

export const licensesRelations = relations(licenses, ({ one, many }) => ({
  practitioner: one(user, {
    fields: [licenses.practitionerId],
    references: [user.id],
  }),
  credits: many(courseCredits),
  notifications: many(notificationLog),
}))

export const coursesRelations = relations(courses, ({ one, many }) => ({
  practitioner: one(user, {
    fields: [courses.practitionerId],
    references: [user.id],
  }),
  credits: many(courseCredits),
}))

export const courseCreditsRelations = relations(courseCredits, ({ one }) => ({
  course: one(courses, {
    fields: [courseCredits.courseId],
    references: [courses.id],
  }),
  license: one(licenses, {
    fields: [courseCredits.licenseId],
    references: [licenses.id],
  }),
}))

export const notificationLogRelations = relations(
  notificationLog,
  ({ one }) => ({
    practitioner: one(user, {
      fields: [notificationLog.practitionerId],
      references: [user.id],
    }),
    license: one(licenses, {
      fields: [notificationLog.licenseId],
      references: [licenses.id],
    }),
  }),
)
