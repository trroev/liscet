import type { CSSProperties, ReactElement } from "react"

import { Button, Heading, Text } from "@react-email/components"

import { BaseLayout } from "../../layouts/BaseLayout"

type PasswordResetEmailProps = {
  readonly resetUrl: string
}

const headingStyle = {
  color: "#111111",
  fontSize: "20px",
  fontWeight: "600",
  margin: "0 0 16px",
} as const satisfies CSSProperties

const textStyle = {
  color: "#374151",
  fontSize: "14px",
  lineHeight: "22px",
  margin: "0 0 16px",
} as const satisfies CSSProperties

const buttonStyle = {
  backgroundColor: "#4f39f6",
  borderRadius: "6px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "14px",
  fontWeight: "600",
  padding: "10px 20px",
} as const satisfies CSSProperties

const footnoteStyle = {
  color: "#6b7280",
  fontSize: "12px",
  lineHeight: "18px",
  margin: "24px 0 0",
} as const satisfies CSSProperties

const PasswordResetEmail = ({
  resetUrl,
}: PasswordResetEmailProps): ReactElement => (
  <BaseLayout previewText="Set a new Liscet password">
    <Heading as="h1" style={headingStyle}>
      Set a new password
    </Heading>
    <Text style={textStyle}>
      Someone asked to set a new password for your Liscet account. If you signed
      up with Google, this adds a password so you can also sign in with your
      email.
    </Text>
    <Button href={resetUrl} style={buttonStyle}>
      Set password
    </Button>
    <Text style={footnoteStyle}>
      This link expires in 1 hour. If you did not ask for it, you can safely
      ignore this email and your password will stay the same.
    </Text>
  </BaseLayout>
)

// Default export consumed only by React Email's preview server (`email dev`).
// Application code imports the named `PasswordResetEmail` via the package barrel.
const PasswordResetEmailPreview = (): ReactElement => (
  <PasswordResetEmail resetUrl="https://liscet.com/api/auth/reset-password/preview?callbackURL=%2Freset-password" />
)

export type { PasswordResetEmailProps }

export { PasswordResetEmail }
export default PasswordResetEmailPreview
