import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Stage } from '../../content/types'
import { uiGet, uiSet } from '../account/uiStorage'
import { useMotionReduced } from '../motion/reduced'
import { gap } from '../motion/tokens'
import { useSave } from '../save'
import { Prose } from '../Prose'
import { flipIn } from '../rpg/feel'
import { worlds } from '../worlds'
import { FlagButton } from './CardView'
import './run.css'

/** The knowledge cards this device has already shown face up in the collection. */
export const SEEN_CARDS_KEY = 'lq-ui:kcards-seen'

/** What this device has seen, or null if it never recorded anything (then it remembers silently: no flip). */
function readSeenCards(): Set<string> | null {
  const raw = uiGet(SEEN_CARDS_KEY)
  if (raw === null) return null
  try {
    const a: unknown = JSON.parse(raw)
    return new Set(Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : [])
  } catch { return new Set() }
}

/** At most this many new cards wait their turn; the rest turn with the last of them (keeps it ≤ ~0.75s). */
const MAX_STEPS = 8

export function Collection() {
  const [save] = useSave()
  const stages: Stage[] = worlds.flatMap(w => [...(w.world?.stages ?? [])].sort((a, b) => a.order - b.order))
  const all = stages.flatMap(s => s.cards)
  const got = all.filter(c => save.knowledge.includes(c.id)).length
  // cards collected since the last visit turn over once (decided at mount, then remembered on this device);
  // a device that never recorded anything (before this existed) remembers silently
  const [fresh] = useState(() => {
    const seen = readSeenCards()
    return seen ? all.filter(c => save.knowledge.includes(c.id) && !seen.has(c.id)).map(c => c.id) : []
  })
  useEffect(() => {
    const prev = readSeenCards()
    const seen = prev ?? new Set<string>()
    if (prev && save.knowledge.every(id => seen.has(id))) return
    save.knowledge.forEach(id => seen.add(id))
    uiSet(SEEN_CARDS_KEY, JSON.stringify([...seen]))
  }, [save.knowledge])
  const grid = useRef<HTMLElement>(null)
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    if (!grid.current || fresh.length === 0) return
    const as = fresh.map((id, i) => flipIn(grid.current!.querySelector(`[data-card="${CSS.escape(id)}"]`), { delay: Math.min(i, MAX_STEPS) * gap.tight * 2, reduced }))
    return () => as.forEach(a => a?.cancel())
  }, [])
  return (
    <section className="collection" ref={grid}>
      <h1 className="title">האוסף</h1>
      <p className="run-counter mono" data-testid="collected">נאספו {got}/{all.length}</p>
      {stages.map(s => (
        <div key={s.id} className="coll-stage" style={{ ['--stage' as string]: `var(--g${((s.order - 1) % 6) + 1})` }}>
          <h2 className="sub"><span className="mono accent">{s.order}</span> {s.title}</h2>
          <div className="coll-grid">
            {s.cards.map(c => save.knowledge.includes(c.id) ? (
              <article key={c.id} className="kcard" data-testid="kcard" data-card={c.id} data-flip={fresh.includes(c.id) ? 'new' : undefined}>
                <Prose as="p" className="k-q muted" text={c.text} />
                <Prose as="p" className="k-text" text={c.knowledge} />
                <Prose className="source muted" text={c.source} />
                <FlagButton id={c.id} />
              </article>
            ) : (
              <div key={c.id} className="kcard locked" data-testid="klocked" aria-label="קלף ידע נעול"><span aria-hidden>?</span></div>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
