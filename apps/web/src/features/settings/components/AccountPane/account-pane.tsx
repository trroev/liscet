import { Avatar } from "@repo/ui/components/Avatar"
import type React from "react"
import { formatLongDate } from "../../lib/format-long-date"
import { DataExportRow } from "../DataExportRow"
import { DeleteAccountDialog } from "../DeleteAccountDialog"
import { DeletionBanner } from "../DeletionBanner"
import { SetPasswordDialog } from "../SetPasswordDialog"
import { SettingsGroup } from "../SettingsGroup"
import { SettingsRow } from "../SettingsRow"

export type AccountPaneProps = {
  avatarUrl: string | null
  deletedAt: Date | null
  email: string
  hasPassword: boolean
  initials: string
  memberSince: Date
  signOutSlot: React.ReactNode
}

export const AccountPane = ({
  avatarUrl,
  deletedAt,
  email,
  hasPassword,
  initials,
  memberSince,
  signOutSlot,
}: AccountPaneProps) => (
  <div className="space-y-10">
    {deletedAt ? <DeletionBanner deletedAt={deletedAt} /> : null}

    <SettingsGroup title="Profile">
      <div className="py-4">
        <Avatar
          alt="Profile photo"
          initials={initials}
          size="lg"
          src={avatarUrl}
        />
      </div>
      <SettingsRow label="Email">
        <span className="text-text-primary">{email}</span>
      </SettingsRow>
      <SettingsRow label="Member since">
        <span className="text-text-primary">{formatLongDate(memberSince)}</span>
      </SettingsRow>
    </SettingsGroup>

    {hasPassword ? null : (
      <SettingsGroup title="Sign-in">
        <SettingsRow
          description="You sign in with Google. Set a password to also sign in with your email."
          label="Password"
        >
          <SetPasswordDialog />
        </SettingsRow>
      </SettingsGroup>
    )}

    <SettingsGroup title="Session">
      <SettingsRow
        description="Sign out of your account on this device."
        label="Sign out"
      >
        {signOutSlot}
      </SettingsRow>
    </SettingsGroup>

    <SettingsGroup title="Data">
      <DataExportRow />
    </SettingsGroup>

    {deletedAt ? null : (
      <SettingsGroup title="Danger zone" tone="destructive">
        <SettingsRow
          description={
            hasPassword
              ? "Permanently delete your account and all of its data after a 30-day grace period."
              : "Permanently delete your account and all of its data after a 30-day grace period. Set a password first: deleting asks you to confirm it."
          }
          label="Delete account"
        >
          <DeleteAccountDialog />
        </SettingsRow>
      </SettingsGroup>
    )}
  </div>
)
