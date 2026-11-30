import { cn } from '@/lib/utils'

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn('size-9', className)} aria-hidden>
      <rect width="40" height="40" rx="12" fill="#15130f" />
      <path d="M8 14h24M8 26h24" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M8 20c3.2 0 3.2-4.6 6.4-4.6S17.6 24.6 20.8 24.6 24 15.4 27.2 15.4 29 20 32 20" fill="none" stroke="#e8502e" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

export function FlowBars({ active, count = 5, className }: { active: boolean; count?: number; className?: string }) {
  return (
    <span className={cn('flex h-5 items-center gap-[3px]', className)} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={cn('w-[3px] rounded-full bg-current', active ? 'h-full animate-bar' : 'h-1.5')}
          style={active ? { animationDelay: `${(i * 137) % 600}ms`, animationDuration: `${700 + ((i * 211) % 500)}ms` } : undefined}
        />
      ))}
    </span>
  )
}

// A voice wave on the left that settles into straight threads on the right.
export function Threads({ className }: { className?: string }) {
  const W = 1440
  const H = 260
  const colors = ['#e8502e', '#15130f', '#8f7af0', '#15130f', '#e8502e', '#8f7af0', '#15130f', '#e8502e', '#8f7af0']
  const paths = colors.map((color, i) => {
    const y0 = 34 + (i * (H - 68)) / (colors.length - 1)
    let d = ''
    for (let x = 0; x <= W; x += 10) {
      const t = x / W
      const settle = t < 0.3 ? 1 : t > 0.78 ? 0 : 1 - (t - 0.3) / 0.48 // wave on the left, thread on the right
      const burst = 0.3 + 0.7 * Math.abs(Math.sin(x / 150 + i * 1.3)) // speech comes in bursts
      const y = y0 + 22 * settle * settle * burst * Math.sin(x / 22 + i * 0.9)
      d += `${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`
    }
    return { d, color }
  })
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={className} aria-hidden>
      {paths.map((p, i) => (
        <path key={i} d={p.d} fill="none" stroke={p.color} strokeWidth="1.4" strokeOpacity={p.color === '#15130f' ? 0.22 : 0.5} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  )
}

export function Thinking({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-6 py-16">
      <span className="grid size-20 place-items-center rounded-full bg-ink text-white">
        <FlowBars active count={5} className="h-8 gap-1 [&>span]:w-1" />
      </span>
      <p className="display text-4xl">{label}</p>
    </div>
  )
}

// A faint wash of colour at the top, so the glass header has something to blur.
export function Ambient() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px] overflow-hidden" aria-hidden>
      <div className="absolute -top-56 right-[-8%] size-[620px] rounded-full bg-[#ffe7bd] opacity-60 blur-[120px]" />
      <div className="absolute -top-40 left-[-12%] size-[520px] rounded-full bg-[#ffe0d6] opacity-50 blur-[120px]" />
    </div>
  )
}
