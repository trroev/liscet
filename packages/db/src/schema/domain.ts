import { relations } from "drizzle-orm"
import {
  boolean,
  foreignKey,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"

const timestamptz = (name: string) =>
  timestamp(name, { precision: 3, withTimezone: true, mode: "date" })

const auditTimestamps = {
  updatedAt: timestamptz("updated_at").defaultNow().notNull(),
  createdAt: timestamptz("created_at").defaultNow().notNull(),
}

export const courseFormat = pgEnum("enum_courses_format", [
  "live",
  "home-study",
  "in-person",
])

export const courseSource = pgEnum("enum_courses_source", ["manual", "catalog"])

export const licenseState = pgEnum("enum_licenses_state", [
  "CA",
  "MA",
  "MI",
  "CT",
])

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
  ]
)

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email").notNull(),
    betterAuthId: varchar("better_auth_id"),
    displayName: varchar("display_name"),
    imageUrl: varchar("image_url"),
    slug: varchar("slug"),
    timezone: varchar("timezone"),
    deletedAt: timestamptz("deleted_at"),
    ...auditTimestamps,
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
    uniqueIndex("users_better_auth_id_idx").on(table.betterAuthId),
    uniqueIndex("users_slug_idx").on(table.slug),
    index("users_deleted_at_idx").on(table.deletedAt),
    index("users_updated_at_idx").on(table.updatedAt),
    index("users_created_at_idx").on(table.createdAt),
  ]
)

export const media = pgTable(
  "media",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    order: varchar("_order"),
    alt: varchar("alt").notNull(),
    blobPathname: varchar("blob_pathname"),
    objectKey: varchar("_objectkey"),
    url: varchar("url"),
    thumbnailUrl: varchar("thumbnail_u_r_l"),
    filename: varchar("filename"),
    mimeType: varchar("mime_type"),
    filesize: numeric("filesize", { mode: "number" }),
    width: numeric("width", { mode: "number" }),
    height: numeric("height", { mode: "number" }),
    focalX: numeric("focal_x", { mode: "number" }),
    focalY: numeric("focal_y", { mode: "number" }),
    ...auditTimestamps,
  },
  (table) => [
    uniqueIndex("media_filename_idx").on(table.filename),
    index("media__order_idx").on(table.order),
    index("media_updated_at_idx").on(table.updatedAt),
    index("media_created_at_idx").on(table.createdAt),
  ]
)

export const licenses = pgTable(
  "licenses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    practitionerId: uuid("practitioner_id").notNull(),
    state: licenseState("state").notNull(),
    licenseType: varchar("license_type").notNull(),
    status: licenseStatus("status").default("active").notNull(),
    licenseNumber: varchar("license_number").notNull(),
    issuedAt: timestamptz("issued_at").notNull(),
    expiresAt: timestamptz("expires_at").notNull(),
    reactivationDate: timestamptz("reactivation_date"),
    renewalCycleMonths: numeric("renewal_cycle_months", {
      mode: "number",
    }).default(24),
    coTelehealthRegistrationIsRegistered: boolean(
      "co_telehealth_registration_is_registered"
    ).default(false),
    coTelehealthRegistrationRegistrationNumber: varchar(
      "co_telehealth_registration_registration_number"
    ),
    coTelehealthRegistrationExpiresAt: timestamptz(
      "co_telehealth_registration_expires_at"
    ),
    ...auditTimestamps,
  },
  (table) => [
    index("licenses_practitioner_idx").on(table.practitionerId),
    index("practitioner_state_licenseType_idx").on(
      table.practitionerId,
      table.state,
      table.licenseType
    ),
    index("licenses_updated_at_idx").on(table.updatedAt),
    index("licenses_created_at_idx").on(table.createdAt),
    foreignKey({
      name: "licenses_practitioner_id_users_id_fk",
      columns: [table.practitionerId],
      foreignColumns: [users.id],
    }).onDelete("set null"),
  ]
)

export const courses = pgTable(
  "courses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    practitionerId: uuid("practitioner_id").notNull(),
    title: varchar("title").notNull(),
    provider: varchar("provider"),
    completedAt: timestamptz("completed_at").notNull(),
    hours: numeric("hours", { mode: "number" }).notNull(),
    format: courseFormat("format").notNull(),
    certificateId: uuid("certificate_id"),
    source: courseSource("source").default("manual"),
    ...auditTimestamps,
  },
  (table) => [
    index("courses_practitioner_idx").on(table.practitionerId),
    index("courses_certificate_idx").on(table.certificateId),
    index("practitioner_completedAt_idx").on(
      table.practitionerId,
      table.completedAt
    ),
    index("courses_updated_at_idx").on(table.updatedAt),
    index("courses_created_at_idx").on(table.createdAt),
    foreignKey({
      name: "courses_practitioner_id_users_id_fk",
      columns: [table.practitionerId],
      foreignColumns: [users.id],
    }).onDelete("set null"),
    foreignKey({
      name: "courses_certificate_id_media_id_fk",
      columns: [table.certificateId],
      foreignColumns: [media.id],
    }).onDelete("set null"),
  ]
)

export const coursesTexts = pgTable(
  "courses_texts",
  {
    id: serial("id").primaryKey(),
    order: integer("order").notNull(),
    parentId: uuid("parent_id").notNull(),
    path: varchar("path").notNull(),
    text: varchar("text"),
  },
  (table) => [
    index("courses_texts_order_parent").on(table.order, table.parentId),
    foreignKey({
      name: "courses_texts_parent_fk",
      columns: [table.parentId],
      foreignColumns: [courses.id],
    }).onDelete("cascade"),
  ]
)

export const courseCredits = pgTable(
  "course_credits",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id").notNull(),
    licenseId: uuid("license_id").notNull(),
    creditedHours: numeric("credited_hours", { mode: "number" }).notNull(),
    completedAt: timestamptz("completed_at").notNull(),
    format: varchar("format").notNull(),
    approvingBody: varchar("approving_body"),
    evaluatedAt: timestamptz("evaluated_at").notNull(),
    ruleSetKey: varchar("rule_set_key").notNull(),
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
    }).onDelete("set null"),
    foreignKey({
      name: "course_credits_license_id_licenses_id_fk",
      columns: [table.licenseId],
      foreignColumns: [licenses.id],
    }).onDelete("set null"),
  ]
)

export const courseCreditsTexts = pgTable(
  "course_credits_texts",
  {
    id: serial("id").primaryKey(),
    order: integer("order").notNull(),
    parentId: uuid("parent_id").notNull(),
    path: varchar("path").notNull(),
    text: varchar("text"),
  },
  (table) => [
    index("course_credits_texts_order_parent").on(table.order, table.parentId),
    foreignKey({
      name: "course_credits_texts_parent_fk",
      columns: [table.parentId],
      foreignColumns: [courseCredits.id],
    }).onDelete("cascade"),
  ]
)

export const notificationLog = pgTable(
  "notification_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    practitionerId: uuid("practitioner_id").notNull(),
    licenseId: uuid("license_id").notNull(),
    notificationType: notificationType("notification_type").notNull(),
    sentAt: timestamptz("sent_at").notNull(),
    sentForDate: timestamptz("sent_for_date").notNull(),
    ...auditTimestamps,
  },
  (table) => [
    uniqueIndex("practitioner_license_notificationType_sentForDate_idx").on(
      table.practitionerId,
      table.licenseId,
      table.notificationType,
      table.sentForDate
    ),
    index("notification_log_practitioner_idx").on(table.practitionerId),
    index("notification_log_license_idx").on(table.licenseId),
    index("notification_log_updated_at_idx").on(table.updatedAt),
    index("notification_log_created_at_idx").on(table.createdAt),
    foreignKey({
      name: "notification_log_practitioner_id_users_id_fk",
      columns: [table.practitionerId],
      foreignColumns: [users.id],
    }).onDelete("set null"),
    foreignKey({
      name: "notification_log_license_id_licenses_id_fk",
      columns: [table.licenseId],
      foreignColumns: [licenses.id],
    }).onDelete("set null"),
  ]
)

export const usersRelations = relations(users, ({ many }) => ({
  licenses: many(licenses),
  courses: many(courses),
  notifications: many(notificationLog),
}))

export const mediaRelations = relations(media, ({ many }) => ({
  courses: many(courses),
}))

export const licensesRelations = relations(licenses, ({ one, many }) => ({
  practitioner: one(users, {
    fields: [licenses.practitionerId],
    references: [users.id],
  }),
  credits: many(courseCredits),
  notifications: many(notificationLog),
}))

export const coursesRelations = relations(courses, ({ one, many }) => ({
  practitioner: one(users, {
    fields: [courses.practitionerId],
    references: [users.id],
  }),
  certificate: one(media, {
    fields: [courses.certificateId],
    references: [media.id],
  }),
  texts: many(coursesTexts),
  credits: many(courseCredits),
}))

export const coursesTextsRelations = relations(coursesTexts, ({ one }) => ({
  course: one(courses, {
    fields: [coursesTexts.parentId],
    references: [courses.id],
  }),
}))

export const courseCreditsRelations = relations(
  courseCredits,
  ({ one, many }) => ({
    course: one(courses, {
      fields: [courseCredits.courseId],
      references: [courses.id],
    }),
    license: one(licenses, {
      fields: [courseCredits.licenseId],
      references: [licenses.id],
    }),
    texts: many(courseCreditsTexts),
  })
)

export const courseCreditsTextsRelations = relations(
  courseCreditsTexts,
  ({ one }) => ({
    courseCredit: one(courseCredits, {
      fields: [courseCreditsTexts.parentId],
      references: [courseCredits.id],
    }),
  })
)

export const notificationLogRelations = relations(
  notificationLog,
  ({ one }) => ({
    practitioner: one(users, {
      fields: [notificationLog.practitionerId],
      references: [users.id],
    }),
    license: one(licenses, {
      fields: [notificationLog.licenseId],
      references: [licenses.id],
    }),
  })
)
