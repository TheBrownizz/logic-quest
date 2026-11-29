import type { CSSProperties } from 'react'
import { CLASSES, CLASS_LIST } from '../../rpg/catalog'
import { useClassArt } from '../../rpg/classes'
import { rankTitle } from '../../rpg/derive'
import type { ClassId, CompanionMood } from '../../rpg/types'
import { useDialog } from '../account/useDialog'
import { useReducedMotion } from '../lessons/useReducedMotion'
import { hrefs } from '../router'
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

function LevelUpDialog({ lu, onClose }: { lu: LevelUp; onClose: () => void }) {
  const panel = useDialog(onClose)
  const { state } = useRpg()
  const animate = !useReducedMotion()
  const rankChanged = lu.rankTo.id !== lu.rankFrom.id
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel rpg-levelup" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="lu-title" data-testid="levelup" onClick={e => e.stopPropagation()}>
        <div className="rpg-levelup-art"><span className="rpg-levelup-rays" aria-hidden="true" /><CompanionArt classId={state.cls.id} mood="celebrate" animate={animate} /></div>
        <p className="rpg-levelup-kicker muted">עלייה ברמה</p>
        <h2 id="lu-title">רמה <span className="mono rpg-levelup-num">{lu.to}</span></h2>
        {rankChanged && <p className="rpg-levelup-rank">דרגה חדשה: <strong>{rankTitle(lu.rankTo, state.cls)}</strong></p>}
        {lu.coins > 0 && <p className="rpg-levelup-coins"><Coin size={18} /><span><span className="mono">+{lu.coins}</span> מטבעות בונוס</span></p>}
        <button className="btn primary" onClick={onClose} autoFocus>יופי!</button>
      </div>
    </div>
  )
}

function WelcomeDialog({ w, onClose }: { w: Welcome; onClose: () => void }) {
  const panel = useDialog(onClose)
  const { state } = useRpg()
  const animate = !useReducedMotion()
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel rpg-welcome" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="welcome-title" data-testid="welcome" onClick={e => e.stopPropagation()}>
        <div className="rpg-welcome-art"><CompanionArt classId={state.cls.id} animate={animate} /></div>
        <h2 id="welcome-title">ברוך הבא לשכבת המשחק</h2>
        <p>צברת <strong className="mono">{w.xp}</strong> ניסיון ו-<strong className="mono">{w.coins}</strong> מטבעות על ההתקדמות שלך עד עכשיו. הגעת לרמה <strong className="mono">{w.level}</strong>.</p>
        <p className="muted">מכאן כל חדר, שיעור וריצה מוסיפים ניסיון. במטבעות קונים פריטים למגדל של המחלקה שלך.</p>
        <div className="row">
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
  return (
    <div className="overlay rpg-picker-overlay">
      <div className="panel rpg-picker" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="picker-title" data-testid="class-picker">
        <h2 id="picker-title">{mode === 'first' ? 'בחר את המחלקה שלך' : 'החלפת מחלקה'}</h2>
        <p className="muted">{mode === 'first'
          ? 'לכל מחלקה מגדל, יצור מלווה ופריטים משלה. החומר והניסיון זהים בכולן, ואפשר להחליף בכל זמן מהפרופיל.'
          : 'הפריטים של המחלקה הנוכחית יורדים מהמגדל אבל נשארים שלך, ואפשר למכור אותם מהפרופיל. הרהיטים המשותפים עוברים איתך.'}</p>
        <ul className="rpg-picker-grid">
          {CLASS_LIST.map(c => {
            const current = mode === 'switch' && state.classChosen && state.cls.id === c.id
            return (
              <li key={c.id}>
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

