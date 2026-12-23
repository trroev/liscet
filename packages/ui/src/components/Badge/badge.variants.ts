import type { VariantProps } from "@repo/ui/utils/tv"

import { tv } from "@repo/ui/utils/tv"

export const badge = tv({
  base: "text-caption inline-flex max-w-full items-center overflow-hidden rounded-sm px-2 py-0.5 font-sans tracking-widest whitespace-nowrap uppercase",
  variants: {
    variant: {
      default: "bg-accent text-accent-foreground",
      muted: "border-border bg-surface text-text-secondary border",
      success: "bg-success text-success-foreground",
      warning: "bg-warning text-warning-foreground",
      info: "bg-info text-info-foreground",
      destructive: "bg-destructive text-destructive-foreground",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

export type BadgeVariants = VariantProps<typeof badge>
