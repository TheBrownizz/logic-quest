import { useLayoutEffect, useRef, useState } from 'react'
import type { Card } from '../../content/types'
import { useMotionReduced } from '../motion/reduced'
import { cssEase, dur, ease, ms } from '../motion/tokens'
import type { ReactNode } from 'react'
import { useShake } from '../motion/useShake'
import { enter, play } from '../motion/waapi'
import { flipIn } from '../rpg/feel'
import { useSave } from '../save'
import { Prose } from '../Prose'

const LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו']

export function FlagButton({ id }: { id: string }) {
  const [save, update] = useSave()
  const on = save.flagged.includes(id)
  const toggle = () => update(d => ({ ...d, flagged: d.flagged.includes(id) ? d.flagged.filter(x => x !== id) : [...d.flagged, id] }))
  return (
    <button type="button" className={`run-flag${on ? ' on' : ''}`} aria-pressed={on} onClick={toggle}>
      {on ? 'סומן ✓' : '⚑ נראה שגוי'}
    </button>
  )
}

/** A claim's reasons, rising in once the verdict is chosen. */
function Reasons({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    const a = enter(ref.current, { y: 8, reduced })
    return () => a?.cancel()
  }, [])
  return <div className="reasons" role="group" aria-label={label} ref={ref}>{children}</div>
}

/** The knowledge card a mistake earns, turning over as it appears. */
function KnowledgeCard({ card }: { card: Card }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    const a = flipIn(ref.current, { delay: 0.12, reduced })
    return () => a?.cancel()
  }, [])
  return (
    <div className="knowledge flip" data-testid="knowledge" ref={ref}>
      <span className="k-label">קלף ידע חדש</span>
      <Prose as="p" text={card.knowledge} />
      <Prose className="source muted" text={card.source} />
    </div>
  )
}

export function Reveal({ card, correct, examReason }: { card: Card; correct: boolean; examReason?: string }) {
  // the verdict lands: a wrong one shakes (no red flash), a right one rises in
  const [ref, shake] = useShake<HTMLDivElement>()
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    if (!correct) { shake(); return }
    const a = enter(ref.current, { y: 6, reduced, scale: 0.98 })
    return () => a?.cancel()
  }, [])
  return (
    <div className={`reveal ${correct ? 'good' : 'bad'}`} data-testid="reveal" role="status" ref={ref}>
      <p className="v-label">{correct ? 'נכון!' : 'לא נכון'}</p>
      {card.kind === 'claim' && <p className="truth">{card.isTrue ? 'הטענה נכונה' : 'הטענה לא נכונה'}</p>}
      {examReason && (
        <p className="exam"><b>ככה כותבים במבחן:</b> <Prose text={examReason} /></p>
      )}
      {!correct && <KnowledgeCard card={card} />}
    </div>
  )
}

/**
 * One card of a run. `order` is the display order of the claim's reasons (indices into card.reasons).
 * onReveal fires once when the answer is locked in; onNext when the player moves on.
 */
export function CardView({ card, order, onReveal, onNext }: {
  card: Card
  order: number[]
  onReveal: (correct: boolean) => void
  onNext: () => void
}) {
  const [verdict, setVerdict] = useState<boolean | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const revealed = picked !== null
  const correct = card.kind === 'claim'
    ? verdict === card.isTrue && picked === card.correctReason
    : picked === card.correct

  const done = useRef(false)
  const pick = (i: number) => {
    if (done.current) return
    done.current = true
    setPicked(i)
    onReveal(card.kind === 'claim' ? verdict === card.isTrue && i === card.correctReason : i === card.correct)
  }

  // a new card is dealt (CardView is keyed by the card): it rises in with a slight tilt
  const cardRef = useRef<HTMLElement>(null)
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    const el = cardRef.current
    if (!el) return
    const a = reduced
      ? enter(el, { reduced })
      : play(el, [{ opacity: 0, transform: 'translateY(14px) rotate(-1deg)' }, { opacity: 1, transform: 'none' }], { duration: ms(dur.slow), easing: cssEase(ease.out), fill: 'backwards' })
    return () => a?.cancel()
  }, [])

  return (
    <article className="run-card" data-kind={card.kind} ref={cardRef}>
      <div className="card-top"><span className="run-kind">{card.kind === 'claim' ? 'טענה' : 'שאלה'}</span><FlagButton id={card.id} /></div>
      <Prose as="p" className="card-text" text={card.text} />

      {card.kind === 'claim' ? (
        <>
          <div className="verdicts">
            {([true, false] as const).map(v => (
              <button key={String(v)} type="button" data-testid={`verdict-${v}`} disabled={revealed}
                className={`run-big ${v ? 'yes' : 'no'}${verdict === v ? ' chosen' : ''}`} onClick={() => setVerdict(v)}>
                {v ? 'נכונה' : 'לא נכונה'}
              </button>
            ))}
          </div>
          {verdict !== null && (
            <Reasons label="הנימוק">
              <p className="muted step">למה?</p>
              {order.map(i => (
                <button key={i} type="button" data-testid={`opt-${i}`} disabled={revealed} onClick={() => pick(i)}
                  className={`run-opt${picked === i ? ' chosen' : ''}${revealed && i === card.correctReason ? ' right' : ''}${revealed && picked === i && i !== card.correctReason ? ' wrong' : ''}`}>
                  <Prose text={card.reasons[i]} />
                </button>
              ))}
            </Reasons>
          )}
        </>
      ) : (
        <div className="reasons" role="group" aria-label="תשובות">
          {order.map((i, pos) => (
            <button key={i} type="button" data-testid={`opt-${i}`} disabled={revealed} onClick={() => pick(i)}
              className={`run-opt${picked === i ? ' chosen' : ''}${revealed && i === card.correct ? ' right' : ''}${revealed && picked === i && i !== card.correct ? ' wrong' : ''}`}>
              <span className="letter" aria-hidden>{LETTERS[pos]}</span>
              <Prose text={card.options[i]} />
            </button>
          ))}
        </div>
      )}

      {revealed && (
        <>
          <Reveal card={card} correct={correct} examReason={card.kind === 'claim' ? card.examReason : undefined} />
          <button type="button" className="btn primary run-next" onClick={onNext}>הבא</button>
        </>
      )}
    </article>
  )
}
