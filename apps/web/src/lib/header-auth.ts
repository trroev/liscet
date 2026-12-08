import "server-only"

import type { HeaderAuth, SignedInAuth } from "@repo/chrome/types/HeaderAuth"
import type { Practitioner } from "@repo/db/types/Practitioner"
import { createLogger } from "@repo/logger"
import { match, P } from "ts-pattern"
import { signOutAction } from "~/features/auth/actions/sign-out"
import { buildInitials } from "~/lib/build-initials"
import { viewer } from "~/lib/queries/current-viewer"

const log = createLogger({ name: "lib.header-auth" })

export type BuildSignedInAuthInput = {
  displayName: string
  imageUrl: Practitioner["imageUrl"]
}

/**
 * Builds the `SignedInAuth` chrome state from a display name and the OAuth
 * profile image, wiring the shared sign-out action. Without an image the chrome
 * shows initials. Callers supply the display name because its canonical source
 * differs (better-auth session vs Practitioner).
 */
export const buildSignedInAuth = ({
  displayName,
  imageUrl,
}: BuildSignedInAuthInput): SignedInAuth => ({
  status: "signed-in",
  displayName,
  initials: buildInitials(displayName),
  avatarUrl: imageUrl ?? null,
  onSignOut: async () => {
    "use server"
    await signOutAction()
  },
})

/**
 * Resolves `HeaderAuth` for the public chrome (marketing and legal shells):
 * anonymous when no session exists, otherwise signed-in using the session's
 * display name and the Practitioner's OAuth image.
 *
 * Contract for "session present, Practitioner null": the viewer is treated as
 * `signed-in`. A valid better-auth session *is* an authenticated identity; the
 * Practitioner only supplies the OAuth image, which degrades to initials when
 * absent. The sync hook (`auth.server.ts`) is awaited inside the sign-up flow,
 * so a missing Practitioner is an invariant violation (the hook threw and was
 * swallowed to Sentry, or the user was unsynced/soft-deleted) rather than a
 * routine timing window — we surface it as a warning instead of silently
 * downgrading the chrome to `anonymous` and lying about authentication state.
 */
export const resolveHeaderAuth = async (): Promise<HeaderAuth> => {
  const current = await viewer()
  if (!current) {
    return { status: "anonymous" }
  }
  const displayName = current.session.name ?? current.session.email
  return match(current.user)
    .with(P.nullish, () => {
      log
        .withMetadata({ betterAuthId: current.session.id })
        .warn(
          "better-auth session has no matching Practitioner; rendering signed-in with a degraded avatar"
        )
      return buildSignedInAuth({ displayName, imageUrl: null })
    })
    .otherwise((user) =>
      buildSignedInAuth({ displayName, imageUrl: user.imageUrl })
    )
}
