import { Volume2 } from 'lucide-react'
import { useVoice } from '@/lib/hooks'
import { useLang } from '@/lib/lang'
import { say } from '@/lib/speech'
import { cn } from '@/lib/utils'
import { FlowBars } from './Art'

// What the app is saying. On the English site the Hindi line shows below it, since that is what's heard.
export function VoiceBubble({ onReplay, className }: { onReplay?: () => void; className?: string }) {
  const v = useVoice()
  const lang = useLang()
  if (!v.line) return null
  const line = v.line
  return (
    <button
      type="button"
      onClick={onReplay ?? (() => void say(line))}
      className={cn('glass flex w-full animate-rise items-start gap-3.5 rounded-[26px] p-4 text-left hover:bg-white/80', className)}
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white">
        {v.speaking ? <FlowBars active count={4} /> : <Volume2 className="size-5" strokeWidth={2.4} />}
      </span>
      <span key={line.hi} className="min-h-11 flex-1 animate-fade self-center">
        <span className="block text-[19px] leading-snug font-semibold text-pretty">{line[lang]}</span>
        {lang === 'en' && <span className="mt-1 block text-[15px] leading-snug font-medium text-pretty">{line.hi}</span>}
      </span>
    </button>
  )
}
