import { CalendarDays } from 'lucide-react'
import { UI } from '@/lib/copy'
import { useLang } from '@/lib/lang'
import { rupees, type Fields, type Listing } from '@/lib/types'
import { cn } from '@/lib/utils'

interface Props {
  photoUrl: string
  listing: Listing
  fields: Fields
  lang: 'hi' | 'en'
  onLang?: (lang: 'hi' | 'en') => void
  className?: string
}

export function ListingCard({ photoUrl, listing, fields, lang, onLang, className }: Props) {
  const t = UI[useLang()]
  const title = lang === 'hi' ? listing.title_hi : listing.title_en
  const text = lang === 'hi' ? listing.description_hi : listing.description_en
  return (
    <article className={cn('surface animate-rise overflow-hidden rounded-[30px] md:grid md:grid-cols-[5fr_6fr]', className)}>
      <img src={photoUrl} alt="" className="aspect-[4/3] size-full object-cover md:aspect-auto md:min-h-[340px]" />
      <div className="flex flex-col gap-4 p-6 md:p-7">
        {onLang && (
          <div className="flex self-start rounded-full bg-white p-1 text-sm font-semibold ring-[1.5px] ring-ink">
            {(['en', 'hi'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => onLang(l)}
                aria-pressed={lang === l}
                className={cn('h-8 rounded-full px-3.5', lang === l && 'bg-ink text-white')}
              >
                {l === 'hi' ? t.hindi : t.english}
              </button>
            ))}
          </div>
        )}
        <h2 className="display text-[30px] text-balance">{title}</h2>
        <div className="flex flex-wrap items-center gap-3">
          {fields.price.value != null && <span className="digits text-[44px]">{rupees(fields.price.value)}</span>}
          {fields.days.value != null && (
            <span className="flex items-center gap-1.5 rounded-full bg-wash-sky px-3.5 py-2 text-[15px] font-semibold text-sky">
              <CalendarDays className="size-[18px]" strokeWidth={2.3} />
              {fields.days.value} {UI[lang].days(fields.days.value)}
            </span>
          )}
        </div>
        <p className="text-[17px] leading-[1.6] font-medium text-pretty">{text}</p>
      </div>
    </article>
  )
}
