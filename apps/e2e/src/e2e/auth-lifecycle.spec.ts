import { randomBytes } from "node:crypto"
import { expect, test } from "@playwright/test"

import { e2eSignupEmail } from "../fixtures/test-env"
import { OnboardingPage } from "../page-objects/onboarding-page"
import { SettingsPage } from "../page-objects/settings-page"
import { SignUpPage } from "../page-objects/sign-up-page"
import { SiteHeader } from "../page-objects/site-header"

const SIGN_OUT_BUTTON = /sign out/iu
const LICENSE_OPTION_LABEL = "California — LCSW"
const ADDED_LICENSE_LABEL = "Connecticut — LICSW"
const LICENSE_PICKER = /license type/iu
const COURSE_TITLE = "E2E Ethics"
const EDITED_COURSE_TITLE = "E2E Ethics Revised"
const APPROVING_BODY_LABEL = "Approving body (optional)"
const EDIT_COURSE_URL = /\/courses\/[\w-]+\/edit$/u

const uniqueSlug = (): string => `e2e-user-${randomBytes(3).toString("hex")}`

const isoDate = (date: Date): string => date.toISOString().slice(0, 10)

test("auth lifecycle: sign-up, onboarding, licenses, courses, account settings, sign-out", async ({
  page,
}, testInfo) => {
  const email = e2eSignupEmail(testInfo.retry)
  const password = "Passw0rd!Passw0rd"
  const name = "E2E User"

  const signUp = new SignUpPage(page)
  await signUp.goto()
  await signUp.signUp({ name, email, password })

  await page.waitForURL("/onboarding")

  const slug = uniqueSlug()
  const now = new Date()
  const onboarding = new OnboardingPage(page)
  await onboarding.completeOnboarding({
    expiresAt: isoDate(
      new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()),
    ),
    issuedAt: isoDate(
      new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()),
    ),
    licenseNumber: "LCSW-12345",
    licenseOptionLabel: LICENSE_OPTION_LABEL,
    slug,
  })

  await page.waitForURL(`/${slug}`)
  await expect(
    page.getByRole("heading", { name: LICENSE_OPTION_LABEL }),
  ).toBeVisible()

  await page.goto(`/${slug}/licenses`)
  await page.getByRole("button", { name: "Add license" }).click()
  const addDialog = page.getByRole("dialog")
  await addDialog.getByRole("combobox", { name: LICENSE_PICKER }).click()
  await page.getByRole("option", { name: ADDED_LICENSE_LABEL }).click()
  await addDialog.getByLabel("License number").fill("LICSW-42")
  await addDialog
    .getByLabel("Issue date")
    .fill(
      isoDate(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())),
    )
  await addDialog
    .getByLabel("Expiration date")
    .fill(
      isoDate(new Date(now.getFullYear() + 1, now.getMonth(), now.getDate())),
    )
  await addDialog.getByRole("button", { name: "Add license" }).click()
  await expect(addDialog).toBeHidden()
  await expect(
    page.getByRole("heading", { name: ADDED_LICENSE_LABEL }),
  ).toBeVisible()

  await page.goto(`/${slug}`)
  await expect(
    page.getByRole("heading", { name: ADDED_LICENSE_LABEL }),
  ).toBeVisible()

  await page.goto(`/${slug}/licenses`)
  await page
    .getByRole("region", { name: ADDED_LICENSE_LABEL })
    .getByRole("button", { name: "Remove" })
    .click()
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Remove license" })
    .click()
  await expect(
    page.getByRole("heading", { name: ADDED_LICENSE_LABEL }),
  ).toHaveCount(0)
  await expect(
    page.getByRole("heading", { name: LICENSE_OPTION_LABEL }),
  ).toBeVisible()

  await page.goto(`/${slug}/courses/new`)
  await page.getByLabel("Course title").fill(COURSE_TITLE)
  await page
    .getByLabel("Completion date")
    .fill(
      isoDate(new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())),
    )
  await page.getByLabel("Credit hours").fill("2")
  await page.getByRole("combobox", { name: "Format" }).click()
  await page.getByRole("option", { name: "Live" }).click()
  await page.getByRole("combobox", { name: APPROVING_BODY_LABEL }).click()
  await page.getByRole("option", { name: "APA" }).click()
  await page.getByRole("checkbox", { name: "Law And Ethics" }).click()
  await page.getByRole("button", { name: "Log course" }).click()
  await page.waitForURL(`/${slug}`)

  await page.goto(`/${slug}/courses`)
  await page
    .getByRole("region", { name: COURSE_TITLE })
    .getByRole("button", { name: "Edit" })
    .click()
  await page.waitForURL(EDIT_COURSE_URL)
  await expect(
    page.getByRole("checkbox", { name: "Law And Ethics" }),
  ).toBeChecked()
  await expect(
    page.getByRole("combobox", { name: APPROVING_BODY_LABEL }),
  ).toHaveText("APA")
  await page.getByLabel("Course title").fill(EDITED_COURSE_TITLE)
  await page.getByLabel("Credit hours").fill("5")
  await page.getByRole("button", { name: "Save changes" }).click()
  await page.waitForURL(`/${slug}/courses`)
  const editedCourse = page.getByRole("region", { name: EDITED_COURSE_TITLE })
  await expect(editedCourse.getByText("Credited to")).toBeVisible()
  await expect(editedCourse.getByText("law-and-ethics")).toBeVisible()
  await expect(editedCourse.getByText("5 hours").first()).toBeVisible()
  await editedCourse.getByRole("button", { name: "Edit" }).click()
  await page.waitForURL(EDIT_COURSE_URL)
  await expect(
    page.getByRole("combobox", { name: APPROVING_BODY_LABEL }),
  ).toHaveText("APA")

  await page.goto("/profile")
  await page.waitForURL(`/${slug}/settings/account`)

  const settings = new SettingsPage(page)
  await settings.gotoAccount(slug)
  await settings.expectEmail(email)
  await settings.expectMemberSince()

  await settings.signOut()
  await page.waitForURL("/")

  const header = new SiteHeader(page)
  await header.expectSignedOut()
  await expect(page.getByRole("button", { name: SIGN_OUT_BUTTON })).toHaveCount(
    0,
  )
})
