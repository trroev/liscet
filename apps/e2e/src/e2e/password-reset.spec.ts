import { expect, test } from "@playwright/test"

const FORGOT_LINK = /forgot or never set a password/iu
const FORGOT_URL = /\/forgot-password$/u
const SENT_CONFIRMATION = /If an account exists for nobody@example\.test/u
const INVALID_LINK = /This password link is invalid or has expired/u

test.describe("password reset", () => {
  test("requests a reset link from sign-in without revealing whether the account exists", async ({
    page,
  }) => {
    await page.goto("/sign-in")
    await page.getByRole("link", { name: FORGOT_LINK }).click()
    await expect(page).toHaveURL(FORGOT_URL)

    await page.getByLabel("Email").fill("nobody@example.test")
    await page.getByRole("button", { name: "Email me a link" }).click()

    await expect(page.getByText(SENT_CONFIRMATION)).toBeVisible()
  })

  test("offers a new link when the reset page has no token", async ({
    page,
  }) => {
    await page.goto("/reset-password")

    await expect(page.getByText(INVALID_LINK)).toBeVisible()
    await expect(
      page.getByRole("link", { name: "Request a new link" }),
    ).toHaveAttribute("href", "/forgot-password")
  })

  test("explains an unknown token on submit", async ({ page }) => {
    await page.goto("/reset-password?token=not-a-real-token")

    await page.getByLabel("New password").fill("Passw0rd!Passw0rd")
    await page.getByLabel("Confirm password").fill("Passw0rd!Passw0rd")
    await page.getByRole("button", { name: "Set password" }).click()

    await expect(page.getByText(INVALID_LINK)).toBeVisible()
  })
})
