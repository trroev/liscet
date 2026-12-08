import { beforeEach, describe, expect, it, vi } from "vitest"

type SyncHook = { after: (user: unknown) => Promise<void> }

type SyncHooks = {
  user: { create: SyncHook; update: SyncHook; delete: SyncHook }
}

type CapturedAuthOptions = { databaseHooks: SyncHooks }

type CapturedCreateAuthInput = { options: CapturedAuthOptions }

const db = {}
const linkPractitioner = vi.fn()
const captureException = vi.fn()

let capturedOptions: CapturedAuthOptions | undefined
const createAuth = vi.fn(
  ({ options }: CapturedCreateAuthInput): CapturedAuthOptions => {
    capturedOptions = options
    return options
  }
)

vi.mock("server-only", () => ({}))

vi.mock("@repo/logger/observability", () => ({ captureException }))

vi.mock("@repo/db/client", () => ({ db }))

vi.mock("@repo/db/practitioner", () => ({
  deletePractitioner: vi.fn(),
  linkPractitioner,
  updatePractitioner: vi.fn(),
}))

vi.mock("@repo/auth", () => ({ createAuth }))

const loadHooks = async (): Promise<SyncHooks> => {
  await import("./auth.server")
  if (!capturedOptions) {
    throw new Error("createAuth was not invoked by auth.server")
  }
  return capturedOptions.databaseHooks
}

const googleUser = {
  id: "ba-user-1",
  name: "Ada Lovelace",
  email: "ada@example.com",
  image: "https://lh3.googleusercontent.com/a/ada",
}

const syncedProfile = {
  displayName: "Ada Lovelace",
  email: "ada@example.com",
  imageUrl: "https://lh3.googleusercontent.com/a/ada",
}

describe("auth.server sync hooks", () => {
  beforeEach(() => {
    vi.resetModules()
    capturedOptions = undefined
    linkPractitioner.mockReset()
    captureException.mockReset()
  })

  it("should link the practitioner on create, carrying the Google avatar url", async () => {
    const hooks = await loadHooks()

    await hooks.user.create.after(googleUser)

    expect(linkPractitioner).toHaveBeenCalledWith({
      betterAuthId: "ba-user-1",
      db,
      profile: syncedProfile,
    })
  })

  it("should report a sync failure to Sentry without rethrowing", async () => {
    const failure = new Error("database down")
    linkPractitioner.mockRejectedValueOnce(failure)
    const hooks = await loadHooks()

    await expect(hooks.user.create.after(googleUser)).resolves.toBeUndefined()
    expect(captureException).toHaveBeenCalledWith(failure)
  })
})
