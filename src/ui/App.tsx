import { Suspense, useEffect, useState } from 'react'
import { rememberOpenStages } from '../game/lessonRules'
import type { ProgressStore, SaveData } from '../game/progress'
import { MapScreen } from './MapScreen'
import { Collection } from './run/Collection'
import { RunScreen } from './run/RunScreen'
import { SaveMenu } from './SaveMenu'
import { NotFound, StageScreen, WorldScreen } from './StageScreen'
import { hrefs, navDirection, routeKey, useRoute, type Route } from './router'
import { useSave } from './save'
import { AccountProvider } from './account/AccountContext'
import { AccountButton } from './account/AccountButton'
import { GuestNudge } from './account/GuestNudge'
import { PrivacyPage } from './PrivacyPage'
import { worlds } from './worlds'
import { HeaderBar, Toasts } from './rpg/HeaderBar'
import { RpgProvider, useRpg } from './rpg/RpgContext'
import { MotionProvider } from './motion/MotionProvider'
import { lazyWithMotion } from './motion/lazyWithMotion'
import { PageTransition } from './motion/PageTransition'
import './theme.css'
import './rpg/rpg.css'
import './motion/motion.css'

// Every lazily loaded screen comes with MotionScope, Motion's runtime (lazyWithMotion; see motion/MOTION.md).

/** The lesson player pulls in every step view and widget, so it loads on first use (the catalog stays eager). */
const LessonScreen = lazyWithMotion(() => import('./lessons/LessonScreen').then(m => m.LessonScreen))

/** The boss page and the exam load on first use, with the question bank (Review M1). */
const BossScreen = lazyWithMotion(() => import('./exam/BossScreen').then(m => m.BossScreen))
const ExamScreen = lazyWithMotion(() => import('./exam/ExamScreen').then(m => m.ExamScreen))

/** A lab room pulls in every puzzle view, the circuit editor and the schematics, so it also loads on first use. */
const LabRoom = lazyWithMotion(() => import('./lab/LabRoom').then(m => m.LabRoom))

/** The tower, the profile and the RPG dialogs carry every class's art, so they load on first use too. */
const TowerScreen = lazyWithMotion(() => import('./rpg/TowerScreen').then(m => m.TowerScreen))
const ProfileScreen = lazyWithMotion(() => import('./rpg/ProfileScreen').then(m => m.ProfileScreen))
const RpgOverlays = lazyWithMotion(() => import('./rpg/RpgOverlays').then(m => m.default))

function TowerFallback() {
  return <p className="muted" role="status" style={{ textAlign: 'center', padding: '48px 16px' }}>טוען את המגדל…</p>
}

/** The welcome, a level-up or the class picker, once one is due (their chunk loads then). */
function RpgDialogs() {
  const { welcome, levelUp, picker } = useRpg()
  if (!welcome && !levelUp && !picker) return null
  return <Suspense fallback={null}><RpgOverlays /></Suspense>
}

function RoomFallback() {
  return <p className="muted" role="status" style={{ textAlign: 'center', padding: '48px 16px' }}>טוען את החדר…</p>
}

function ExamFallback() {
  return <p className="muted" role="status" style={{ textAlign: 'center', padding: '48px 16px' }}>טוען את המבחן…</p>
}

function LessonFallback() {
  return <p className="muted" role="status" style={{ textAlign: 'center', padding: '48px 16px' }}>טוען את השיעור…</p>
}

function Screen({ route: r }: { route: Route }) {
  switch (r.name) {
    case 'map': return <MapScreen />
    case 'world': return <WorldScreen worldId={r.worldId} />
    case 'stage': return <StageScreen worldId={r.worldId} stageId={r.stageId} />
    case 'room': return <Suspense fallback={<RoomFallback />}><LabRoom key={r.roomId} roomId={r.roomId} /></Suspense>
    case 'run': return <RunScreen key={r.stageId} stageId={r.stageId} />
    case 'lesson': return <Suspense fallback={<LessonFallback />}><LessonScreen key={r.lessonId} lessonId={r.lessonId} stepId={r.stepId} /></Suspense>
    case 'collection': return <Collection />
    case 'boss': return <Suspense fallback={<ExamFallback />}><BossScreen /></Suspense>
    case 'exam': return <Suspense fallback={<ExamFallback />}><ExamScreen key={r.mode} mode={r.mode} /></Suspense>
    case 'privacy': return <PrivacyPage />
    case 'tower': return <Suspense fallback={<TowerFallback />}><TowerScreen /></Suspense>
    case 'profile': return <Suspense fallback={<TowerFallback />}><ProfileScreen /></Suspense>
    default: return <NotFound />
  }
}

/** The current screen inside a direction-aware page transition (forward slides toward the left in RTL). */
function Routed() {
  const r = useRoute()
  const [nav, setNav] = useState<{ key: string; route: Route; dir: 1 | -1 | 0 }>(() => ({ key: routeKey(r), route: r, dir: 0 }))
  const key = routeKey(r)
  // derived from the previous screen during render (React's "state from the previous render" pattern)
  if (key !== nav.key) setNav({ key, route: r, dir: navDirection(nav.route, r) })
  return <PageTransition routeKey={key} direction={key === nav.key ? nav.dir : 0}><Screen route={r} /></PageTransition>
}

/** Every world's stages opened by finished lessons, recorded in the save (see rememberOpenStages). */
const rememberAll = (d: SaveData): SaveData => worlds.reduce((acc, w) => (w.world ? rememberOpenStages(w.world, acc) : acc), d)

/**
 * Keeps `openStages` up to date whenever the save changes from outside the lesson player (load, import,
 * another tab), so an unlock earned under the current lessons stays when lessons are added later.
 */
function OpenStagesKeeper() {
  const [save, update] = useSave()
  useEffect(() => {
    if (rememberAll(save) !== save) update(rememberAll, { quiet: true }) // bookkeeping, not an achievement
  }, [save, update])
  return null
}

export function App({ store }: { store?: ProgressStore }) {
  const [menu, setMenu] = useState(false)
  return (
    <MotionProvider>
      <AccountProvider store={store}>
        <RpgProvider>
          <OpenStagesKeeper />
          <header className="topbar">
            <a className="brand mono" href={hrefs.map}>Logic<span className="accent">Quest</span></a>
            <HeaderBar />
            <nav className="row">
              <a className="btn ghost" href={hrefs.collection}>אוסף</a>
              <button className="btn ghost" onClick={() => setMenu(true)}>שמירה</button>
              <AccountButton />
            </nav>
          </header>
          <GuestNudge />
          <main className="main"><Routed /></main>
          {menu && <SaveMenu onClose={() => setMenu(false)} />}
          <Toasts />
          <RpgDialogs />
        </RpgProvider>
      </AccountProvider>
    </MotionProvider>
  )
}
