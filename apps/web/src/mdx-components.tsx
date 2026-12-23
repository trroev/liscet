import type { MDXComponents } from "mdx/types"

import Link from "next/link"

const LINK_CLASS = "text-text-primary underline hover:text-accent"

const components = {
  h1: ({ children }) => (
    <h1 className="font-display text-heading-xl text-text-primary lg:text-heading-2xl max-w-3xl">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="font-display text-heading-md text-text-primary pt-4">
      {children}
    </h2>
  ),
  p: ({ children }) => (
    <p className="text-body-lg text-text-secondary">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="text-body-lg text-text-secondary list-disc space-y-2 pl-6">
      {children}
    </ul>
  ),
  strong: ({ children }) => (
    <strong className="text-text-primary font-semibold">{children}</strong>
  ),
  a: ({ children, href }) =>
    href?.startsWith("/") ? (
      <Link className={LINK_CLASS} href={href}>
        {children}
      </Link>
    ) : (
      <a className={LINK_CLASS} href={href}>
        {children}
      </a>
    ),
} as const satisfies MDXComponents

export function useMDXComponents(): MDXComponents {
  return components
}
