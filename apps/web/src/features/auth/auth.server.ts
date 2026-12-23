import "server-only"

import { after } from "next/server"

import { createAuth } from "@repo/auth"

import { sendPasswordResetEmail } from "./lib/send-password-reset-email"

export const auth = createAuth({
  options: {
    trustedOrigins: ["https://liscet.localhost", "https://*.liscet.localhost"],
    advanced: {
      backgroundTasks: { handler: (task) => after(() => task) },
    },
    emailAndPassword: {
      enabled: true,
      sendResetPassword: ({ user, url }) =>
        sendPasswordResetEmail({ email: user.email, url }),
    },
  },
})
