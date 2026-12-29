import { setupServer } from "msw/node"

export const server = setupServer()

export { HttpResponse, http } from "msw"

export {
  authErrorHandler,
  authGetSessionHandler,
  authSignInHandler,
  authSignInSocialHandler,
  authSignOutHandler,
  authSignUpHandler,
  captureAuthRequestBodies,
  type SessionPayload,
  type SocialSignInPayload,
} from "./handlers"
