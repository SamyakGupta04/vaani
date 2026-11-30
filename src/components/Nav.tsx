import { Camera, WifiOff } from 'lucide-react'
import { BRAND, UI } from '@/lib/copy'
import { go, type Route } from '@/lib/hooks'
import { setLang, useLang } from '@/lib/lang'
import { cn } from '@/lib/utils'
import { BrandMark } from './Art'
import { Button } from './ui/button'

interface Props {
  route: Route
  online: boolean
  count: number
  onNew: () => void
}

export function Nav({ route, online, count, onNew }: Props) {
  const lang = useLang()
  const t = UI[lang]
  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
      <div className="glass glass-strong mx-auto flex h-16 max-w-6xl items-center gap-2 rounded-full pr-2.5 pl-3 sm:gap-4 sm:pl-4">
        <button type="button" onClick={() => go('home')} className="flex items-center gap-2.5 rounded-full pr-2">
          <BrandMark />
          <span className="display text-[26px]">{BRAND}</span>
        </button>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          <a href="#how" onClick={() => go('home')} className="rounded-full px-4 py-2 text-[15px] font-semibold hover:bg-ink/5">
            {t.how}
          </a>
          <button
            type="button"
            onClick={() => go('listings')}
            className={cn('flex items-center gap-2 rounded-full px-4 py-2 text-[15px] font-semibold hover:bg-ink/5', route === 'listings' && 'bg-ink/5')}
          >
            {t.listings}
            {count > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 text-xs text-white">{count}</span>}
          </button>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {!online && (
            <span className="flex h-10 items-center gap-1.5 rounded-full bg-wash-butter px-3.5 text-sm font-semibold">
              <WifiOff className="size-4" strokeWidth={2.5} /> <span className="hidden sm:inline">{t.offline}</span>
            </span>
          )}
          <div className="flex rounded-full bg-white p-1 text-sm font-semibold ring-1 ring-ink/15">
            {(['en', 'hi'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                aria-pressed={lang === l}
                className={cn('h-8 rounded-full px-3', lang === l && 'bg-ink text-white')}
              >
                {l === 'en' ? 'EN' : 'हिं'}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => go('listings')} className="rounded-full px-3 py-2 text-[15px] font-semibold md:hidden">
            {t.listings}
          </button>
          <Button onClick={onNew} className="hidden sm:inline-flex">
            <Camera className="size-5" strokeWidth={2.2} /> {t.newListing}
          </Button>
        </div>
      </div>
    </header>
  )
}
