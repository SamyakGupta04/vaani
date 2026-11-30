import { Check } from 'lucide-react'
import { LABEL, UI } from '@/lib/copy'
import { useLang } from '@/lib/lang'
import { hasValue, type FieldKey, type Fields } from '@/lib/types'
import { cn } from '@/lib/utils'
import { FieldIcon } from './FieldIcon'

interface Props {
  field: FieldKey
  fields: Fields
  asking?: boolean
  changed?: boolean
  onTap?: () => void
  delay?: number
  className?: string
}

const noGloss = (s: string) => s.replace(/\s*\([^)]*\)/g, '')

/** One cell of the spec sheet. Put cells inside an element with the `spec` class. */
export function FieldCard({ field, fields, asking, changed, onTap, delay = 0, className }: Props) {
  const lang = useLang()
  const t = UI[lang]
  const filled = hasValue(fields, field)
  const text = field !== 'price' && field !== 'days' ? fields[field] : null
  const en = text?.en ? noGloss(text.en) : text?.hi
  return (
    <button
      type="button"
      onClick={onTap}
      disabled={!onTap}
      style={{ animationDelay: `${delay}ms` }}
      className={cn(
        'relative flex min-h-[136px] animate-fade flex-col items-start bg-white p-5 text-left transition-colors',
        onTap && 'hover:bg-[#faf8f4]',
        className,
      )}
    >
      {(asking || changed) && <span className={cn('absolute inset-y-0 left-0 w-[3px]', asking ? 'bg-ember' : 'bg-leaf')} />}

      <span className="flex w-full items-center gap-2.5">
        <FieldIcon field={field} className="size-5" />
        <span className="eyebrow">{LABEL[field][lang]}</span>
        {asking && <span className="ml-auto size-2 animate-pulse rounded-full bg-ember" />}
        {changed && (
          <span className="ml-auto flex items-center gap-1 text-[13px] font-semibold text-leaf-deep">
            <Check className="size-3.5" strokeWidth={3} /> {t.changedTag}
          </span>
        )}
      </span>

      <span className="pt-4">
        {!filled ? (
          <span className={cn('digits text-[38px]', asking && 'text-ember')}>?</span>
        ) : field === 'price' ? (
          <span className="digits text-[40px]">₹{fields.price.value!.toLocaleString('en-IN')}</span>
        ) : field === 'days' ? (
          <span className="flex items-baseline gap-1.5">
            <span className="digits text-[40px]">{fields.days.value}</span>
            <span className="text-lg font-semibold">{t.days(fields.days.value!)}</span>
          </span>
        ) : (
          <>
            <span className="block text-[19px] leading-tight font-semibold text-balance first-letter:uppercase">
              {lang === 'en' ? en : text!.hi}
            </span>
            {lang === 'en' && text!.hi !== en && <span className="mt-1 block text-[15px] leading-tight font-medium">{text!.hi}</span>}
          </>
        )}
      </span>
    </button>
  )
}
