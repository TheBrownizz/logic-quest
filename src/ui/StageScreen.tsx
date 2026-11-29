import type { Stage } from '../content/types'
import { isStageUnlocked, roomsToUnlock, stars } from '../game/rules'
import { lessonsForStage, stageRoomsOpen } from '../game/lessonRules'
import { LessonCard } from './lessons/LessonCard'
import { LessonsLockNote, LockNote, moreRooms } from './LockNote'
import { hrefs, queryParam } from './router'
import { useSave } from './save'
import { Stars } from './Stars'
import { findWorld } from './worlds'
import { bestExam, bossLocked, READY_SCORE } from '../game/exam'
import { Stagger } from './motion/Stagger'
import { gap } from './motion/tokens'
import { useFreshUnlocks, UnlockGlow, UnlockRing } from './rpg/feel'
import './exam/exam.css'

const ordered = (stages: Stage[]) => [...stages].sort((a, b) => a.order - b.order)

export function WorldScreen({ worldId }: { worldId: string }) {
  const [save] = useSave()
  const world = findWorld(worldId)
  const stages = world ? ordered(world.stages) : []
  // what is open now, as unlock keys; the ones not seen open before animate once (rpg/feel)
  const openKeys = world ? [
    ...stages.filter(s => isStageUnlocked(world, s.id, save)).map(s => `stage:${s.id}`),
    ...(world.boss && bossLocked(world, save) === 0 ? [`boss:${world.id}`] : []),
  ] : []
  const fresh = useFreshUnlocks(openKeys)
  if (!world) return <NotFound />
  return (
    <section>
      <a className="back" href={hrefs.map}>→ למפה</a>
      <h1 className="title">{world.icon} {world.title}</h1>
      <Stagger as="ol" className="path" gap={gap.base}>
        {stages.map((s, i) => {
          const unlocked = isStageUnlocked(world, s.id, save)
          const isFresh = unlocked && fresh.has(`stage:${s.id}`)
          const got = s.rooms.reduce((n, r) => n + stars(save.rooms[r.id]), 0)
          const inner = (
            <>
              <span className="node mono" aria-hidden>{unlocked ? s.order : '🔒'}{isFresh && <UnlockRing delay={i * gap.base + 0.18} />}</span>
              <span className="node-body">
                <span className="node-title">{s.title}</span>
                <span className="node-meta mono">
                  {unlocked ? <>{got}/{s.rooms.length * 3} ★</> : <span className="muted">נעול · {moreRooms(roomsToUnlock(world, s.id, save))}</span>}
                </span>
              </span>
            </>
          )
          return (
            <li key={s.id} data-stagger-item="">
              {unlocked
                ? <a className="stage-node" data-testid={`stage-${s.id}`} data-locked="false" data-unlock={isFresh ? 'fresh' : undefined} href={hrefs.stage(world.id, s.id)}>{inner}</a>
                : <div className="stage-node locked" data-testid={`stage-${s.id}`} data-locked="true" aria-disabled="true">{inner}</div>}
            </li>
          )
        })}
        {world.boss && <BossNode world={world} fresh={fresh.has(`boss:${world.id}`)} delay={stages.length * gap.base + 0.18} />}
      </Stagger>
    </section>
  )
}

/** The boss after the last stage: its lock (60% of the last stage), the best score and "מוכן למבחן" at 80+. */
function BossNode({ world, fresh, delay }: { world: NonNullable<ReturnType<typeof findWorld>>; fresh: boolean; delay: number }) {
  const [save] = useSave()
  const boss = world.boss!
  const need = bossLocked(world, save)
  const best = bestExam(save)
  const inner = (
    <>
      <span className="node mono" aria-hidden>{need === 0 ? '🎓' : '🔒'}{need === 0 && fresh && <UnlockRing delay={delay} />}</span>
      <span className="node-body">
        <span className="node-title">{boss.title}</span>
        <span className="node-meta">
          {need > 0
            ? <span className="muted">נעול · {moreRooms(need)} בשלב האחרון</span>
            : best === undefined ? <span className="muted">עוד לא נבחנתם</span>
              : <><span className="mono" data-testid="boss-best-score">שיא {best}/100</span>{best >= READY_SCORE && <span className="ready-badge" data-testid="boss-ready">מוכן למבחן</span>}</>}
        </span>
      </span>
    </>
  )
  return (
    <li data-stagger-item="">
      {need === 0
        ? <a className="stage-node boss-node" data-testid="boss-node" data-locked="false" data-unlock={fresh ? 'fresh' : undefined} href={hrefs.boss}>{inner}</a>
        : <div className="stage-node boss-node locked" data-testid="boss-node" data-locked="true" aria-disabled="true">{inner}</div>}
    </li>
  )
}

export function StageScreen({ worldId, stageId }: { worldId: string; stageId: string }) {
  const [save] = useSave()
  const world = findWorld(worldId)
  const stage = world?.stages.find(s => s.id === stageId)
  const open = !!world && !!stage && stageRoomsOpen(world, stage.id, save)
  // the rooms light up once, the first time they are seen open (a lesson that just opened them links here
  // with ?unlocked=1, which also counts on a device that has never recorded what it has seen)
  const flagged = queryParam(window.location.search, window.location.hash, 'unlocked') === '1'
  const roomsKey = `rooms:${stageId}`
  const freshRooms = useFreshUnlocks(open ? [roomsKey] : [], flagged ? [roomsKey] : [])
  const fresh = open && freshRooms.has(roomsKey)
  if (!world || !stage) return <NotFound />
  const unlocked = isStageUnlocked(world, stage.id, save)
  const lessons = lessonsForStage(stage.id)
  return (
    <section>
      <a className="back" href={hrefs.world(world.id)}>→ {world.title}</a>
      <h1 className="title"><span className="mono accent">{stage.order}</span> {stage.title}</h1>
      {!unlocked ? (
        <LockNote world={world} stageId={stage.id} save={save} />
      ) : (
        <>
          {lessons.length > 0 && (
            <section className="learn" aria-labelledby="learn-h" data-testid="learn">
              <h2 className="sub" id="learn-h">למד</h2>
              <ol className="lessons">
                {lessons.map(l => <LessonCard key={l.id} lesson={l} save={save} recommended={open} />)}
              </ol>
            </section>
          )}
          <h2 className="sub">{lessons.length > 0 ? 'תרגל' : 'חדרים'}</h2>
          {open
            ? <a className="btn primary" href={hrefs.run(stage.id)}>ריצת חקירה</a>
            : <>
                <LessonsLockNote />
                <span className="btn primary locked" aria-disabled="true" data-testid="run-locked">🔒 ריצת חקירה</span>
              </>}
          <Stagger as="ul" className={`rooms${open ? '' : ' locked'}${fresh ? ' just-unlocked' : ''}`} data-testid="rooms" gap={gap.tight}>
            {stage.rooms.map((r, i) => (
              <li key={r.id} data-stagger-item="">
                {open
                  ? <a className="room-row" data-testid="room-row" href={hrefs.room(r.id)}>
                      {fresh && <UnlockGlow delay={i * gap.tight + 0.12} />}
                      <span className="room-title">{r.title}</span>
                      <Stars n={stars(save.rooms[r.id])} />
                    </a>
                  : <div className="room-row locked" data-testid="room-row" data-locked="true" aria-disabled="true">
                      <span className="room-title">{r.title}</span>
                      <span aria-hidden>🔒</span>
                    </div>}
              </li>
            ))}
          </Stagger>
        </>
      )}
    </section>
  )
}

export function NotFound() {
  return (
    <section>
      <a className="back" href={hrefs.map}>→ למפה</a>
      <h1 className="title">לא נמצא</h1>
    </section>
  )
}
