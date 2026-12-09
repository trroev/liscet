import { z } from "zod"

/**
 * A new password typed twice, with the same length rules better-auth
 * enforces server-side. Shared by the reset and set-password forms.
 */
export const newPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })

export type NewPasswordValues = z.infer<typeof newPasswordSchema>
