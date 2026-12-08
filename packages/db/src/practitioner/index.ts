export type {
  CompleteOnboardingResult,
  FirstLicense,
} from "./complete-onboarding"
export { completeOnboarding } from "./complete-onboarding"
export type { PractitionerData } from "./for-practitioner"
export { forPractitioner } from "./for-practitioner"
export type { PractitionerProfile } from "./identity"
export {
  deletePractitioner,
  linkPractitioner,
  updatePractitioner,
} from "./identity"
export type { NewCourse } from "./log-course"
export { logCourse } from "./log-course"
export { practitionerByBetterAuthId, slugTaken } from "./lookups"
export { setDeletedAt } from "./set-deleted-at"
export type { LicenseChanges } from "./update-license"
export { updateLicense } from "./update-license"
