"use client"

import { useEffect } from "react"

import { scopeSentry } from "@repo/logger/observability"

type SentryUserProps = {
  practitionerId: string | null
}

export const SentryUser = ({ practitionerId }: SentryUserProps): null => {
  useEffect(() => {
    scopeSentry({ practitionerId })
  }, [practitionerId])
  return null
}
