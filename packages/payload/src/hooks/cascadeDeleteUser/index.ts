import { scopeSentry } from "@repo/logger/observability"
import type { CollectionBeforeDeleteHook, Where } from "payload"

/**
 * FKs are ON DELETE set null on NOT NULL columns, so a deleted user's rows are
 * removed explicitly, children first: Course Credits, then Licenses and
 * Courses. Relationship filters use `in`, as `equals` matches nothing on UUID
 * keys under the Postgres adapter.
 */
export const cascadeDeleteUser: CollectionBeforeDeleteHook = async ({
  id,
  req,
}): Promise<void> => {
  scopeSentry({ practitionerId: String(id) })
  const owned = { practitioner: { in: [id] } }
  const ownedIds = async (
    collection: "licenses" | "courses"
  ): Promise<Array<string | number>> => {
    const { docs } = await req.payload.find({
      collection,
      depth: 0,
      overrideAccess: true,
      pagination: false,
      req,
      where: owned,
    })
    return docs.map((doc) => doc.id)
  }
  const licenseIds = await ownedIds("licenses")
  const courseIds = await ownedIds("courses")
  const ownedCredits: Array<Where> = [
    ...(licenseIds.length > 0 ? [{ license: { in: licenseIds } }] : []),
    ...(courseIds.length > 0 ? [{ course: { in: courseIds } }] : []),
  ]
  if (ownedCredits.length > 0) {
    await req.payload.delete({
      collection: "course-credits",
      overrideAccess: true,
      req,
      where: { or: ownedCredits },
    })
  }
  for (const collection of ["licenses", "courses"] as const) {
    await req.payload.delete({
      collection,
      overrideAccess: true,
      req,
      where: owned,
    })
  }
}
