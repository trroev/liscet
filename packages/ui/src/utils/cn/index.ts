import type { ClassValue } from "clsx"

import { twMergeConfig } from "@repo/ui/utils/twMergeConfig"
import { clsx } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

const twMerge = extendTailwindMerge(twMergeConfig)

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs))
