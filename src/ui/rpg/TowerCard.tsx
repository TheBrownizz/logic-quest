import { lazy, Suspense } from 'react'
import { itemsForClass } from '../../rpg/catalog'
import { hrefs } from '../router'
import { useRpg } from './RpgContext'
import { visibleCount } from './visible'

const TowerThumb = lazy(() => import('./TowerThumb'))

/** The map's "המגדל שלי" card (spec 5.6), with a still thumbnail of the tower. */
export function TowerCard() {
  const { state, save } = useRpg()
  return (
    <a className="world-card rpg-tower-card" href={hrefs.tower} data-testid="tower-card" data-stagger-item="">
      <span className="rpg-thumb" aria-hidden="true"><Suspense fallback={null}><TowerThumb /></Suspense></span>
      <span className="world-name">המגדל שלי</span>
      <span className="muted">{state.cls.tower} · רמה <span className="mono">{state.level}</span></span>
      <span className="world-meta"><span className="mono">{visibleCount(state.cls.id, save.rpg)}/{itemsForClass(state.cls.id).length}</span> פריטים במגדל</span>
    </a>
  )
}
