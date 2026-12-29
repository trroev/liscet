import type { SocialProvider } from "./social-providers"

import { captureException } from "@repo/logger/observability"
import { createAuthClient } from "better-auth/react"

import { friendlyAuthMessage, GENERIC_AUTH_ERROR_MESSAGE } from "./errors"

const rawAuthClient = createAuthClient()

export type AuthResult<TData> =
  | { status: "ok"; data: TData }
  | { status: "error"; code: string; friendlyMessage: string }

type BetterAuthResponse<TData> =
  | { data: TData; error: null }
  | {
      data: null
      error: { code?: string; message?: string; status?: number }
    }

const toAuthResult = async <TData>(
  request: Promise<BetterAuthResponse<TData>>
): Promise<AuthResult<TData>> => {
  try {
    const { data, error } = await request
    if (error) {
      return {
        status: "error",
        code: error.code ?? "UNKNOWN_ERROR",
        friendlyMessage: friendlyAuthMessage({
          code: error.code,
          fallback: error.message,
        }),
      }
    }
    return { status: "ok", data }
  } catch (cause) {
    captureException(cause)
    return {
      status: "error",
      code: "NETWORK_ERROR",
      friendlyMessage: GENERIC_AUTH_ERROR_MESSAGE,
    }
  }
}

type SignInEmailParams = {
  email: string
  password: string
}

type SignUpEmailParams = {
  name: string
  email: string
  password: string
}

type SignInSocialParams = {
  provider: SocialProvider
  callbackURL: string
  errorCallbackURL: string
}

type RequestPasswordResetParams = {
  email: string
  redirectTo: string
}

type ResetPasswordParams = {
  newPassword: string
  token: string
}

type SignInEmailData = Awaited<
  ReturnType<typeof rawAuthClient.signIn.email>
>["data"]

type SignInSocialData = Awaited<
  ReturnType<typeof rawAuthClient.signIn.social>
>["data"]

type SignUpEmailData = Awaited<
  ReturnType<typeof rawAuthClient.signUp.email>
>["data"]

type RequestPasswordResetData = Awaited<
  ReturnType<typeof rawAuthClient.requestPasswordReset>
>["data"]

type ResetPasswordData = Awaited<
  ReturnType<typeof rawAuthClient.resetPassword>
>["data"]

export const authClient = {
  useSession: rawAuthClient.useSession,
  signIn: {
    email: (params: SignInEmailParams): Promise<AuthResult<SignInEmailData>> =>
      toAuthResult(rawAuthClient.signIn.email(params)),
    social: (
      params: SignInSocialParams
    ): Promise<AuthResult<SignInSocialData>> =>
      toAuthResult(rawAuthClient.signIn.social(params)),
  },
  signUp: {
    email: (params: SignUpEmailParams): Promise<AuthResult<SignUpEmailData>> =>
      toAuthResult(rawAuthClient.signUp.email(params)),
  },
  requestPasswordReset: (
    params: RequestPasswordResetParams
  ): Promise<AuthResult<RequestPasswordResetData>> =>
    toAuthResult(rawAuthClient.requestPasswordReset(params)),
  resetPassword: (
    params: ResetPasswordParams
  ): Promise<AuthResult<ResetPasswordData>> =>
    toAuthResult(rawAuthClient.resetPassword(params)),
}
