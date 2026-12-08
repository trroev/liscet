import { expect, test } from "@playwright/test"
import { SiteHeader } from "../page-objects/site-header"

type PublicPage = {
  readonly label: string
  readonly pattern: RegExp
  readonly heading: string
}

const HEADER_PAGES = [
  { label: "About", pattern: /\/about$/u, heading: "About Liscet" },
  { label: "Contact", pattern: /\/contact$/u, heading: "Contact" },
] as const satisfies ReadonlyArray<PublicPage>

const FOOTER_PAGES = [
  {
    label: "Disclaimer",
    pattern: /\/legal\/disclaimer$/u,
    heading: "Disclaimer",
  },
  { label: "Privacy", pattern: /\/legal\/privacy$/u, heading: "Privacy" },
] as const satisfies ReadonlyArray<PublicPage>

const ABOUT_URL = /\/about$/u

const MOBILE_VIEWPORT = { width: 390, height: 844 } as const

const SIGN_IN = /sign in/iu
const SIGN_IN_URL = /\/sign-in$/u
const DISALLOW_ALL = /^Disallow: \/$/mu
const SITEMAP_DIRECTIVE = /^Sitemap:/imu
const RESERVED_PATHS = ["/pricing", "/admin"] as const
const SIGN_IN_PATH = /\/sign-in(?:\?|$)/u
const SUPPORT_EMAIL = "support@liscet.com"
const TRACKING_COPY = /helps you track your CE Hours/iu
const COMPLIANCE_COPY =
  /remain responsible for verifying your compliance with your state board/iu

test.describe("marketing navigation", () => {
  test("navigates to each marketing page from the desktop header", async ({
    page,
  }) => {
    const header = new SiteHeader(page)

    for (const { label, pattern, heading } of HEADER_PAGES) {
      await page.goto("/")
      await header.clickNavLink(label)
      await expect(page).toHaveURL(pattern)
      await expect(
        page.getByRole("heading", { level: 1, name: heading })
      ).toBeVisible()
    }
  })

  test("navigates to each legal page from the footer", async ({ page }) => {
    const footer = page.getByRole("navigation", { name: "Legal" })

    for (const { label, pattern, heading } of FOOTER_PAGES) {
      await page.goto("/")
      await footer.getByRole("link", { name: label }).click()
      await expect(page).toHaveURL(pattern)
      await expect(
        page.getByRole("heading", { level: 1, name: heading })
      ).toBeVisible()
    }
  })

  test("navigates from the mobile hamburger menu", async ({ page }) => {
    await page.setViewportSize(MOBILE_VIEWPORT)
    const header = new SiteHeader(page)

    await page.goto("/")
    await header.openMobileMenu()
    await header.clickNavLink("About")

    await expect(page).toHaveURL(ABOUT_URL)
  })

  test("links the landing page to sign-in", async ({ page }) => {
    await page.goto("/")

    await page.getByRole("main").getByRole("link", { name: SIGN_IN }).click()

    await expect(page).toHaveURL(SIGN_IN_URL)
  })

  test("offers a mailto link and no form on the contact page", async ({
    page,
  }) => {
    await page.goto("/contact")

    await expect(
      page.getByRole("link", { name: SUPPORT_EMAIL })
    ).toHaveAttribute("href", `mailto:${SUPPORT_EMAIL}`)
    await expect(page.getByRole("main").locator("form")).toHaveCount(0)
  })

  test("keeps the compliance disclaimer", async ({ page }) => {
    await page.goto("/legal/disclaimer")

    await expect(page.getByRole("main")).toContainText(TRACKING_COPY)
    await expect(page.getByRole("main")).toContainText(COMPLIANCE_COPY)
  })

  for (const path of RESERVED_PATHS) {
    test(`serves no page at the reserved path ${path}`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 })

      expect(response.status()).toBe(404)
    })
  }

  test("asks an anonymous visitor to sign in at an unreserved slug, without revealing whether it exists", async ({
    request,
  }) => {
    const response = await request.get("/no-such-practitioner", {
      maxRedirects: 0,
    })

    expect(response.status()).toBe(307)
    expect(response.headers().location).toMatch(SIGN_IN_PATH)
  })
})

test.describe("search indexing", () => {
  test("robots.txt disallows all crawling", async ({ request }) => {
    const response = await request.get("/robots.txt")
    const body = await response.text()

    expect(body).toMatch(DISALLOW_ALL)
    expect(body).not.toMatch(SITEMAP_DIRECTIVE)
  })

  test("serves no sitemap", async ({ request }) => {
    const response = await request.get("/sitemap.xml", { maxRedirects: 0 })

    expect(response.status()).toBe(404)
  })
})
