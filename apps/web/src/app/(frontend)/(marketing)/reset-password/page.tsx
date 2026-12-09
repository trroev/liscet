import type { Metadata } from "next"
import { ResetPasswordForm } from "~/features/auth/components/ResetPasswordForm"

export const metadata: Metadata = {
  title: "Set password",
}

const firstValue = (value: string | Array<string> | undefined): string | null =>
  (Array.isArray(value) ? value[0] : value) ?? null

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | Array<string> | undefined>>
}) {
  const { error, token } = await searchParams

  return (
    <section className="constrainer flex flex-col items-center py-16">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="font-display text-heading-xl text-text-primary">
          Set a new password
        </h1>
        <ResetPasswordForm
          error={firstValue(error)}
          token={firstValue(token)}
        />
      </div>
    </section>
  )
}
