"use client"

import { Button } from "@repo/ui/components/Button"
import { Dialog } from "@repo/ui/components/Dialog"
import { FormError } from "@repo/ui/components/FormError"
import { useState, useTransition } from "react"
import { COURSES_QUERY_KEY, DASHBOARD_QUERY_KEY } from "~/lib/query-keys"
import { useActionForm } from "~/lib/use-action-form"
import { deleteCourse } from "../../actions/delete-course"

export type DeleteCourseDialogProps = {
  courseId: string
  courseTitle: string
}

export const DeleteCourseDialog = ({
  courseId,
  courseTitle,
}: DeleteCourseDialogProps): React.JSX.Element => {
  const [isOpen, setIsOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const { clearServerError, serverError, submit } = useActionForm({
    onSuccess: () => setIsOpen(false),
    queryKeys: [COURSES_QUERY_KEY, DASHBOARD_QUERY_KEY],
  })

  const handleOpenChange = (open: boolean): void => {
    clearServerError()
    setIsOpen(open)
  }

  const handleDelete = (): void => {
    startTransition(async () => {
      await submit(() => deleteCourse(courseId))
    })
  }

  return (
    <Dialog.Root onOpenChange={handleOpenChange} open={isOpen}>
      <Dialog.Trigger
        render={
          <Button size="sm" variant="destructive">
            Delete
          </Button>
        }
      />
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup size="sm">
          <Dialog.Title>Delete course</Dialog.Title>
          <Dialog.Description>
            {courseTitle}, its credited hours and its certificate will be
            permanently deleted. This can&apos;t be undone.
          </Dialog.Description>
          <div className="mt-4 flex flex-col gap-4">
            <FormError message={serverError} />
            <div className="flex justify-end gap-2">
              <Dialog.Close render={<Button variant="ghost">Cancel</Button>} />
              <Button
                disabled={isPending}
                onClick={handleDelete}
                type="button"
                variant="destructive"
              >
                {isPending ? "Deleting…" : "Delete course"}
              </Button>
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
