import "server-only"

import { sendEmail } from "@repo/emails/send"
import { PasswordResetEmail } from "@repo/emails/templates/PasswordResetEmail"
import { createLogger } from "@repo/logger"
import { captureException } from "@repo/logger/observability"

const log = createLogger({ name: "auth.password-reset" })

type SendPasswordResetEmailInput = {
  readonly email: string
  readonly url: string
}

/**
 * Emails a better-auth reset link. It runs as a background task after the
 * response is sent, so nothing awaits it: failures are logged and reported to
 * Sentry here rather than thrown.
 */
export const sendPasswordResetEmail = async ({
  email,
  url,
}: SendPasswordResetEmailInput): Promise<void> => {
  try {
    const { error } = await sendEmail({
      react: PasswordResetEmail({ resetUrl: url }),
      subject: "Set a new Liscet password",
      to: email,
    })
    if (error) {
      throw new Error(
        `Resend rejected the password reset email: ${error.message}`,
      )
    }
  } catch (error) {
    log.withError(error).error("password reset email failed")
    captureException(error)
  }
}
