import { useEffect, useState } from 'react'
import { Camera, MessageCircle, Trash2 } from 'lucide-react'
import { ListingCard } from '@/components/ListingCard'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { SAY, UI } from '@/lib/copy'
import { deleteListing, photoUrl } from '@/lib/db'
import { L, useLang } from '@/lib/lang'
import { shareText, shareToWhatsApp } from '@/lib/share'
import { hush, say } from '@/lib/speech'
import type { SavedListing } from '@/lib/types'
import { ListingTile } from './Home'

interface Props {
  listings: SavedListing[]
  open: SavedListing | null
  onOpen: (row: SavedListing | null) => void
  onNew: () => void
}

export function Listings({ listings, open, onOpen, onNew }: Props) {
  const ui = useLang()
  const t = UI[ui]
  const posted = listings.filter((l) => l.status === 'posted')
  const [lang, setLang] = useState<'hi' | 'en'>(ui)
  const [count] = useState(posted.length) // spoken once, on arrival

  useEffect(() => {
    void say(count ? SAY.listings(count) : SAY.noListings, { quiet: true })
    return hush
  }, [count])

  return (
    <main className="mx-auto max-w-6xl px-6 pt-12 pb-24">
      <header className="flex items-end justify-between gap-4">
        <h1 className="display text-[clamp(44px,6vw,72px)]">
          {t.listings}
          {posted.length > 0 && <span className="text-ember"> · {posted.length}</span>}
        </h1>
        <Button onClick={onNew}>
          <Camera className="size-5" strokeWidth={2.2} /> {t.newListing}
        </Button>
      </header>

      {posted.length === 0 ? (
        <button
          type="button"
          onClick={onNew}
          className="surface mt-10 flex w-full animate-rise flex-col items-center gap-5 rounded-[32px] border-[1.5px] border-dashed border-ink px-6 py-20 hover:border-ink/30"
        >
          <span className="grid size-16 place-items-center rounded-full bg-ink text-white">
            <Camera className="size-7" strokeWidth={2.1} />
          </span>
          <span className="display max-w-[16ch] text-center text-4xl text-balance">{t.noListings}</span>
        </button>
      ) : (
        <div className="mt-9 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {posted.map((row, i) => (
            <ListingTile
              key={row.id}
              row={row}
              delay={Math.min(i, 8) * 50}
              onOpen={() => {
                onOpen(row)
                const price = row.fields?.price.value
                void say(L('', `${row.listing?.title_hi}। दाम ${price} रुपये।`), { quiet: true })
              }}
            />
          ))}
        </div>
      )}

      <Sheet open={!!open} onOpenChange={(o) => !o && onOpen(null)}>
        <SheetContent title={open?.listing?.title_en ?? t.listings} closeLabel={t.close}>
          {open?.listing && open.fields && (
            <div className="space-y-5">
              <ListingCard photoUrl={photoUrl(open)} listing={open.listing} fields={open.fields} lang={lang} onLang={setLang} className="animate-none shadow-none" />
              <div className="flex gap-3">
                <Button variant="whatsapp" size="lg" className="flex-1" onClick={() => void shareToWhatsApp(open.photo, shareText(open.listing!, open.fields!))}>
                  <MessageCircle className="size-6" strokeWidth={2.2} /> {t.share}
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    void deleteListing(open.id)
                    onOpen(null)
                  }}
                >
                  <Trash2 className="size-5" strokeWidth={2.2} /> {t.delete}
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </main>
  )
}
