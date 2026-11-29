import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

/**
 * The main-chunk guard (MOTION.md, "Bundle"). Motion's `m` core and LazyMotion cost the main chunk ~8–10 kB
 * gzip, and an `m.*` element outside a MotionScope fails silently (it renders without animating). So no file
 * statically reachable from src/main.tsx may import them, nor the m-based primitives; lazy chunks (reached
 * only through `import()`) may. Dynamic imports are not followed.
 */

const ROOT = resolve(__dirname, '../..')
/** Names from motion/react that bring the m core or the features into a chunk. */
const FORBIDDEN_NAMES = ['m', 'motion', 'LazyMotion', 'domAnimation', 'domMax', 'domMin', 'AnimatePresence', 'useAnimate', 'animate']
/** Our modules built on `m` (or on the pulse math, which only lazy widgets need). */
const FORBIDDEN_MODULES = ['src/ui/motion/PathDraw', 'src/ui/motion/SignalPulse', 'src/ui/motion/bumpProps', 'src/ui/motion/motionMath', 'src/ui/motion/MotionScope']

// static `import … from '…'` and `export … from '…'` (multi-line), not `import('…')`
const STATIC = /(?:^|\n)\s*(import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g
const SIDE_EFFECT = /(?:^|\n)\s*import\s+['"]([^'"]+)['"]/g

function resolveFile(from: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null
  const base = resolve(dirname(from), spec)
  for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')]) {
    if (existsSync(c) && /\.tsx?$/.test(c)) return c
  }
  return null
}

const strip = (f: string) => relative(ROOT, f).replace(/\.tsx?$/, '').replace(/\/index$/, '')

/** Every violation reachable from `entry` by static imports: "file: what". */
export function mainChunkViolations(entry: string): string[] {
  const seen = new Set<string>()
  const bad: string[] = []
  const walk = (file: string) => {
    if (seen.has(file)) return
    seen.add(file)
    const src = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
    for (const m of src.matchAll(STATIC)) {
      const [, , typeOnly, clause, spec] = m
      if (typeOnly) continue
      if (spec === 'motion/react' || spec === 'motion/react-m' || spec === 'framer-motion') {
        const names = (clause.match(/\{([^}]*)\}/)?.[1] ?? '').split(',').map(n => n.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0]).filter(Boolean)
        const hit = spec === 'motion/react-m' || /\*/.test(clause) ? ['*'] : names.filter(n => FORBIDDEN_NAMES.includes(n))
        if (hit.length) bad.push(`${strip(file)}: ${hit.join(', ')} from ${spec}`)
        continue
      }
      const target = resolveFile(file, spec)
      if (!target) continue
      if (FORBIDDEN_MODULES.includes(strip(target))) bad.push(`${strip(file)}: imports ${strip(target)}`)
      walk(target)
    }
    for (const m of src.matchAll(SIDE_EFFECT)) { const t = resolveFile(file, m[1]); if (t) walk(t) }
  }
  walk(resolve(ROOT, entry))
  return bad
}

describe('the main chunk carries no Motion runtime', () => {
  it('nothing statically reachable from src/main.tsx imports m, LazyMotion, domAnimation or the m-based primitives', () => {
    expect(mainChunkViolations('src/main.tsx')).toEqual([])
  })
  it('the guard does see violations (lazy-chunk code is allowed to use m, so it is flagged when walked)', () => {
    const v = mainChunkViolations('src/ui/lessons/widgets/GateToy.tsx')
    expect(v.some(x => x.includes('m from motion/react'))).toBe(true)
    expect(v.some(x => x.includes('imports src/ui/motion/SignalPulse'))).toBe(true)
    expect(mainChunkViolations('src/ui/motion/MotionScope.tsx').some(x => x.includes('LazyMotion'))).toBe(true)
  })
})
