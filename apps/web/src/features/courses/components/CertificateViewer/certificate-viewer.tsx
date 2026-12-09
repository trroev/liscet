"use client"

import { Button, button } from "@repo/ui/components/Button"
import { Dialog } from "@repo/ui/components/Dialog"
import Image from "next/image"
import { useState, useTransition } from "react"
import { match } from "ts-pattern"
import { getCertificateUrl } from "../../actions/get-certificate-url"
import type { CertificateUrlData } from "../../lib/types"

export type CertificateViewerProps = {
  courseId: string
}

const CertificatePreview = ({
  kind,
  url,
}: CertificateUrlData): React.JSX.Element =>
  match(kind)
    .with("image", () => (
      <div className="bg-background relative h-[70vh] w-full rounded-md">
        <Image
          alt="Certificate"
          className="object-contain"
          fill
          sizes="(min-width: 56rem) 56rem, 100vw"
          src={url}
          unoptimized
        />
      </div>
    ))
    .with("pdf", () => (
      <object
        className="border-border h-[70vh] w-full rounded-md border"
        data={url}
        title="Certificate"
        type="application/pdf"
      >
        <p className="text-body-sm text-text-secondary p-4 font-sans">
          Your browser can&apos;t show this PDF here. Open it in a new tab
          instead.
        </p>
      </object>
    ))
    .with("other", () => (
      <p className="text-body-sm text-text-secondary font-sans">
        This certificate can&apos;t be shown here. Open it in a new tab instead.
      </p>
    ))
    .exhaustive()

/**
 * Opens a Course's certificate in a lightbox, through a short-lived signed
 * URL fetched on each open. Images and PDFs show inline; anything else
 * falls back to the new-tab link.
 */
export const CertificateViewer = ({
  courseId,
}: CertificateViewerProps): React.JSX.Element => {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [certificate, setCertificate] = useState<CertificateUrlData | null>(
    null
  )

  const handleOpen = (): void => {
    setError(null)
    startTransition(async () => {
      const result = await getCertificateUrl(courseId)
      match(result)
        .with({ status: "success" }, ({ data }) => {
          setCertificate(data)
        })
        .with({ status: "error" }, ({ message }) => {
          setError(message)
        })
        .exhaustive()
    })
  }

  return (
    <div className="space-y-2">
      <Button
        disabled={isPending}
        onClick={handleOpen}
        size="sm"
        type="button"
        variant="outline"
      >
        {isPending ? "Opening…" : "View certificate"}
      </Button>
      {error ? (
        <p
          aria-live="polite"
          className="text-body-sm text-destructive font-sans"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <Dialog.Root
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setCertificate(null)
          }
        }}
        open={certificate !== null}
      >
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup size="xl">
            <Dialog.Title>Certificate</Dialog.Title>
            {certificate === null ? null : (
              <div className="mt-4 flex flex-col gap-4">
                <CertificatePreview {...certificate} />
                <div className="flex justify-end gap-2">
                  <a
                    className={button({ size: "sm", variant: "outline" })}
                    href={certificate.url}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Open in new tab
                  </a>
                  <Dialog.Close
                    render={
                      <Button size="sm" variant="ghost">
                        Close
                      </Button>
                    }
                  />
                </div>
              </div>
            )}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
