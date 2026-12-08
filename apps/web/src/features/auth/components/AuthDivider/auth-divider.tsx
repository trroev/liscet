import { Separator } from "@repo/ui/components/Separator"

export const AuthDivider = (): React.JSX.Element => (
  <div className="flex items-center gap-3">
    <Separator className="flex-1" />
    <span className="text-body-sm text-text-muted font-sans">or</span>
    <Separator className="flex-1" />
  </div>
)
