"use client"

import { scopeSentry } from "@repo/logger/observability"
import { useEffect } from "react"

type SentryUserProps = {
  practitionerId: string | null
}

export const SentryUser = ({ practitionerId }: SentryUserProps): null => {
  useEffect(() => {
    scopeSentry({ practitionerId })
  }, [practitionerId])
  return null
}
