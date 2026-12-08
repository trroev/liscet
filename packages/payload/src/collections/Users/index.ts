import { isAdmin } from "@repo/payload/access/isAdmin"
import { createSlugValidator } from "@repo/payload/fields/reservedSlugs"
import { cascadeDeleteUser } from "@repo/payload/hooks/cascadeDeleteUser"
import { isReservedSlug } from "@repo/utils/reservedSlug"
import type { CollectionConfig } from "payload"

const validateUserSlug = createSlugValidator({ isReserved: isReservedSlug })

export const Users: CollectionConfig = {
  access: {
    create: isAdmin,
    delete: isAdmin,
    read: isAdmin,
    update: isAdmin,
  },
  admin: {
    useAsTitle: "email",
  },
  auth: false,
  fields: [
    {
      index: true,
      name: "email",
      required: true,
      type: "email",
      unique: true,
    },
    {
      admin: {
        description: "BetterAuth user ID. Set automatically on sign-up.",
        readOnly: true,
      },
      index: true,
      name: "betterAuthId",
      type: "text",
      unique: true,
    },
    {
      name: "displayName",
      type: "text",
    },
    {
      admin: {
        description:
          "Profile image URL carried over from an OAuth provider (e.g. the Google profile picture). Null for email/password accounts, which show initials instead.",
        readOnly: true,
      },
      name: "imageUrl",
      type: "text",
    },
    {
      admin: {
        description:
          "URL slug — the first path segment of every authed screen (e.g. /{slug}). Set during onboarding and immutable thereafter; must be lowercase kebab-case and not reserved.",
      },
      index: true,
      name: "slug",
      type: "text",
      unique: true,
      validate: validateUserSlug,
    },
    {
      admin: {
        description:
          "IANA timezone string (e.g. America/New_York) for display.",
      },
      name: "timezone",
      type: "text",
    },
    {
      admin: {
        description:
          "Soft-delete marker set when the practitioner requests account deletion. Hard delete happens 30 days later via cron (#36); cleared if the practitioner cancels.",
        readOnly: true,
      },
      index: true,
      name: "deletedAt",
      type: "date",
    },
  ],
  hooks: {
    beforeDelete: [cascadeDeleteUser],
  },
  slug: "users",
}
