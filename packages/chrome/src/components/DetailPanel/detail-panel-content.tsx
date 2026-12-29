"use client"

import type React from "react"

import { useEffect } from "react"

import { useDetailPanelContent } from "./detail-panel-context"

export type DetailPanelContentProps = {
  children: React.ReactNode
}

export const DetailPanelContent = ({ children }: DetailPanelContentProps) => {
  const { setContent } = useDetailPanelContent()

  useEffect(() => {
    // biome-ignore lint/nursery/useReactCompiler: the provider outlives this component, so its content can only be set after this one renders
    setContent(children)
    return () => setContent(null)
  }, [children, setContent])

  return null
}
