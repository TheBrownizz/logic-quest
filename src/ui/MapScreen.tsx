import { Stagger } from './motion/Stagger'
import { gap } from './motion/tokens'
import { hrefs } from './router'
import { TowerCard } from './rpg/TowerCard'
import { worlds } from './worlds'

/** The world map; its cards (the worlds, then the tower) enter one after another (Stagger, data-stagger-item). */
export function MapScreen() {
  return (
    <Stagger as="section" gap={gap.base} data-testid="map">
      <h1 className="title">מפת העולמות</h1>
      <p className="muted">בחר עולם והתחל לפתור חדרים. כל כוכב נשמר.</p>
      <div className="world-grid">
        {worlds.map(w => w.world ? (
          <a key={w.id} className="world-card" href={hrefs.world(w.id)} data-stagger-item="">
            <span className="world-icon" aria-hidden>{w.icon}</span>
            <span className="world-name">{w.title}</span>
            <span className="world-meta"><span className="mono">{w.world.stages.length}</span> שלבים</span>
          </a>
        ) : (
          <div key={w.id} className="world-card disabled" aria-disabled="true" data-stagger-item="">
            <span className="world-icon" aria-hidden>{w.icon}</span>
            <span className="world-name">{w.title}</span>
            <span className="badge">בקרוב</span>
          </div>
        ))}
      </div>
      <h2 className="sub">המגדל שלך</h2>
      <div className="world-grid rpg-map-row"><TowerCard /></div>
    </Stagger>
  )
}
