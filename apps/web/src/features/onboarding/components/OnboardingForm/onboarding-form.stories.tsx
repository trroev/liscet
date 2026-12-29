import type {
  CheckSlugAvailabilityResult,
  CompleteOnboardingResult,
} from "../../lib/types"

import { preview } from "@repo/ui/storybook/preview"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

import { OnboardingFormView } from "./onboarding-form.view"

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
})

const submitNoOp = (): Promise<CompleteOnboardingResult> =>
  Promise.resolve({
    data: { userSlug: "trevor-mathiak" },
    status: "success",
  })

const navigateNoOp = (): void => undefined

const availableSlug = (): Promise<CheckSlugAvailabilityResult> =>
  Promise.resolve({ data: { available: true }, status: "success" })

const takenSlug =
  (suggestion: string) => (): Promise<CheckSlugAvailabilityResult> =>
    Promise.resolve({
      data: { available: false, reason: "taken", suggestion },
      status: "success",
    })

const reservedSlug =
  (suggestion: string) => (): Promise<CheckSlugAvailabilityResult> =>
    Promise.resolve({
      data: { available: false, reason: "reserved", suggestion },
      status: "success",
    })

const failedCheck = (): Promise<CheckSlugAvailabilityResult> =>
  Promise.reject(new TypeError("Failed to fetch"))

const meta = preview.meta({
  args: {
    onCheckSlug: availableSlug,
    onNavigate: navigateNoOp,
    onSubmit: submitNoOp,
  },
  component: OnboardingFormView,
  decorators: [
    (Story) => (
      <QueryClientProvider client={queryClient}>
        <Story />
      </QueryClientProvider>
    ),
  ],
  parameters: { layout: "fullscreen" },
  title: "Features/Onboarding/OnboardingForm",
})

export const Empty = meta.story({})

export const Prefilled = meta.story({
  args: { initialSlug: "trevor-mathiak", onCheckSlug: availableSlug },
})

export const SlugTaken = meta.story({
  args: {
    initialSlug: "trevor-mathiak",
    onCheckSlug: takenSlug("trevor-mathiak-2"),
  },
})

export const SlugReserved = meta.story({
  args: { initialSlug: "admin", onCheckSlug: reservedSlug("admin-2") },
})

export const SlugCheckFailed = meta.story({
  args: { initialSlug: "trevor-mathiak", onCheckSlug: failedCheck },
})
