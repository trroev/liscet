"use client"

import { useSyncExternalStore } from "react"

import { RiComputerLine, RiMoonLine, RiSunLine } from "@remixicon/react"
import { Menu } from "@repo/ui/components/Menu"
import { cn } from "@repo/ui/utils/cn"
import { useTheme } from "next-themes"
import { match } from "ts-pattern"

const THEMES = ["light", "dark", "system"] as const satisfies readonly (
  | "light"
  | "dark"
  | "system"
)[]

type Theme = (typeof THEMES)[number]

const isTheme = (value: string): value is Theme =>
  THEMES.some((theme) => theme === value)

const triggerClass = cn(
  "text-text-secondary inline-flex size-10 items-center justify-center rounded-md",
  "hover:bg-surface hover:text-text-primary",
  "focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-2"
)

const subscribeToNothing = () => () => undefined

export const ThemeToggle = (): React.JSX.Element => {
  const { theme, setTheme } = useTheme()
  const isHydrated = useSyncExternalStore(
    subscribeToNothing,
    (): boolean => true,
    (): boolean => false
  )

  const current: Theme =
    isHydrated && theme && isTheme(theme) ? theme : "system"

  return (
    <Menu.Root>
      <Menu.Trigger aria-label="Change theme" className={triggerClass}>
        {match(current)
          .with("light", () => <RiSunLine aria-hidden className="size-4" />)
          .with("dark", () => <RiMoonLine aria-hidden className="size-4" />)
          .with("system", () => (
            <RiComputerLine aria-hidden className="size-4" />
          ))
          .exhaustive()}
      </Menu.Trigger>
      <Menu.Content align="end" sideOffset={8}>
        <Menu.RadioGroup
          onValueChange={(value) => {
            if (isTheme(value)) {
              setTheme(value)
            }
          }}
          value={current}
        >
          <Menu.RadioItem value="light">
            <RiSunLine aria-hidden className="size-4" />
            Light
          </Menu.RadioItem>
          <Menu.RadioItem value="dark">
            <RiMoonLine aria-hidden className="size-4" />
            Dark
          </Menu.RadioItem>
          <Menu.RadioItem value="system">
            <RiComputerLine aria-hidden className="size-4" />
            System
          </Menu.RadioItem>
        </Menu.RadioGroup>
      </Menu.Content>
    </Menu.Root>
  )
}
