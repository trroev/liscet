import { beforeEach, describe, expect, it, vi } from "vitest"

const sendEmail = vi.fn()
const captureException = vi.fn()

vi.mock("server-only", () => ({}))

vi.mock("@repo/logger/observability", () => ({ captureException }))

vi.mock("@repo/emails/send", () => ({ sendEmail }))

vi.mock("@repo/emails/templates/PasswordResetEmail", () => ({
  PasswordResetEmail: (props: unknown) => ({
    template: "PasswordResetEmail",
    props,
  }),
}))

const { sendPasswordResetEmail } = await import("./send-password-reset-email")

describe("sendPasswordResetEmail", () => {
  beforeEach(() => {
    sendEmail.mockReset()
    captureException.mockReset()
  })

  it("should email the reset link to the account's address", async () => {
    sendEmail.mockResolvedValueOnce({ data: { id: "email-1" }, error: null })

    await sendPasswordResetEmail({
      email: "u@e.co",
      url: "https://liscet.test/api/auth/reset-password/tok?callbackURL=%2Freset-password",
    })

    expect(sendEmail).toHaveBeenCalledWith({
      react: {
        template: "PasswordResetEmail",
        props: {
          resetUrl:
            "https://liscet.test/api/auth/reset-password/tok?callbackURL=%2Freset-password",
        },
      },
      subject: "Set a new Liscet password",
      to: "u@e.co",
    })
    expect(captureException).not.toHaveBeenCalled()
  })

  it("should report to Sentry instead of throwing when Resend rejects the email", async () => {
    sendEmail.mockResolvedValueOnce({
      data: null,
      error: { message: "domain not verified", name: "validation_error" },
    })

    await expect(
      sendPasswordResetEmail({ email: "u@e.co", url: "https://liscet.test/x" }),
    ).resolves.toBeUndefined()

    expect(captureException).toHaveBeenCalledWith(
      new Error(
        "Resend rejected the password reset email: domain not verified",
      ),
    )
  })

  it("should report to Sentry instead of throwing when sending fails", async () => {
    const failure = new Error("network down")
    sendEmail.mockRejectedValueOnce(failure)

    await expect(
      sendPasswordResetEmail({ email: "u@e.co", url: "https://liscet.test/x" }),
    ).resolves.toBeUndefined()

    expect(captureException).toHaveBeenCalledWith(failure)
  })
})
