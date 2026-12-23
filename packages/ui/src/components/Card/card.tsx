import type React from "react"

import Link from "next/link"

import { cn } from "@repo/ui/utils/cn"

export type CardProps = {
  href: string
  media?: React.ReactNode
  badges?: React.ReactNode
  lockUp: {
    title: string
    body?: string
  }
  className?: string
  titleAs?: "h2" | "h3"
}

export const Card = ({
  href,
  media,
  badges,
  lockUp,
  className,
  titleAs: Title = "h3",
}: CardProps) => (
  <Link
    className={cn(
      "group focus-visible:ring-accent focus-visible:ring-offset-background flex flex-col space-y-3 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
      className,
    )}
    href={href}
  >
    <div className="bg-surface relative aspect-4/3 w-full overflow-hidden rounded-md">
      {media}
    </div>
    {badges ? (
      <div className="flex flex-wrap items-center gap-2">{badges}</div>
    ) : null}
    <div className="flex flex-col space-y-1">
      <Title className="font-display text-heading-md text-text-primary">
        {lockUp.title}
      </Title>
      {lockUp.body ? (
        <p className="text-body-sm text-text-secondary font-sans">
          {lockUp.body}
        </p>
      ) : null}
    </div>
  </Link>
)
