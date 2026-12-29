"use client"

import type {
  CheckSlugAvailabilityResult,
  CompleteOnboardingInput,
  CompleteOnboardingResult,
} from "../../lib/types"

import { useRouter } from "next/navigation"

import { checkSlugAvailability } from "../../actions/check-slug-availability"
import { completeOnboarding } from "../../actions/complete-onboarding"
import { OnboardingFormView } from "./onboarding-form.view"

export type OnboardingFormProps = {
  initialSlug?: string
  onCheckSlug?: (slug: string) => Promise<CheckSlugAvailabilityResult>
  onSubmit?: (
    input: CompleteOnboardingInput
  ) => Promise<CompleteOnboardingResult>
}

export const OnboardingForm = ({
  initialSlug,
  onCheckSlug = checkSlugAvailability,
  onSubmit = completeOnboarding,
}: OnboardingFormProps): React.JSX.Element => {
  const router = useRouter()
  return (
    <OnboardingFormView
      initialSlug={initialSlug}
      onCheckSlug={onCheckSlug}
      onNavigate={(path) => {
        router.push(path)
      }}
      onNoAnswer={() => {
        router.refresh()
      }}
      onSubmit={onSubmit}
    />
  )
}
