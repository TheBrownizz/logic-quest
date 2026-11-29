import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { RoomResult } from '../../game/progress'
import { stars } from '../../game/rules'
import { CountUp } from '../motion/CountUp'
import { FlyTo } from '../motion/FlyTo'
import { holdFlyTarget, landOnFlyTarget, type FlyTargetName } from '../motion/flyBus'
import { celebrationTimeline } from '../motion/motionMath'
import { Pop } from '../motion/Pop'
import { useMotionReduced } from '../motion/reduced'
import { Reveal } from '../motion/Reveal'
import { ms } from '../motion/tokens'
import { useSkippable } from '../motion/useSkippable'
import { Coin, HEADER_COUNT } from '../rpg/HeaderBar'
import { useRpgMaybe, type RoomGain } from '../rpg/RpgContext'
import './celebration.css'

/**
 * The room being played, for the celebration to find what its solve gained. Provided by the lab room
 * (LabRoom); a lesson's `try` step has no stars and no gains, so it provides nothing.
 */
export const SolveRoomContext = createContext<string | null>(null)

/** A gain this old is not this solve's (a celebration mounts at most a few seconds after its save). */
const GAIN_MAX_AGE = 8000
/** A gain this recent was saved in the same click: the header still shows the old value, so hold it there. */
const GAIN_FRESH = 400

type Release = (opts?: { land?: boolean }) => void

/**
 * The room-solved celebration (Task 1 exemplar; Task 4 must not alter it). In place of the result's stars:
 * the earned stars pop in one by one, then the XP and coins this solve gained count up and fly into the
 * header, which counts on landing. At most 1.6s (celebrationTimeline), and any click or key skips straight
 * to the final state without swallowing that click. The solve, its stars and its XP are saved before this
 * mounts; nothing here is awaited. Reduced motion: the final state at once, nothing flies.
 * Keeps the old `result-stars` test id and label.
 */
export function SolveStars({ result, max = 3 }: { result: RoomResult; max?: number }) {
  const n = stars(result)
  const roomId = useContext(SolveRoomContext)
  const rpg = useRpgMaybe()
  const [{ gain, fresh }] = useState(() => {
    const g: RoomGain | undefined = roomId && rpg ? rpg.roomGain(roomId) : undefined
    const age = g ? Date.now() - g.at : Infinity
    return { gain: age < GAIN_MAX_AGE ? g : undefined, fresh: age < GAIN_FRESH }
  })
  const xp = gain?.xp ?? 0
  const coins = gain?.coins ?? 0
  const gained = xp > 0 || coins > 0
  const reduced = useMotionReduced()
  const tl = celebrationTimeline(n, gained, HEADER_COUNT)
  const { skipped, ended } = useSkippable(ms(tl.end), !reduced)
  const instant = reduced || skipped
  const [flying, setFlying] = useState(false)

  // The header keeps showing the old XP and coins until the chips land (only if it has not counted yet, and
  // only for what was gained). A level-up shows its dialog at once, so the XP (and level) is not held then.
  const holds = useRef<Partial<Record<FlyTargetName, Release>>>({})
  const releaseAll = () => { holds.current.xp?.(); holds.current.coins?.() }
  useLayoutEffect(() => {
    if (!gained || reduced || !fresh) return
    const h: Partial<Record<FlyTargetName, Release>> = {}
    if (xp > 0 && !gain?.levelUp) h.xp = holdFlyTarget('xp', xp)
    if (coins > 0) h.coins = holdFlyTarget('coins', coins)
    holds.current = h
    // never leave the header behind: whatever happens to the flight, release just after the timeline's end
    const safety = setTimeout(releaseAll, ms(tl.end) + 300)
    return () => { clearTimeout(safety); h.xp?.({ land: false }); h.coins?.({ land: false }) }
  }, [])
  const land = (t: FlyTargetName) => { const r = holds.current[t]; if (r) r(); else landOnFlyTarget(t) }

  useEffect(() => {
    if (!gained || instant) return
    const t = setTimeout(() => setFlying(true), ms(tl.flyAt))
    return () => clearTimeout(t)
  }, [instant])
  // skipped: everything lands now
  useEffect(() => { if (skipped && gained) releaseAll() }, [skipped])

  const phase = instant ? 'final' : ended ? 'done' : 'playing'
  return (
    <span className="solve-cele" data-testid="solve-celebration" data-phase={phase} data-gain-xp={xp} data-gain-coins={coins}>
      <span className="stars mono solve-stars" aria-label={`${n} מתוך ${max} כוכבים`} data-testid="result-stars" key={instant ? 'stars-final' : 'stars-play'}>
        {tl.stars.map((at, i) => <Pop key={i} delay={at} instant={instant} data-testid="solve-star">★</Pop>)}
        {n < max && <span className="off">{'☆'.repeat(max - n)}</span>}
      </span>
      {gained && (
        <span className="solve-gains" key={instant ? 'gains-final' : 'gains-play'}>
          <span className="sr-only">{[xp > 0 && `+${xp} ניסיון`, coins > 0 && `+${coins} מטבעות`].filter(Boolean).join(' · ')}</span>
          {xp > 0 && (
            <FlyTo to="xp" fly={flying && !instant} duration={tl.flyFor} onLand={() => land('xp')} className="solve-chip xp" data-testid="solve-gain-xp"
              ghost={<><span className="mono">+{xp}</span> ניסיון</>}>
              <Reveal as="span" delay={tl.countAt} y={4} instant={instant} className="solve-chip-in" aria-hidden>
                <CountUp value={xp} from={0} delay={tl.countAt} duration={tl.countFor} instant={instant} prefix="+" /> ניסיון
              </Reveal>
            </FlyTo>
          )}
          {coins > 0 && (
            <FlyTo to="coins" fly={flying && !instant} duration={tl.flyFor} onLand={() => land('coins')} className="solve-chip coins" data-testid="solve-gain-coins"
              ghost={<><Coin size={14} /><span className="mono">+{coins}</span></>}>
              <Reveal as="span" delay={tl.countAt} y={4} instant={instant} className="solve-chip-in" aria-hidden>
                <Coin size={14} /><CountUp value={coins} from={0} delay={tl.countAt} duration={tl.countFor} instant={instant} prefix="+" />
              </Reveal>
            </FlyTo>
          )}
        </span>
      )}
    </span>
  )
}
