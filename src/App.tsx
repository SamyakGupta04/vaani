import { useCallback, useEffect, useRef, useState } from 'react'
import { Ambient } from '@/components/Art'
import { Nav } from '@/components/Nav'
import { Flow } from '@/flow/flow'
import { SAY } from '@/lib/copy'
import { allListings, saveListing } from '@/lib/db'
import { go, useListings, useOnline, useRoute } from '@/lib/hooks'
import { compressPhoto } from '@/lib/image'
import { hush, say } from '@/lib/speech'
import { checkEngine, transcribe, useEngine } from '@/lib/stt'
import type { SavedListing } from '@/lib/types'
import { FlowScreen } from '@/screens/FlowScreen'
import { Home } from '@/screens/Home'
import { Listings } from '@/screens/Listings'

export default function App() {
  const route = useRoute()
  const online = useOnline()
  const engine = useEngine()
  const listings = useListings()
  const [flow, setFlow] = useState<Flow | null>(null)
  const [open, setOpen] = useState<SavedListing | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const flowRef = useRef<Flow | null>(null)

  const closeFlow = useCallback(() => {
    const f = flowRef.current
    if (!f) return
    void f.park() // keep spoken words for later
    f.dispose()
    flowRef.current = null
    setFlow(null)
  }, [])

  const begin = useCallback(
    (photo: Blob, opts?: { pendingId?: string; transcript?: string; demo?: boolean }) => {
      closeFlow()
      const f = new Flow(photo, opts)
      flowRef.current = f
      setFlow(f)
      go('new')
      window.scrollTo(0, 0)
      f.start()
    },
    [closeFlow],
  )

  // One photo starts a listing. On a phone this opens the camera.
  const addPhoto = () => {
    hush()
    file.current?.click()
  }
  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0]
    e.target.value = ''
    if (picked) begin(await compressPhoto(picked))
  }
  // "Try a sample": a sample photo, and a sample voice at every step. No mic or Hindi needed.
  const trySample = async () => {
    hush()
    const photo = await (await fetch('/sample.jpg')).blob()
    begin(photo, { demo: true })
  }

  // Browser back button or a stale link: leave the studio cleanly.
  useEffect(() => {
    if (route !== 'new' && flowRef.current) closeFlow()
    if (route === 'new' && !flowRef.current) go('home')
  }, [route, closeFlow])

  // When the network is back: turn saved audio into words, then tell the weaver.
  const wasOnline = useRef(online)
  const syncing = useRef(false)
  useEffect(() => {
    const cameBack = online && !wasOnline.current
    wasOnline.current = online
    if (!online || syncing.current) return
    syncing.current = true
    void (async () => {
      if (cameBack) await checkEngine() // the page may have opened offline
      const pending = (await allListings()).filter((l) => l.status === 'pending')
      for (const row of pending) {
        if (row.transcript || !row.audio) continue
        const text = await transcribe(row.audio)
        if (text) await saveListing({ ...row, transcript: text })
      }
      if (cameBack && pending.length && !flowRef.current) void say(SAY.backOnline, { quiet: true })
    })().finally(() => (syncing.current = false))
  }, [online, engine])

  const posted = (listings ?? []).filter((l) => l.status === 'posted').length

  return (
    <div className="relative min-h-dvh">
      <Ambient />
      <input ref={file} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhoto} data-testid="camera" />
      <Nav route={route} online={online} count={posted} onNew={addPhoto} />

      {route === 'new' && flow ? (
        <FlowScreen flow={flow} onClose={() => go('home')} onNew={addPhoto} onListings={() => go('listings')} />
      ) : route === 'listings' ? (
        <Listings listings={listings ?? []} open={open} onOpen={setOpen} onNew={addPhoto} />
      ) : (
        <Home
          listings={listings ?? []}
          onNew={addPhoto}
          onSample={() => void trySample()}
          onResume={(row) => begin(row.photo, { pendingId: row.id, transcript: row.transcript })}
          onOpen={(row) => {
            setOpen(row)
            go('listings')
          }}
        />
      )}
    </div>
  )
}
