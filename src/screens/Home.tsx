import { ArrowRight, ArrowUpRight, Camera, Play } from 'lucide-react'
import { FlowBars, Threads } from '@/components/Art'
import { Button } from '@/components/ui/button'
import { EXAMPLE, EXAMPLE_PARTS, LABEL, UI } from '@/lib/copy'
import { photoUrl } from '@/lib/db'
import { go } from '@/lib/hooks'
import { useLang } from '@/lib/lang'
import { extractFields, writeListing } from '@/lib/listing'
import { rupees, type FieldKey, type SavedListing } from '@/lib/types'
import { cn } from '@/lib/utils'

interface Props {
  listings: SavedListing[]
  onNew: () => void
  onSample: () => void
  onResume: (row: SavedListing) => void
  onOpen: (row: SavedListing) => void
}

// The hero runs the real parser on the example sentence.
const exampleFields = extractFields({ transcript: EXAMPLE })
const exampleListing = writeListing(exampleFields)
// Short words (लाल, साड़ी) are too narrow for a label above them.
const LABELLED = new Set<FieldKey>(['origin', 'fabric', 'technique', 'days', 'price'])

export function Home({ listings, onNew, onSample, onResume, onOpen }: Props) {
  const lang = useLang()
  const t = UI[lang]
  const posted = listings.filter((l) => l.status === 'posted')
  const pending = listings.filter((l) => l.status === 'pending')

  return (
    <main>
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-6 pt-14 pb-12 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:pt-24 lg:pb-16">
        <div className="animate-rise">
          <h1 className={cn('display', lang === 'hi' ? 'text-[clamp(40px,6vw,76px)] leading-[1.2]' : 'text-[clamp(54px,8vw,100px)]')}>
            {t.heroA}
            <br />
            {t.heroB}
          </h1>
          <p className="mt-7 max-w-[32ch] text-xl leading-snug font-medium text-pretty sm:text-[22px]">{t.heroSub}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button size="lg" onClick={onNew}>
              <Camera className="size-6" strokeWidth={2.1} /> {t.addPhoto}
            </Button>
            <Button size="lg" variant="outline" onClick={onSample}>
              <Play className="size-4 fill-ink" /> {t.trySample}
            </Button>
          </div>
        </div>
        <SpokenExample />
      </section>

      <Threads className="h-32 w-full sm:h-40" />

      {pending.length > 0 && (
        <section className="mx-auto max-w-6xl space-y-3 px-6 pt-8">
          {pending.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => onResume(row)}
              className="flex w-full animate-rise items-center gap-4 rounded-[26px] bg-wash-butter p-3 pr-5 text-left ring-[1.5px] ring-ink hover:bg-[#ffe9a8]"
            >
              <img src={photoUrl(row)} alt="" className="size-16 rounded-[18px] object-cover" />
              <span className="flex-1">
                <span className="display block text-2xl">{t.pendingTitle}</span>
                <span className="text-[15px] font-semibold">{t.pendingAction}</span>
              </span>
              <span className="grid size-11 place-items-center rounded-full bg-ink text-white">
                <ArrowRight className="size-5" strokeWidth={2.5} />
              </span>
            </button>
          ))}
        </section>
      )}

      <section id="how" className="mx-auto grid max-w-6xl scroll-mt-28 gap-8 px-6 pt-16 pb-20 md:grid-cols-[1fr_2fr]">
        <h2 className="display text-[clamp(34px,4.4vw,52px)]">{t.how}</h2>
        <ol className="border-t border-ink">
          {t.steps.map(([title, line], i) => (
            <li key={title} className="grid grid-cols-[40px_1fr] items-baseline gap-x-4 border-b border-ink/15 py-6 sm:grid-cols-[40px_1fr_auto]">
              <span className="digits text-xl">{i + 1}</span>
              <span className="display text-[30px]">{title}</span>
              <span className="col-start-2 text-[17px] font-medium sm:col-start-3 sm:text-right">{line}</span>
            </li>
          ))}
        </ol>
      </section>

      {posted.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 pb-20">
          <div className="flex items-end justify-between">
            <h2 className="display text-[clamp(34px,4.4vw,52px)]">{t.recent}</h2>
            <Button variant="ghost" onClick={() => go('listings')}>
              {t.viewAll} <ArrowUpRight className="size-5" strokeWidth={2.4} />
            </Button>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4">
            {posted.slice(0, 4).map((row, i) => (
              <ListingTile key={row.id} row={row} delay={i * 60} onOpen={() => onOpen(row)} />
            ))}
          </div>
        </section>
      )}

    </main>
  )
}

/** The example sentence as it was spoken, with each fact the parser found marked, and the listing it became. */
function SpokenExample() {
  const lang = useLang()
  const f = exampleFields
  return (
    <figure className="surface relative mx-auto w-full max-w-[520px] animate-rise rounded-[32px] p-6 [animation-delay:120ms] sm:p-8">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-3 rounded-full bg-ink py-2.5 pr-4 pl-4 text-white">
          <FlowBars active count={9} />
          <span className="text-sm font-semibold tabular-nums">0:11</span>
        </span>
        <img src="/sample.jpg" alt="" className="size-14 rounded-2xl object-cover" />
      </div>

      <p className="mt-6 text-[23px] leading-[2.5] font-semibold sm:text-[25px]">
        {EXAMPLE_PARTS.map((part, i) =>
          typeof part === 'string' ? (
            <span key={i}>{part}</span>
          ) : (
            <span key={i} className="relative whitespace-nowrap">
              {LABELLED.has(part[1]) && (
                <span className="eyebrow absolute -top-[19px] left-0 text-[10px] whitespace-nowrap">{LABEL[part[1]][lang]}</span>
              )}
              <span className="border-b-[3px] border-ember">{part[0]}</span>
            </span>
          ),
        )}
      </p>

      <figcaption className="mt-5 border-t border-ink/15 pt-5">
        <p className="display text-[26px] leading-tight">{lang === 'hi' ? exampleListing.title_hi : exampleListing.title_en}</p>
        <p className="mt-3 flex items-center gap-3">
          <span className="digits text-[40px]">{rupees(f.price.value ?? 0)}</span>
          <span className="rounded-full bg-wash-sky px-3 py-1.5 text-sm font-semibold text-sky">
            {f.days.value} {UI[lang].days(f.days.value ?? 0)}
          </span>
        </p>
      </figcaption>
    </figure>
  )
}

export function ListingTile({ row, delay = 0, onOpen }: { row: SavedListing; delay?: number; onOpen: () => void }) {
  const lang = useLang()
  return (
    <button
      type="button"
      onClick={onOpen}
      style={{ animationDelay: `${delay}ms` }}
      className="surface group animate-rise overflow-hidden rounded-[24px] text-left hover:border-ink/30"
    >
      <span className="block overflow-hidden">
        <img src={photoUrl(row)} alt="" className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
      </span>
      <span className="block p-4">
        <span className="digits block text-[28px]">{row.fields?.price.value != null ? rupees(row.fields.price.value) : ''}</span>
        <span className="mt-1.5 line-clamp-2 block text-[15px] leading-snug font-semibold">
          {lang === 'hi' ? row.listing?.title_hi : row.listing?.title_en}
        </span>
      </span>
    </button>
  )
}
