import type { Metadata } from "next"

import Link from "next/link"

import { ForgotPasswordForm } from "~/features/auth/components/ForgotPasswordForm"

export const metadata: Metadata = {
  title: "Forgot password",
}

export default function ForgotPasswordPage() {
  return (
    <section className="constrainer flex flex-col items-center py-16">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-heading-xl text-text-primary">
            Set a new password
          </h1>
          <p className="text-body text-text-secondary">
            We&apos;ll email you a link to set a new password. If you signed up
            with Google, this adds a password to your account.
          </p>
        </div>
        <ForgotPasswordForm />
        <p className="text-body text-text-secondary">
          Remembered it?{" "}
          <Link
            className="text-text-primary underline-offset-4 hover:underline"
            href="/sign-in"
          >
            Sign in
          </Link>
        </p>
      </div>
    </section>
  )
}
