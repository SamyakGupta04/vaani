import * as React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

// Bottom sheet on a phone, centred panel on a wide screen.
const Sheet = Dialog.Root

function SheetContent({
  className, children, title, closeLabel, ...props
}: React.ComponentProps<typeof Dialog.Content> & { title: string; closeLabel: string }) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 animate-fade bg-ink/40 backdrop-blur-[4px]" />
      <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            'relative max-h-[92dvh] w-full max-w-3xl animate-sheet overflow-y-auto rounded-t-[32px] bg-white p-5 shadow-[0_30px_80px_-30px_rgb(21_19_15/0.5)] outline-none sm:rounded-[32px] sm:p-7',
            className,
          )}
          {...props}
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <Dialog.Close
            aria-label={closeLabel}
            className="absolute top-4 right-4 z-10 grid size-11 place-items-center rounded-full bg-white ring-[1.5px] ring-ink hover:bg-wash-butter"
          >
            <X className="size-5" strokeWidth={2.6} />
          </Dialog.Close>
          {children}
        </Dialog.Content>
      </div>
    </Dialog.Portal>
  )
}

export { Sheet, SheetContent }
