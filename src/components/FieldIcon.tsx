import type { FieldKey } from '@/lib/types'
import { cn } from '@/lib/utils'

// One line style for every field: 24px grid, 1.7 stroke, round ends.
const PATHS: Record<FieldKey, React.ReactNode> = {
  // a hanger
  product_type: (
    <>
      <path d="M10 5.2a2 2 0 1 1 2.6 1.9c-.4.1-.6.5-.6.9v1" />
      <path d="M12 9 3.6 15.3c-.8.6-.4 1.9.6 1.9h15.6c1 0 1.4-1.3.6-1.9L12 9z" />
    </>
  ),
  // a stack of folded cloth
  fabric: (
    <>
      <rect x="3" y="4.5" width="15" height="4.6" rx="2.3" />
      <rect x="6" y="9.1" width="15" height="4.6" rx="2.3" />
      <rect x="3" y="13.7" width="15" height="4.6" rx="2.3" />
    </>
  ),
  // a needle and thread
  technique: (
    <>
      <path d="M4 20 15.6 8.4" />
      <path d="M15.2 5.6a2 2 0 0 1 3.2 2.4L16.6 9.6a1 1 0 0 1-1.4 0l-.8-.8a1 1 0 0 1 0-1.4z" />
      <path d="M17.6 7.6c3 2.2 3 6.6-.2 8.7-2.4 1.6-5.5 1-7.4 3.2" />
    </>
  ),
  // a drop of dye
  colour: (
    <>
      <path d="M12 3.5c2.8 3.6 6 7 6 10.5a6 6 0 0 1-12 0c0-3.5 3.2-6.9 6-10.5z" />
      <path d="M9.4 14.3a2.6 2.6 0 0 0 2.6 2.6" />
    </>
  ),
  // a price tag
  price: (
    <>
      <path d="M3.5 12.6V5.5a2 2 0 0 1 2-2h7.1a2 2 0 0 1 1.4.6l6.4 6.4a2 2 0 0 1 0 2.8l-7.1 7.1a2 2 0 0 1-2.8 0L4.1 14a2 2 0 0 1-.6-1.4z" />
      <circle cx="8.4" cy="8.4" r="1.5" />
    </>
  ),
  // an hourglass
  days: (
    <>
      <path d="M7 3.5h10M7 20.5h10" />
      <path d="M8 3.5v2.2c0 2.3 4 3.8 4 6.3s-4 4-4 6.3v2.2M16 3.5v2.2c0 2.3-4 3.8-4 6.3s4 4 4 6.3v2.2" />
      <path d="M10 18.3h4" />
    </>
  ),
  // a four-petal booti
  motif: (
    <>
      <circle cx="12" cy="7.4" r="2.7" />
      <circle cx="16.6" cy="12" r="2.7" />
      <circle cx="12" cy="16.6" r="2.7" />
      <circle cx="7.4" cy="12" r="2.7" />
      <circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  // a place pin
  origin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  // a four-point spark
  extras: <path d="M12 3.5c.6 4.4 4.1 7.9 8.5 8.5-4.4.6-7.9 4.1-8.5 8.5-.6-4.4-4.1-7.9-8.5-8.5 4.4-.6 7.9-4.1 8.5-8.5z" />,
}

export function FieldIcon({ field, className }: { field: FieldKey; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('size-6 shrink-0', className)}
      aria-hidden
    >
      {PATHS[field]}
    </svg>
  )
}
