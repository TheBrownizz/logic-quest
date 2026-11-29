import { describe, it, expect } from 'vitest'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'

/**
 * The main-chunk guard (MOTION.md, "Bundle"). Motion's `m` core and LazyMotion cost the main chunk ~8–10 kB
 * gzip, and an `m.*` element outside a MotionScope fails silently (it renders without animating). So no file
 * statically reachable from src/main.tsx may import them, nor the m-based primitives; lazy chunks (reached
 * only through `import()`) may. Dynamic imports are not followed.
 */

const ROOT = resolve(__dirname, '../..')
/** Allow-list: the only runtime names the main chunk may take from motion/react (~1 kB gzip). Any other
 *  import from motion, framer-motion or a subpath (useSpring, animate, motion/react-client, …) is flagged. */
const ALLOWED_NAMES = ['MotionConfig', 'useReducedMotionConfig', 'useReducedMotion']
const MOTION_PKG = /^(motion|framer-motion)(\/|$)/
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
      if (MOTION_PKG.test(spec)) {
        const names = (clause.match(/\{([^}]*)\}/)?.[1] ?? '').split(',').map(n => n.trim()).filter(n => n && !/^type\s/.test(n)).map(n => n.split(/\s+as\s+/)[0])
        const bare = clause.replace(/\{[^}]*\}/, '').replace(/,/g, '').trim()
        const hit = spec !== 'motion/react' || /\*/.test(clause) || bare ? ['*'] : names.filter(n => !ALLOWED_NAMES.includes(n))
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
  it('is an allow-list: unnamed heavy imports (useSpring, motion, react-client) are flagged; MotionConfig is not', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lq-guard-'))
    const f = (name: string, body: string) => { const p = join(dir, name); writeFileSync(p, body); return p }
    expect(mainChunkViolations(f('a.ts', "import { MotionConfig, type Transition } from 'motion/react'\n"))).toEqual([])
    expect(mainChunkViolations(f('b.ts', "import { useSpring } from 'motion/react'\n")).join()).toContain('useSpring')
    expect(mainChunkViolations(f('c.ts', "import { animate } from 'motion'\n"))).toHaveLength(1)
    expect(mainChunkViolations(f('d.ts', "import * as M from 'motion/react-client'\n"))).toHaveLength(1)
    expect(mainChunkViolations(f('e.ts', "export { useTransform } from 'motion/react'\n"))).toHaveLength(1)
  })
})
