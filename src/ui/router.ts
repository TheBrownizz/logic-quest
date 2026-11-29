import { useEffect, useState } from 'react'

export type Route =
  | { name: 'map' }
  | { name: 'world'; worldId: string }
  | { name: 'stage'; worldId: string; stageId: string }
  | { name: 'room'; roomId: string }
  | { name: 'run'; stageId: string }
  | { name: 'lesson'; lessonId: string; stepId?: string }
  | { name: 'collection' }
  | { name: 'boss' }
  | { name: 'exam'; mode: 'full' | 'short' }
  | { name: 'privacy' }
  | { name: 'tower' }
  | { name: 'profile' }
  | { name: 'notfound' }

export function parseHash(hash: string): Route {
  let parts: string[]
  try { parts = hash.replace(/^#\/?/, '').replace(/\?.*$/, '').split('/').filter(Boolean).map(decodeURIComponent) }
  catch { return { name: 'notfound' } }
  const [a, b, c, d] = parts
  if (parts.length === 0) return { name: 'map' }
  if (a === 'world' && b && parts.length === 2) return { name: 'world', worldId: b }
  if (a === 'world' && b && c === 'stage' && d && parts.length === 4) return { name: 'stage', worldId: b, stageId: d }
  if (a === 'room' && b && parts.length === 2) return { name: 'room', roomId: b }
  if (a === 'run' && b && parts.length === 2) return { name: 'run', stageId: b }
  if (a === 'lesson' && b && parts.length === 2) return { name: 'lesson', lessonId: b }
  if (a === 'lesson' && b && c && parts.length === 3) return { name: 'lesson', lessonId: b, stepId: c }
  if (a === 'collection' && parts.length === 1) return { name: 'collection' }
  if (a === 'boss' && parts.length === 1) return { name: 'boss' }
  if (a === 'exam' && (b === 'full' || b === 'short') && parts.length === 2) return { name: 'exam', mode: b }
  if (a === 'privacy' && parts.length === 1) return { name: 'privacy' }
  if (a === 'tower' && parts.length === 1) return { name: 'tower' }
  if (a === 'profile' && parts.length === 1) return { name: 'profile' }
  return { name: 'notfound' }
}

/**
 * A query parameter of the page URL. A query inside the hash (`#/room/x?autofill=1`) takes precedence over the
 * real query string (`?autofill=1#/room/x`); null when neither has it.
 */
export function queryParam(search: string, hash: string, name: string): string | null {
  const inHash = hash.includes('?') ? new URLSearchParams(hash.slice(hash.indexOf('?'))).get(name) : null
  return inHash ?? new URLSearchParams(search).get(name)
}

/** True when the query parameter `name` is "1" (see queryParam for precedence). */
export const hasQueryFlag = (search: string, hash: string, name: string): boolean => queryParam(search, hash, name) === '1'

export const hrefs = {
  map: '#/',
  world: (w: string) => `#/world/${encodeURIComponent(w)}`,
  stage: (w: string, s: string) => `#/world/${encodeURIComponent(w)}/stage/${encodeURIComponent(s)}`,
  room: (r: string) => `#/room/${encodeURIComponent(r)}`,
  run: (s: string) => `#/run/${encodeURIComponent(s)}`,
  lesson: (l: string, step?: string) => `#/lesson/${encodeURIComponent(l)}${step ? `/${encodeURIComponent(step)}` : ''}`,
  /** A lesson's skip quiz (the lesson screen opens it on arrival). */
  lessonQuiz: (l: string) => `#/lesson/${encodeURIComponent(l)}?quiz=1`,
  collection: '#/collection',
  /** The world's boss (the mock exam's start page). */
  boss: '#/boss',
  exam: (mode: 'full' | 'short') => `#/exam/${mode}`,
  privacy: '#/privacy',
  tower: '#/tower',
  profile: '#/profile',
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

/**
 * Which screen a route shows, for page transitions: a lesson's step is part of its lesson's screen (the
 * lesson animates its own steps), so moving between steps is not a screen change.
 */
export function routeKey(r: Route): string {
  switch (r.name) {
    case 'world': return `world/${r.worldId}`
    case 'stage': return `stage/${r.worldId}/${r.stageId}`
    case 'room': return `room/${r.roomId}`
    case 'run': return `run/${r.stageId}`
    case 'lesson': return `lesson/${r.lessonId}`
    case 'exam': return `exam/${r.mode}`
    default: return r.name
  }
}

/** How deep a screen is: the map, then a world's pages, then a stage, then what is played in a stage. */
export function routeDepth(r: Route): number {
  switch (r.name) {
    case 'map': return 0
    case 'stage': case 'exam': return 2
    case 'room': case 'run': case 'lesson': return 3
    default: return 1
  }
}

/**
 * The direction of a navigation for the page transition: 0 when the screen stays (same routeKey), -1 when
 * going up (back toward the map), otherwise 1 (deeper, or across to a sibling such as the next room).
 */
export function navDirection(from: Route, to: Route): 1 | -1 | 0 {
  if (routeKey(from) === routeKey(to)) return 0
  return routeDepth(to) < routeDepth(from) ? -1 : 1
}
