import "server-only"
import { createAuth } from "@repo/auth"

export const auth = createAuth({
  options: {
    trustedOrigins: ["https://liscet.localhost", "https://*.liscet.localhost"],
  },
})
