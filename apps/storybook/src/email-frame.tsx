import type { ReactElement } from "react"

import { useEffect, useState } from "react"

import { render } from "@react-email/render"

const frameStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid #e5e7eb",
  borderRadius: "8px",
  height: "640px",
  width: "640px",
} as const

export const EmailFrame = ({
  email,
}: {
  email: ReactElement
}): ReactElement => {
  const [markup, setMarkup] = useState("")

  useEffect(() => {
    let isActive = true
    const renderMarkup = async (): Promise<void> => {
      const html = await render(email).catch(
        (error: unknown) => `Could not render this email: ${String(error)}`
      )
      if (isActive) {
        setMarkup(html)
      }
    }
    void renderMarkup()
    return () => {
      isActive = false
    }
  }, [email])

  return (
    <iframe
      sandbox=""
      srcDoc={markup}
      style={frameStyle}
      title="Email preview"
    />
  )
}
