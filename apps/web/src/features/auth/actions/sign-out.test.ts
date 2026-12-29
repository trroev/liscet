import { expect, it, vi } from "vitest"

const signOut = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("../auth.server", () => ({ auth: { api: { signOut } } }))

const { signOutAction } = await import("./sign-out")

it("lets a failed sign-out reach the error page instead of returning it", async () => {
  signOut.mockRejectedValueOnce(new Error("auth is down"))

  await expect(signOutAction()).rejects.toThrow("auth is down")
})
