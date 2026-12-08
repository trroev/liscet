import type { Course, License } from "@repo/payload/payload-types"
import type { Payload, PayloadRequest } from "payload"

type PractitionerDataArgs = {
  readonly payload: Payload
  readonly practitionerId: string
  /**
   * Pass the hook's `req` so reads run inside the same transaction as the
   * mutation that triggered them. Omitted by request-time reads.
   */
  readonly req?: PayloadRequest
}

type PractitionerData = {
  readonly activeLicenses: () => Promise<Array<License>>
  readonly courses: () => Promise<Array<Course>>
}

/**
 * The Payload hooks' and reevaluate CLI's reads of a practitioner's records,
 * run inside the mutation's transaction via `req`. Request-time reads go
 * through `forPractitioner` in `@repo/db` instead; this goes away with the
 * evaluation hooks (#159).
 */
export const practitionerData = ({
  payload,
  practitionerId,
  req,
}: PractitionerDataArgs): PractitionerData => ({
  activeLicenses: async () => {
    const result = await payload.find({
      collection: "licenses",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      req,
      where: {
        and: [
          { practitioner: { equals: practitionerId } },
          { status: { equals: "active" } },
        ],
      },
    })
    return result.docs
  },

  courses: async () => {
    const result = await payload.find({
      collection: "courses",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      req,
      sort: "-completedAt",
      where: { practitioner: { equals: practitionerId } },
    })
    return result.docs
  },
})
