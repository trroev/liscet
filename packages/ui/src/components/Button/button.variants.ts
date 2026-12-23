import type { VariantProps } from "@repo/ui/utils/tv"

import { tv } from "@repo/ui/utils/tv"

export const button = tv({
  base: [
    "inline-flex items-center justify-center gap-2 rounded-md font-sans font-medium whitespace-nowrap transition-colors",
    "focus-visible:ring-accent focus-visible:ring-offset-background focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
    "data-disabled:cursor-not-allowed data-disabled:opacity-50",
  ],
  variants: {
    variant: {
      primary: "bg-accent text-accent-foreground hover:bg-accent-hover",
      secondary:
        "bg-secondary text-secondary-foreground hover:bg-secondary-hover",
      outline:
        "border-border text-text-primary hover:bg-text-primary/8 border bg-transparent",
      ghost: "text-text-primary hover:bg-text-primary/8 bg-transparent",
      destructive:
        "bg-destructive text-destructive-foreground hover:bg-destructive-hover",
    },
    size: {
      sm: "text-body-sm h-8 px-3",
      md: "text-body h-10 px-4",
      lg: "text-body-lg h-12 px-6",
      icon: "size-10",
    },
  },
  defaultVariants: {
    variant: "primary",
    size: "md",
  },
})

export type ButtonVariants = VariantProps<typeof button>
