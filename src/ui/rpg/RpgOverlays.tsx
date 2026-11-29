import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { CLASSES, CLASS_LIST } from '../../rpg/catalog'
import { useClassArt } from '../../rpg/classes'
import { rankTitle } from '../../rpg/derive'
import type { ClassId, CompanionMood } from '../../rpg/types'
import { useDialog } from '../account/useDialog'
import { useReducedMotion } from '../lessons/useReducedMotion'
import { hrefs } from '../router'
import { CountUp } from '../motion/CountUp'
import { Pop } from '../motion/Pop'
import { useMotionReduced } from '../motion/reduced'
import { Reveal } from '../motion/Reveal'
import { cssEase, dur, ease, gap, ms } from '../motion/tokens'
import { useSkippable } from '../motion/useSkippable'
import { play } from '../motion/waapi'
import { useStaggerIn } from './feelLazy'
import { Coin } from './HeaderBar'
import { useRpg, type LevelUp, type Welcome } from './RpgContext'

/** A class's companion alone, for dialogs and the picker. */
export function CompanionArt({ classId, mood = 'idle', animate }: { classId: ClassId; mood?: CompanionMood; animate: boolean }) {
  const C = useClassArt(classId)?.Companion
  return (
    <svg className={`rpg-art rpg-companion-art${animate ? ' rpg-animate' : ''}`} viewBox="6 6 108 108" aria-hidden="true">
      {C && <C palette={CLASSES[classId].palette} animate={animate} mood={mood} />}
    </svg>
  )
}

/** The level-up burst's timeline (seconds): a pure function of whether the rank and the coins lines show. */
export function levelUpTimeline(rankLine: boolean, coinsLine: boolean) {
  const panel = 0
  const rays = 0.08
  const sparks = 0.14
  const num = 0.22
  const rank = rankLine ? 0.5 : num
  const coins = coinsLine ? (rankLine ? 0.64 : 0.5) : rank
  const coinsCount = 0.4
  const end = Math.max(sparks + dur.slow * 2.2, coins + (coinsLine ? coinsCount : 0) + 0.05, num + dur.slow * 1.1)
  return { panel, rays, sparks, num, rank, coins, coinsCount, end }
}

const SPARKS = 12

/**
 * The level-up dialog (spec 5.2): it opens at once, then a burst plays: the panel pops, the rays open, sparks
 * fly out, the new level pops and the rank and bonus lines rise in (the bonus counts up). ≤ 1.6s; any click
 * or key skips straight to the final state (useSkippable, passive: the click that skips still does its job,
 * e.g. "יופי!" closes). Reduced motion: the final state at once. The level is saved before this opens.
 */
function LevelUpDialog({ lu, onClose }: { lu: LevelUp; onClose: () => void }) {
  const panel = useDialog(onClose)
  const { state } = useRpg()
  const animate = !useReducedMotion()
  const reduced = useMotionReduced()
  const rankChanged = lu.rankTo.id !== lu.rankFrom.id
  const tl = levelUpTimeline(rankChanged, lu.coins > 0)
  const { skipped, ended } = useSkippable(ms(tl.end), !reduced)
  const instant = reduced || skipped
  const sparks = useRef<HTMLSpanElement>(null)
  const rays = useRef<HTMLSpanElement>(null)
  // the panel and the burst; a skip cancels them (their final state is the element's own style)
  useLayoutEffect(() => {
    if (instant) return
    const as = [
      play(panel.current, [{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'scale(1.03)', offset: 0.6 }, { opacity: 1, transform: 'none' }],
        { duration: ms(dur.slow * 1.2), easing: cssEase(ease.out), fill: 'backwards' }),
      play(rays.current, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: ms(dur.slow * 1.6), delay: ms(tl.rays), easing: cssEase(ease.out), fill: 'backwards' }),
      ...Array.from(sparks.current?.children ?? []).map((el, i) => {
        const ang = (i / SPARKS) * Math.PI * 2
        const d = 62 + (i % 3) * 12
        return play(el, [
          { opacity: 0, transform: 'translate(0, 0) scale(.4)' },
          { opacity: 1, transform: `translate(${Math.cos(ang) * d * 0.55}px, ${Math.sin(ang) * d * 0.55}px) scale(1)`, offset: 0.3 },
          { opacity: 0, transform: `translate(${Math.cos(ang) * d}px, ${Math.sin(ang) * d}px) scale(.6)` },
        ], { duration: ms(dur.slow * 2.2), delay: ms(tl.sparks + (i % 4) * 0.02), easing: cssEase(ease.out), fill: 'both' })
      }),
    ]
    return () => as.forEach(a => a?.cancel())
  }, [instant])
  const phase = instant ? 'final' : ended ? 'done' : 'playing'
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel rpg-levelup" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="lu-title" data-testid="levelup" data-phase={phase} onClick={e => e.stopPropagation()}>
        <div className="rpg-levelup-art">
          <span className="rpg-levelup-rays" aria-hidden="true" ref={rays} />
          {!instant && <span className="rpg-levelup-sparks" aria-hidden="true" ref={sparks} data-testid="levelup-sparks">{Array.from({ length: SPARKS }, (_, i) => <span key={i} className={`rpg-spark${i % 3 === 0 ? ' amber' : ''}`} />)}</span>}
          <CompanionArt classId={state.cls.id} mood="celebrate" animate={animate} />
        </div>
        <p className="rpg-levelup-kicker muted">עלייה ברמה</p>
        <h2 id="lu-title">רמה <Pop key={instant ? 'n-final' : 'n-play'} delay={tl.num} instant={instant} from={0.4} className="mono rpg-levelup-num" data-testid="levelup-num">{lu.to}</Pop></h2>
        {rankChanged && <Reveal key={instant ? 'r-final' : 'r-play'} as="p" className="rpg-levelup-rank" delay={tl.rank} instant={instant}>דרגה חדשה: <strong>{rankTitle(lu.rankTo, state.cls)}</strong></Reveal>}
        {lu.coins > 0 && (
          <Reveal key={instant ? 'c-final' : 'c-play'} as="p" className="rpg-levelup-coins" delay={tl.coins} instant={instant}>
            <Coin size={18} /><span><CountUp value={lu.coins} from={0} delay={tl.coins} duration={tl.coinsCount} instant={instant} prefix="+" /> מטבעות בונוס</span>
          </Reveal>
        )}
        <button className="btn primary" onClick={onClose} autoFocus>יופי!</button>
      </div>
    </div>
  )
}

function WelcomeDialog({ w, onClose }: { w: Welcome; onClose: () => void }) {
  const panel = useDialog(onClose)
  useStaggerIn(panel, { gap: gap.base })
  const { state } = useRpg()
  const animate = !useReducedMotion()
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel rpg-welcome" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="welcome-title" data-testid="welcome" onClick={e => e.stopPropagation()}>
        <div className="rpg-welcome-art" data-stagger-item=""><CompanionArt classId={state.cls.id} animate={animate} /></div>
        <h2 id="welcome-title" data-stagger-item="">ברוך הבא לשכבת המשחק</h2>
        <p data-stagger-item="">צברת <strong className="mono">{w.xp}</strong> ניסיון ו-<strong className="mono">{w.coins}</strong> מטבעות על ההתקדמות שלך עד עכשיו. הגעת לרמה <strong className="mono">{w.level}</strong>.</p>
        <p className="muted" data-stagger-item="">מכאן כל חדר, שיעור וריצה מוסיפים ניסיון. במטבעות קונים פריטים למגדל של המחלקה שלך.</p>
        <div className="row" data-stagger-item="">
          <a className="btn primary" href={hrefs.tower} onClick={onClose}>למגדל שלי</a>
          <button className="btn" onClick={onClose}>סגירה</button>
        </div>
      </div>
    </div>
  )
}

function ClassPicker({ mode }: { mode: 'first' | 'switch' }) {
  const { state, choose, closePicker } = useRpg()
  const skip = () => closePicker(true)
  const panel = useDialog(skip)
  const pick = (id: ClassId) => { choose(id); closePicker(false) }
  useStaggerIn(panel, { gap: gap.tight })
  return (
    <div className="overlay rpg-picker-overlay">
      <div className="panel rpg-picker" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="picker-title" data-testid="class-picker">
        <h2 id="picker-title" data-stagger-item="">{mode === 'first' ? 'בחר את המחלקה שלך' : 'החלפת מחלקה'}</h2>
        <p className="muted">{mode === 'first'
          ? 'לכל מחלקה מגדל, יצור מלווה ופריטים משלה. החומר והניסיון זהים בכולן, ואפשר להחליף בכל זמן מהפרופיל.'
          : 'הפריטים של המחלקה הנוכחית יורדים מהמגדל אבל נשארים שלך, ואפשר למכור אותם מהפרופיל. הרהיטים המשותפים עוברים איתך.'}</p>
        <ul className="rpg-picker-grid">
          {CLASS_LIST.map(c => {
            const current = mode === 'switch' && state.classChosen && state.cls.id === c.id
            return (
              <li key={c.id} data-stagger-item="">
                <button className="rpg-class-card" onClick={() => pick(c.id)} aria-pressed={current} data-class={c.id}
                  style={{ '--card-accent': c.palette.accent, '--card-glow': c.palette.glow } as CSSProperties}>
                  <CompanionArt classId={c.id} animate={false} />
                  <span className="rpg-class-name">{c.name}</span>
                  <span className="rpg-class-en mono">{c.nameEn}</span>
                  <span className="rpg-class-meta">{c.specialty} · {c.tower}</span>
                  <span className="rpg-class-blurb muted">{c.blurb}</span>
                  {current && <span className="rpg-class-current">המחלקה שלך</span>}
                </button>
              </li>
            )
          })}
        </ul>
        <div className="row rpg-picker-foot">
          <button className="btn ghost" onClick={skip}>{mode === 'first' ? 'דלג (אפשר לבחור אחר כך בפרופיל)' : 'ביטול'}</button>
        </div>
      </div>
    </div>
  )
}

/** Whichever RPG dialog is due: the welcome first, then a level-up, then the class picker. Loaded with the art. */
export default function RpgOverlays() {
  const { welcome, closeWelcome, levelUp, closeLevelUp, picker } = useRpg()
  if (welcome) return <WelcomeDialog w={welcome} onClose={closeWelcome} />
  if (levelUp) return <LevelUpDialog lu={levelUp} onClose={closeLevelUp} />
  if (picker) return <ClassPicker key={picker} mode={picker} />
  return null
}

