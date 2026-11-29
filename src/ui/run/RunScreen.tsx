import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CountUp, useCountUp } from '../motion/CountUp'
import { Pop } from '../motion/Pop'
import { Stagger, StaggerItem } from '../motion/Stagger'
import { dur, gap, ms } from '../motion/tokens'
import { play, shake as shakeWaapi } from '../motion/waapi'
import { FloatUp, pulse, useAnimateOn } from '../rpg/feel'
import { buildDeck } from '../../game/deck'
import { answer, mulberry32, startRun, MAX_LIVES, type RunState } from '../../game/run'
import { hrefs, queryParam } from '../router'
import { Prose } from '../Prose'
import { useSave } from '../save'
import { LessonsLockNote, LockNote } from '../LockNote'
import { stageRoomsOpen } from '../../game/lessonRules'
import { NotFound } from '../StageScreen'
import { findWorld, worlds } from '../worlds'
import { CardView } from './CardView'
import './run.css'

/** Seconds the end screen's numbers count for. */
const END_COUNT = 0.6

/** A wrong answer's shake, ending at `rest` scale (the multiplier keeps its combo size). */
function shakeEl(el: Element, reduced: boolean, rest?: number): Animation | null {
  if (rest === undefined) return shakeWaapi(el, reduced)
  const fr = [0, -6, 6, -3.6, 3.6, 0].map(x => ({ transform: `translateX(${x}px) scale(${rest})` }))
  return play(el, fr, { duration: ms(dur.base * 1.4), easing: 'ease-out' })
}

/** `?seed=N` from the URL (see queryParam); null if absent or not a number. */
export function parseSeed(search: string, hash: string): number | null {
  const v = queryParam(search, hash, 'seed')
  if (v === null || v.trim() === '' || !Number.isFinite(Number(v))) return null
  return Number(v)
}

/** The multiplier's resting size: the combo visibly grows with it (×1 → 1, ×5 → 1.24). */
export const comboScale = (m: number): number => 1 + 0.06 * (Math.max(1, m) - 1)

function Hud({ run, shown: at }: { run: RunState; shown: number }) {
  const shown = useCountUp(run.score)
  const gained = useRef<{ score: number; delta: number; n: number }>({ score: run.score, delta: 0, n: 0 })
  if (run.score !== gained.current.score) gained.current = { score: run.score, delta: run.score - gained.current.score, n: gained.current.n + 1 }
  const rest = comboScale(run.multiplier)
  // the multiplier pops bigger the longer the combo; a reset to ×1 shakes it back down
  const prevMult = useRef(run.multiplier)
  const multRef = useAnimateOn<HTMLSpanElement>(run.multiplier, el => {
    if (run.multiplier < prevMult.current) return shakeEl(el, false, rest)
    return pulse(el, rest + 0.3 + 0.08 * run.multiplier, rest, dur.slow)
  })
  useLayoutEffect(() => { prevMult.current = run.multiplier }, [run.multiplier])
  const scoreRef = useAnimateOn<HTMLSpanElement>(run.score, el => pulse(el, 1.16))
  const livesRef = useAnimateOn<HTMLSpanElement>(run.lives, el => shakeEl(el, false))
  const last = run.deck.length > 1 && at === run.deck.length - 1
  const progressRef = useAnimateOn<HTMLSpanElement>(last, el => (last ? pulse(el, 1.14, 1, dur.slow) : null))
  return (
    <div className="run-hud" data-testid="hud">
      <span className="lives" data-testid="lives" aria-label={`${run.lives} חיים`} ref={livesRef}>
        {Array.from({ length: MAX_LIVES }, (_, i) => <span key={i} className={`heart ${i < run.lives ? 'on' : 'off'}`} aria-hidden>{i < run.lives ? '♥' : '♡'}</span>)}
      </span>
      <span className="mult mono" dir="ltr" data-testid="multiplier" data-combo={run.multiplier} ref={multRef} style={{ transform: `scale(${rest})` }}>{`×${run.multiplier}`}</span>
      <span className="score-wrap">
        <span className="score mono" data-testid="score" data-score={run.score} ref={scoreRef}>{shown}</span>
        {gained.current.n > 0 && gained.current.delta > 0 && (
          <FloatUp key={gained.current.n} className="score-gain mono" data-testid="score-gain">+{gained.current.delta}</FloatUp>
        )}
      </span>
      <span className={`progress muted${last ? ' last' : ''}`} data-testid="progress" ref={progressRef}>קלף {Math.min(at + 1, run.deck.length)}/{run.deck.length}</span>
    </div>
  )
}

function Run({ stageId, worldId, deckCards, seed, onAgain }: {
  stageId: string; worldId: string; deckCards: ReturnType<typeof buildDeck> & object; seed: number; onAgain: () => void
}) {
  const [save, update] = useSave()
  const [run, setRun] = useState(() => startRun(deckCards, mulberry32(seed)))
  const [shown, setShown] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const answered = useRef(-1)
  const prevBest = useRef(save.bestRun[stageId] ?? 0)
  // knowledge held before this run, so the end screen lists only cards this run added
  const knownBefore = useRef(new Set(save.knowledge))
  const recorded = useRef(false)
  // display order of each card's reasons, shuffled per card so the right one is not always first
  const orders = useMemo(() => run.deck.map((c, i) => {
    const n = c.kind === 'claim' ? c.reasons.length : 6
    const o = Array.from({ length: n }, (_, k) => k)
    const r = mulberry32(seed + i + 1)
    for (let k = n - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1));[o[k], o[j]] = [o[j], o[k]] }
    return o
  }), [run.deck, seed])

  useEffect(() => {
    if (!run.done || recorded.current) return
    recorded.current = true
    update(d => ({ ...d, bestRun: { ...d.bestRun, [stageId]: Math.max(d.bestRun[stageId] ?? 0, run.score) } }))
  }, [run.done, run.score, stageId, update])

  // answer() applies at reveal so the HUD reacts at once; "next" only moves on. One answer per card.
  const reveal = (ok: boolean) => {
    if (answered.current === shown) return
    answered.current = shown
    const id = run.deck[shown].id
    if (!ok) update(d => d.knowledge.includes(id) ? d : { ...d, knowledge: [...d.knowledge, id] })
    setRun(r => answer(r, ok))
    setRevealed(true)
  }
  const next = () => { setRevealed(false); setShown(i => i + 1) }

  const stageHref = hrefs.stage(worldId, stageId)
  if (run.done && !revealed) {
    const isNew = run.score > prevBest.current
    const cardById = new Map(deckCards.map(c => [c.id, c]))
    const fresh = run.mistakes.filter(id => !knownBefore.current.has(id))
    return (
      <section className="run end" data-testid="end">
        <h1 className="title">סוף ריצה</h1>
        <Pop className="end-score-pop" from={0.6}>
          <span className="end-score" data-testid="final-score-wrap"><CountUp value={run.score} from={0} duration={END_COUNT} data-testid="final-score" /></span>
        </Pop>
        {isNew && <p className="newbest" data-testid="new-best"><Pop delay={END_COUNT} from={0.4}>שיא חדש!</Pop></p>}
        <p className="muted">שיא קודם: <CountUp value={prevBest.current} from={0} duration={END_COUNT} /></p>
        {run.mistakes.length > 0 ? (
          <>
            <h2 className="sub">קלפי ידע חדשים</h2>
            {fresh.length === 0 && <p className="muted">כל הקלפים שטעית בהם כבר באוסף.</p>}
            <Stagger as="ul" className="mistakes" delay={END_COUNT * 0.5} gap={gap.tight}>
              {fresh.map(id => <StaggerItem as="li" key={id}><Prose as="a" href={hrefs.collection} text={cardById.get(id)?.text ?? id} /></StaggerItem>)}
            </Stagger>
          </>
        ) : <p className="ok">ריצה נקייה, בלי טעויות.</p>}
        <div className="row end-actions">
          <button type="button" className="btn primary" onClick={onAgain}>עוד ריצה</button>
          <a className="btn" href={stageHref}>חזרה לשלב</a>
        </div>
      </section>
    )
  }

  const card = run.deck[shown]
  return (
    <section className="run">
      <a className="back" href={stageHref}>→ לשלב</a>
      <Hud run={run} shown={shown} />
      <CardView key={card.id} card={card} order={orders[shown]}
        onReveal={reveal}
        onNext={next} />
    </section>
  )
}

export function RunScreen({ stageId }: { stageId: string }) {
  const [save] = useSave()
  const [again, setAgain] = useState<number | null>(null)
  const world = worlds.find(w => w.world?.stages.some(s => s.id === stageId))?.world
  const [initial] = useState(() => parseSeed(window.location.search, window.location.hash) ?? Date.now())
  if (!world || !findWorld(world.id)) return <NotFound />
  const deck = buildDeck(world, stageId, save)
  if (!deck) {
    return (
      <section>
        <a className="back" href={hrefs.world(world.id)}>→ {world.title}</a>
        <LockNote world={world} stageId={stageId} save={save} />
      </section>
    )
  }
  if (deck.length === 0) return <NotFound />
  if (!stageRoomsOpen(world, stageId, save)) {
    return (
      <section>
        <a className="back" href={hrefs.stage(world.id, stageId)}>→ {world.stages.find(s => s.id === stageId)?.title}</a>
        <LessonsLockNote />
      </section>
    )
  }
  const seed = again ?? initial
  return <Run key={seed} stageId={stageId} worldId={world.id} deckCards={deck} seed={seed} onAgain={() => setAgain(Date.now())} />
}
