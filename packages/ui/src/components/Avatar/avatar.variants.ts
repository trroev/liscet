import type { VariantProps } from "@repo/ui/utils/tv"

import { tv } from "@repo/ui/utils/tv"

export const AVATAR_PX = {
  sm: 32,
  md: 48,
  lg: 96,
} as const satisfies Readonly<Record<string, number>>

export type AvatarSize = keyof typeof AVATAR_PX

export const avatar = tv({
  base: [
    "bg-accent text-accent-foreground relative inline-flex shrink-0 items-center justify-center overflow-hidden align-middle select-none",
  ],
  variants: {
    size: {
      sm: "text-body-sm size-8",
      md: "text-body size-12",
      lg: "font-display text-heading-md size-24",
    },
    shape: {
      circle: "rounded-full",
      square: "rounded-md",
    },
  },
  defaultVariants: {
    size: "md",
    shape: "circle",
  },
})

export type AvatarVariants = VariantProps<typeof avatar>
