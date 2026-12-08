"use client"

import { Tabs as BaseTabs } from "@base-ui/react/tabs"
import { cn } from "@repo/ui/utils/cn"

export type TabsRootProps = React.ComponentProps<typeof BaseTabs.Root>
export const TabsRoot = ({ className, ...props }: TabsRootProps) => (
  <BaseTabs.Root className={cn("flex flex-col gap-4", className)} {...props} />
)

export type TabsListProps = React.ComponentProps<typeof BaseTabs.List>
export const TabsList = ({ className, ...props }: TabsListProps) => (
  <BaseTabs.List
    className={cn(
      "border-border relative inline-flex items-center gap-1 border-b",
      className
    )}
    {...props}
  />
)

export type TabsTabProps = React.ComponentProps<typeof BaseTabs.Tab>
export const TabsTab = ({ className, ...props }: TabsTabProps) => (
  <BaseTabs.Tab
    className={cn(
      "text-body-sm text-text-secondary relative inline-flex h-10 items-center justify-center px-3 font-sans font-medium whitespace-nowrap transition-colors",
      "hover:text-text-primary",
      "focus-visible:ring-accent focus-visible:ring-offset-background focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
      "data-disabled:cursor-not-allowed data-disabled:opacity-50",
      "data-selected:text-text-primary",
      className
    )}
    {...props}
  />
)

export type TabsIndicatorProps = React.ComponentProps<typeof BaseTabs.Indicator>
export const TabsIndicator = ({ className, ...props }: TabsIndicatorProps) => (
  <BaseTabs.Indicator
    className={cn(
      "bg-accent absolute bottom-0 left-0 h-0.5 w-(--active-tab-width) translate-x-(--active-tab-left) transition-[transform,width] duration-200",
      className
    )}
    {...props}
  />
)

export type TabsPanelProps = React.ComponentProps<typeof BaseTabs.Panel>
export const TabsPanel = ({ className, ...props }: TabsPanelProps) => (
  <BaseTabs.Panel
    className={cn(
      "focus-visible:ring-accent focus-visible:ring-offset-background focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
      className
    )}
    {...props}
  />
)
