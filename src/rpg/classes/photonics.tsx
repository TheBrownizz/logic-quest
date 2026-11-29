import type { FC } from 'react'
import { FloorShadow, IsoBox, IsoCylinder, IsoLyingCylinder, OnWall, line } from '../art/kit'
import { INK, ROOM_ORIGIN, STROKE, TOKENS, WALL_H, WALL_W, isoEllipse, isoLyingCylinder, mix, project, pts, shade, tint, useSvgId } from '../art/iso'
import type { ArtProps, ClassArt, ClassPalette, CompanionProps } from '../types'
import './photonics.css'

/**
 * אלקטרו־אופטיקה (Photonics): a laser lab. Dark absorbing walls, a safety interlock lamp, goggles on a hook and the
 * rings of an Airy pattern on the floor. The companion is a butterfly of light. Follows theorist.tsx for grid,
 * stroke and tokens. The seven spectral colours run from the accent (red, long wavelength) to the glow (violet,
 * short wavelength); the four between them are the extra tokens --rpg-photonics-s-<nm> of photonics.css.
 */

const P = (gx: number, gy: number, gz = 0) => project(gx, gy, gz)
const thin = { stroke: INK, strokeWidth: STROKE / 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const f1 = (n: number) => Math.round(n * 10) / 10

/** Red, orange, yellow, green, blue, indigo, violet: wavelength falls, so refraction (and the bend) grows. */
const spectrum = (p: ClassPalette): string[] => [
  p.accent, 'var(--rpg-photonics-s-600)', 'var(--rpg-photonics-s-580)', 'var(--rpg-photonics-s-530)',
  'var(--rpg-photonics-s-470)', mix('var(--rpg-photonics-s-470)', p.glow, 50), p.glow,
]

/** Plan view of a vertical axis along the iso diagonal: p runs toward the viewer, q to the right (22.6 px and 11.3 px a unit). */
const Q = (p: number, q: number, z = 0) => ({ x: f1(60 + 22.63 * q), y: f1(100 + 11.31 * p - 20 * z) })
const Qs = (p: number, q: number, z = 0) => { const a = Q(p, q, z); return `${a.x},${a.y}` }

// ---------------------------------------------------------------- background

/** Absorbing foam panels, goggles on a hook and a hazard sign (left wall); an interlock lamp, a shelf of lenses and a fibre tray (right wall); Airy rings on the floor. */
const Background: FC<ArtProps> = ({ palette }) => {
  const foam = shade(palette.primary, 16)
  const yellow = 'var(--rpg-photonics-s-580)'
  const rings = [1.0, 1.9, 2.8, 3.7, 4.6]
  const panels = (side: 'l' | 'r') => (
    <g stroke={shade(palette.primary, 40)} strokeWidth={STROKE / 2}>
      {[1, 2, 3, 4, 5, 6, 7].map(i => <line key={`h${i}`} x1={0} y1={i * 20} x2={WALL_W} y2={i * 20} />)}
      {[1, 2, 3, 4, 5, 6, 7].map(i => <line key={`v${i}`} x1={i * 24 + (side === 'l' ? 0 : 0)} y1={0} x2={i * 24} y2={WALL_H} />)}
    </g>
  )
  return (
    <g className="rpg-photonics-bg">
      {/* the floor: an Airy pattern, the diffraction of a round beam */}
      <g fill="none" stroke={palette.glow} strokeLinecap="round">
        {rings.map((r, i) => <ellipse key={r} className="rpg-photonics-ring" {...isoEllipse(7, 7, 0, r, ROOM_ORIGIN)} strokeWidth={STROKE * (1.5 - i * 0.22)} opacity={0.75 - i * 0.12} style={{ animationDelay: `${-i * 0.7}s` }} />)}
      </g>
      <ellipse {...isoEllipse(7, 7, 0, 0.5, ROOM_ORIGIN)} fill={mix(palette.glow, 'transparent', 55)} />
      <OnWall side="left">
        <rect x={0} y={0} width={WALL_W} height={WALL_H} fill={foam} />
        {panels('l')}
        {/* safety goggles on a hook */}
        <g>
          <circle cx={38} cy={34} r={2.4} fill={TOKENS.metal} {...thin} />
          <path d="M 38 36 C 20 40 16 54 22 60 M 38 36 C 56 40 60 54 54 60" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <path d="M 38 36 C 20 40 16 54 22 60 M 38 36 C 56 40 60 54 54 60" fill="none" stroke={palette.secondary} strokeWidth={2.4} strokeLinecap="round" />
          <rect x={20} y={56} width={19} height={13} rx={5} fill={mix(palette.accent, TOKENS.glass, 55)} {...line} />
          <rect x={37} y={56} width={19} height={13} rx={5} fill={mix(palette.accent, TOKENS.glass, 55)} {...line} />
          <path d="M 24 60 L 30 59 M 41 60 L 47 59" stroke={tint(TOKENS.glass, 60)} strokeWidth={1.4} strokeLinecap="round" />
        </g>
        {/* the hazard sign */}
        <path d="M 176 22 L 190 50 L 162 50 Z" fill={yellow} {...line} />
        <path d="M 176 26 L 187 48 L 165 48 Z" fill="none" stroke={INK} strokeWidth={STROKE / 2} />
        <g stroke={INK} strokeWidth={1.4} strokeLinecap="round"><line x1={176} y1={30} x2={176} y2={41} /><circle cx={176} cy={45} r={0.6} /></g>
        <text x={176} y={61} textAnchor="middle" fontSize={6} fontWeight={700} fill={tint(palette.primary, 55)}>LASER</text>
      </OnWall>
      <OnWall side="right">
        <rect x={0} y={0} width={WALL_W} height={WALL_H} fill={shade(palette.primary, 4)} />
        {panels('r')}
        {/* the cable tray along the top, and a fibre looping out of it */}
        <rect x={0} y={6} width={WALL_W} height={7} fill={shade(palette.secondary, 12)} {...line} />
        <path d="M 22 13 C 28 30 50 30 56 13" fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
        <path d="M 22 13 C 28 30 50 30 56 13" fill="none" stroke={yellow} strokeWidth={1.8} strokeLinecap="round" />
        {/* the interlock lamp: laser on */}
        <rect x={152} y={20} width={34} height={36} rx={3} fill={shade(TOKENS.metal, 30)} {...line} />
        <circle className="rpg-photonics-lamp" cx={169} cy={34} r={11} fill={mix(palette.accent, 'transparent', 60)} />
        <circle cx={169} cy={34} r={6.5} fill={palette.accent} {...line} />
        <circle cx={167} cy={32} r={1.8} fill={tint(palette.accent, 60)} />
        <text x={169} y={51} textAnchor="middle" fontSize={5.6} fontWeight={700} fill={TOKENS.paper}>LASER ON</text>
        {/* a shelf of lenses in their cases */}
        <rect x={4} y={92} width={44} height={5} fill={palette.secondary} {...line} />
        <g {...thin}>
          {[12, 26, 40].map((x, i) => (
            <g key={x}>
              <rect x={x - 5} y={76} width={10} height={16} rx={1.5} fill={shade(TOKENS.metal, 24)} />
              <circle cx={x} cy={83} r={3.6} fill={TOKENS.glass} />
              <path d={`M ${x - 1.6} ${81.5} q 1 -1.2 2.6 -1`} fill="none" stroke={TOKENS.paper} strokeWidth={0.8} />
              {i === 1 && <circle cx={x} cy={83} r={1.4} fill={palette.glow} stroke="none" />}
            </g>
          ))}
        </g>
      </OnWall>
    </g>
  )
}

// ---------------------------------------------------------------- companion

/** פרפר אור: a butterfly whose wings are lit like the spectrum (spots in the seven colours). Flaps slowly and bobs; flaps fast and loops when clicked; rises with sparks when celebrating. */
const Companion: FC<CompanionProps> = ({ palette, mood }) => {
  const g = useSvgId('wing')
  const spec = spectrum(palette)
  const spots: [number, number, number][] = [[30, 34, 4.2], [42, 42, 3.4], [26, 50, 3], [37, 58, 2.6]]
  const fore = 'M 56 54 C 46 22 14 20 16 42 C 17 54 38 62 56 62 Z'
  const hind = 'M 56 62 C 40 63 22 70 27 85 C 31 94 49 89 56 72 Z'
  const wing = (key: string, mirror: boolean) => (
    <g className={`rpg-photonics-fly-wing-${key}`}>
      <g transform={mirror ? 'translate(120 0) scale(-1 1)' : undefined}>
        <g transform="translate(3.6 4.2) scale(0.94)">
        <path d={hind} fill={`url(#${g})`} {...line} />
        <path d={fore} fill={`url(#${g})`} {...line} />
        <g fill="none" stroke={tint(palette.glow, 55)} strokeWidth={0.9} strokeLinecap="round" opacity={0.85}>
          <path d="M 55 56 C 44 44 30 36 20 36 M 55 58 C 42 54 30 52 19 48 M 55 64 C 42 72 34 80 31 88" />
        </g>
        {spots.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={spec[(i * 2) % 7]} {...thin} />)}
        <circle cx={38} cy={76} r={3.2} fill={spec[4]} {...thin} />
        </g>
      </g>
    </g>
  )
  return (
    <g className={`rpg-photonics-fly is-${mood}`}>
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={mix(palette.accent, palette.glow, 55)} />
          <stop offset="1" stopColor={palette.primary} />
        </linearGradient>
      </defs>
      <FloorShadow r={0.6} />
      <g className="rpg-photonics-fly-hop">
        <g className="rpg-photonics-fly-sparks" fill={palette.glow}>
          {[[16, 28], [104, 24], [10, 66], [110, 60]].map(([x, y], i) => <path key={i} d={`M ${x} ${y - 6} L ${x + 1.6} ${y - 1.6} L ${x + 6} ${y} L ${x + 1.6} ${y + 1.6} L ${x} ${y + 6} L ${x - 1.6} ${y + 1.6} L ${x - 6} ${y} L ${x - 1.6} ${y - 1.6} Z`} />)}
        </g>
        {wing('l', false)}
        {wing('r', true)}
        {/* antennae end in lights */}
        <g fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round">
          <path d="M 57 36 C 52 26 48 22 44 20" /><path d="M 63 36 C 68 26 72 22 76 20" />
        </g>
        <circle cx={44} cy={20} r={2.4} fill={palette.glow} {...thin} /><circle cx={76} cy={20} r={2.4} fill={palette.glow} {...thin} />
        <ellipse cx={60} cy={62} rx={4.6} ry={21} fill={palette.secondary} {...line} />
        <g stroke={shade(palette.secondary, 40)} strokeWidth={0.9}>{[52, 58, 64, 70, 76].map(y => <line key={y} x1={56} y1={y} x2={64} y2={y} />)}</g>
        <circle cx={60} cy={41} r={6} fill={palette.secondary} {...line} />
        <circle cx={57.6} cy={40} r={1.9} fill={palette.glow} /><circle cx={62.4} cy={40} r={1.9} fill={palette.glow} />
        <circle cx={57.9} cy={40.3} r={0.8} fill={INK} /><circle cx={62.7} cy={40.3} r={0.8} fill={INK} />
        <path d="M 58 44 q 2 1.8 4 0" fill="none" {...thin} />
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- items

/** פוסטר הספקטרום האלקטרומגנטי (left wall): radio to gamma. The visible band holds the rainbow, red (long λ) to violet. A photon rides a wave whose wavelength shrinks from left to right. */
const SpectrumPoster: FC<ArtProps> = ({ palette }) => {
  const id = useSvgId('spec')
  const spec = spectrum(palette)
  const paper = TOKENS.paper
  // chirp: the wavelength falls from 34 to 2.6 px along the wave
  const l0 = 34, l1 = 2.6, x0 = 12, x1 = 108, k = Math.log(l0 / l1) / (x1 - x0)
  const wave = Array.from({ length: 193 }, (_, i) => {
    const x = x0 + i * 0.5, u = x - x0
    const ph = (2 * Math.PI / (l0 * k)) * (Math.exp(k * u) - 1)
    return `${i ? 'L' : 'M'} ${f1(x)} ${f1(35 - 6.5 * Math.sin(ph))}`
  }).join(' ')
  const bands: [string, number, string, string][] = [
    ['RADIO', 22, shade(palette.secondary, 20), 'RADIO'], ['µW', 14, mix(palette.secondary, palette.accent, 25), 'µW'],
    ['IR', 14, shade(palette.accent, 38), 'IR'], ['VIS', 20, `url(#${id})`, 'VIS'], ['UV', 10, mix(palette.glow, palette.primary, 35), 'UV'],
    ['X', 9, TOKENS.metal, 'X'], ['γ', 7, TOKENS.night, 'γ'],
  ]
  let x = x0
  return (
    <g className="rpg-photonics-poster">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          {spec.map((c, i) => <stop key={i} offset={i / 6} stopColor={c} />)}
        </linearGradient>
      </defs>
      <rect x={6} y={10} width={108} height={86} rx={2} fill={paper} {...line} />
      <rect x={6} y={10} width={108} height={14} fill={palette.primary} {...line} />
      <text x={60} y={20.2} textAnchor="middle" fontSize={7.4} fontWeight={700} fill={palette.glow}>EM SPECTRUM</text>
      <path d={wave} fill="none" stroke={shade(paper, 55)} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
      <path className="rpg-photonics-photon" d={wave} pathLength={100} fill="none" stroke={palette.accent} strokeWidth={4.6} strokeLinecap="round" />
      <text x={70} y={46.4} textAnchor="middle" fontSize={4} fill={INK}>380–750 nm</text>
      {bands.map(([n, w, fill, label]) => {
        const cx = x + w / 2
        const el = (
          <g key={n}>
            <rect x={x} y={49} width={w} height={12} fill={fill} {...thin} />
            <text x={cx} y={68} textAnchor="middle" fontSize={4.2} fill={INK}>{label}</text>
          </g>
        )
        x += w
        return el
      })}
      <path d="M 12 75 H 106 M 12 75 l 3 -2 M 12 75 l 3 2 M 108 75 l -3 -2 M 108 75 l -3 2" fill="none" stroke={INK} strokeWidth={0.8} />
      <text x={12} y={83} fontSize={4.6} fill={INK}>λ 1 km</text>
      <text x={108} y={83} textAnchor="end" fontSize={4.6} fill={INK}>1 pm</text>
      <text x={60} y={91} textAnchor="middle" fontSize={4.6} fill={shade(paper, 50)}>f, E ⟶ up</text>
    </g>
  )
}

/** תבנית התאבכות (right wall): Young's two slits. Circular wavefronts leave both slits together; where they overlap the screen shows bright and dark fringes, I = cos² times the single-slit envelope. */
const Interference: FC<ArtProps> = ({ palette }) => {
  const id = useSvgId('slits')
  const screen = mix(TOKENS.night, palette.primary, 18)
  const cy = 53, sx = 36, sy = [46, 60]
  const rows = Array.from({ length: 44 }, (_, i) => {
    const y = 20 + i * 1.5, t = y + 0.75 - cy
    const inten = Math.pow(Math.cos(Math.PI * t / 8), 2) * Math.exp(-Math.pow(t / 28, 2))
    return { y, inten }
  })
  const profile = rows.map((r, i) => `${i ? 'L' : 'M'} ${f1(99 + 13 * r.inten)} ${f1(r.y + 0.75)}`).join(' ')
  return (
    <g className="rpg-photonics-slits">
      <rect x={6} y={10} width={108} height={86} rx={3} fill={screen} {...line} />
      <defs><clipPath id={id}><rect x={sx + 1} y={16} width={52} height={74} /></clipPath></defs>
      {/* the beam in */}
      <line x1={13} y1={cy} x2={sx - 1} y2={cy} stroke={palette.accent} strokeWidth={2} strokeLinecap="round" />
      <circle cx={12} cy={cy} r={3.2} fill={palette.accent} {...thin} />
      {/* wavefronts, both slits in step */}
      <g clipPath={`url(#${id})`} fill="none" stroke={palette.glow} strokeWidth={1} strokeOpacity={0.9}>
        {sy.map(y => [0, 1, 2, 3].map(k => (
          <circle key={`${y}${k}`} className="rpg-photonics-wave" cx={sx} cy={y} r={56} vectorEffect="non-scaling-stroke" style={{ animationDelay: `${-k * 1.2}s`, transform: `scale(${(k + 1) * 0.2})` }} opacity={0.6 - k * 0.1} />
        )))}
      </g>
      {/* the barrier with its two slits */}
      <g fill={TOKENS.metal} {...thin}>
        <rect x={sx - 2} y={16} width={4} height={sy[0] - 1.5 - 16} /><rect x={sx - 2} y={sy[0] + 1.5} width={4} height={sy[1] - 1.5 - sy[0] - 1.5} /><rect x={sx - 2} y={sy[1] + 1.5} width={4} height={90 - sy[1] - 1.5} />
      </g>
      {/* the screen: fringes by intensity */}
      <rect x={87} y={19} width={10} height={68} fill={shade(screen, 40)} />
      {rows.map((r, i) => <rect key={i} x={87} y={r.y} width={10} height={1.55} fill={palette.accent} opacity={r.inten} />)}
      <rect x={87} y={19} width={10} height={68} fill="none" {...thin} />
      <path d={profile} fill="none" stroke={TOKENS.paper} strokeWidth={0.9} strokeLinejoin="round" />
      <text x={sx + 22} y={92} textAnchor="middle" fontSize={4.8} fill={tint(palette.primary, 55)}>2 SLITS</text>
    </g>
  )
}

/** לייזר (floor): a laser head on its mount, heat-sink fins at the rear, a key and an aperture at the front. The beam leaves as a train of pulses that run away from the aperture. */
const Laser: FC<ArtProps> = ({ palette }) => {
  const z = 0.95, r = 0.3, fx = 0.15
  const body = mix(palette.primary, TOKENS.metal, 35)
  const ap = isoLyingCylinder('gx', fx, 0, z, 0.13, 0.01)
  const c = P(fx, 0, z), e = P(2.3, 0, z)
  const seg = (t0: number, t1: number) => ({ x1: f1(c.x + (e.x - c.x) * t0), y1: f1(c.y + (e.y - c.y) * t0), x2: f1(c.x + (e.x - c.x) * t1), y2: f1(c.y + (e.y - c.y) * t1) })
  const cab = `M ${P(-1.2, 0.1, 0.8).x} ${P(-1.2, 0.1, 0.8).y} C ${P(-1.3, 0.8, 0.8).x - 4} ${P(-1.3, 0.8, 0.5).y} ${P(-1.2, 0.5, 0).x - 6} ${P(-1.2, 0.5, 0).y + 8} ${P(-1.0, 0.7, 0).x} ${P(-1.0, 0.7, 0).y}`
  return (
    <g className="rpg-photonics-laser">
      <FloorShadow r={1.4} />
      <IsoBox x={-1.4} y={-0.6} w={2.0} d={1.2} h={0.12} fill={shade(TOKENS.metal, 22)} top={TOKENS.metal} />
      <IsoBox x={-0.85} y={-0.14} z={0.12} w={0.26} d={0.28} h={0.56} fill={shade(TOKENS.metal, 12)} />
      <IsoBox x={-0.1} y={-0.14} z={0.12} w={0.26} d={0.28} h={0.56} fill={shade(TOKENS.metal, 12)} />
      <path d={cab} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
      <path d={cab} fill="none" stroke={tint(TOKENS.night, 30)} strokeWidth={1.8} strokeLinecap="round" />
      {/* the beam first, so the head covers its origin */}
      <g fill="none" strokeLinecap="round">
        <line {...seg(0, 0.62)} stroke={mix(palette.accent, 'transparent', 62)} strokeWidth={6} />
        <line {...seg(0, 0.62)} stroke={palette.accent} strokeWidth={2} />
        <line {...seg(0.62, 1)} stroke={mix(palette.accent, 'transparent', 60)} strokeWidth={4} />
        <line className="rpg-photonics-flow" {...seg(0, 1)} stroke={TOKENS.paper} strokeWidth={1.2} strokeDasharray="3 9" />
      </g>
      <IsoLyingCylinder axis="gx" gx={-0.75} z={z} r={0.37} len={0.5} fill={palette.secondary} cap={tint(palette.secondary, 10)} />
      <IsoLyingCylinder axis="gx" gx={fx} z={z} r={r} len={1.15} fill={body} cap={tint(body, 14)} />
      <IsoLyingCylinder axis="gx" gx={fx} z={z} r={r + 0.03} len={0.2} fill={palette.accent} cap={tint(palette.accent, 12)} />
      <polygon points={ap.cap} fill={TOKENS.night} {...thin} />
      <circle cx={c.x} cy={c.y} r={1.6} fill={palette.accent} />
      <ellipse {...isoEllipse(-0.35, 0, z + r, 0.14)} fill={shade(TOKENS.metal, 20)} {...thin} />
      <circle cx={P(-0.35, 0, z + r).x} cy={P(-0.35, 0, z + r).y - 0.6} r={1.1} fill={palette.glow} />
    </g>
  )
}

/** מנסרה (floor): a glass prism on a turntable. White light enters, refracts at both faces and fans out: red bends least, violet most, in the order of the spectrum. The light flows through. */
const Prism: FC<ArtProps> = ({ palette }) => {
  const spec = spectrum(palette)
  const zb = 0.2, zt = 1.5, zr = 0.85
  // the beam crosses the screen along q; the apex points to the back, the base (toward the viewer) faces front
  const A = { p: -0.97, q: 0 }, B1 = { p: 0.5, q: -0.85 }, B2 = { p: 0.5, q: 0.85 }
  const tri = (z: number) => `${Qs(A.p, A.q, z)} ${Qs(B1.p, B1.q, z)} ${Qs(B2.p, B2.q, z)}`
  const face = (a: { p: number; q: number }, b: { p: number; q: number }) => `${Qs(a.p, a.q, zb)} ${Qs(b.p, b.q, zb)} ${Qs(b.p, b.q, zt)} ${Qs(a.p, a.q, zt)}`
  const E1 = { p: -0.235, q: -0.425 }, E2 = { p: -0.235, q: 0.425 }
  const din = (-18.6) * Math.PI / 180
  const S = { p: E1.p - 1.0 * Math.sin(din), q: E1.q - 1.0 * Math.cos(din) }
  // deviation toward the base grows as the wavelength falls: red least, violet most (exaggerated to read at this size)
  const outs = [14, 20, 26, 32, 38, 44, 50].map((deg, i) => {
    const a = deg * Math.PI / 180, L = 2.0
    return { c: spec[i], p: E2.p + L * Math.sin(a), q: E2.q + L * Math.cos(a) }
  })
  const L = (a: { p: number; q: number }, b: { p: number; q: number }) => ({ x1: Q(a.p, a.q, zr).x, y1: Q(a.p, a.q, zr).y, x2: Q(b.p, b.q, zr).x, y2: Q(b.p, b.q, zr).y })
  return (
    <g className="rpg-photonics-prism">
      <FloorShadow r={1.3} />
      <IsoCylinder r={1.05} h={0.12} fill={palette.secondary} top={tint(palette.secondary, 10)} />
      <IsoCylinder r={0.95} z={0.12} h={0.08} fill={shade(TOKENS.metal, 18)} top={TOKENS.metal} />
      {/* the glass: the two back faces, then the front (base) face and the top */}
      <polygon points={face(A, B1)} fill={mix(TOKENS.glass, 'transparent', 62)} {...thin} />
      <polygon points={face(A, B2)} fill={mix(TOKENS.glass, 'transparent', 62)} {...thin} />
      <polygon points={`${Qs(E2.p, E2.q, zr)} ${Qs(outs[6].p, outs[6].q, zr)} ${Qs(outs[0].p, outs[0].q, zr)}`} fill={mix(TOKENS.paper, 'transparent', 86)} />
      <g fill="none" strokeLinecap="round">
        <line {...L(S, E1)} stroke={mix(TOKENS.paper, 'transparent', 60)} strokeWidth={4.4} />
        <line {...L(S, E1)} stroke={TOKENS.paper} strokeWidth={1.8} />
        <line {...L(E1, E2)} stroke={tint(TOKENS.paper, 30)} strokeWidth={1.4} />
      </g>
      <polygon points={face(B1, B2)} fill={mix(TOKENS.glass, 'transparent', 55)} {...line} />
      <polygon points={tri(zt)} fill={mix(TOKENS.glass, TOKENS.paper, 35)} {...line} />
      <g fill="none" strokeLinecap="round">
        {outs.map((o, i) => <line key={i} {...L(E2, o)} stroke={o.c} strokeWidth={2} />)}
        <g className="rpg-photonics-flow" strokeDasharray="2 10" stroke={tint(TOKENS.paper, 60)} strokeWidth={0.9}>
          <line {...L(S, E1)} />
          {outs.map((o, i) => <line key={i} {...L(E2, o)} />)}
        </g>
      </g>
    </g>
  )
}

/** סליל סיב אופטי (floor): a reel of single-mode fibre (yellow jacket) with a connector on its tail. Pulses of light run along the winding. */
const FiberSpool: FC<ArtProps> = ({ palette }) => {
  const yellow = 'var(--rpg-photonics-s-580)'
  const R = 0.62, turns = 9, z0 = 0.2, pitch = 0.075
  // the front half of every turn of the winding (right to left on the front face)
  const arcs = Array.from({ length: turns }, (_, n) => {
    const d = Array.from({ length: 13 }, (_, i) => {
      const t = -Math.PI / 4 + (i / 12) * Math.PI + n * 2 * Math.PI
      const p = P(R * Math.cos(t), R * Math.sin(t), z0 + pitch * t / (2 * Math.PI) + 0.0)
      return `${i ? 'L' : 'M'} ${f1(p.x)} ${f1(p.y)}`
    }).join(' ')
    return d
  })
  const tail0 = P(R, 0, z0), tail1 = P(1.0, 0.4, 0.05), tail2 = P(0.9, 1.15, 0.02)
  const tail = `M ${tail0.x} ${tail0.y} C ${tail1.x + 14} ${tail1.y - 4} ${tail1.x + 20} ${tail1.y + 10} ${tail2.x} ${tail2.y}`
  return (
    <g className="rpg-photonics-spool">
      <FloorShadow r={1.2} />
      <IsoCylinder r={0.95} h={0.12} fill={palette.secondary} top={tint(palette.secondary, 10)} />
      <IsoCylinder r={R} z={0.12} h={0.86} fill={mix(yellow, palette.primary, 12)} top={mix(yellow, palette.primary, 12)} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {arcs.map((d, i) => <path key={i} d={d} stroke={shade(yellow, 38)} strokeWidth={0.7} />)}
        {arcs.map((d, i) => <path key={`p${i}`} className="rpg-photonics-pulse" d={d} pathLength={100} stroke={palette.glow} strokeWidth={1.5} strokeDasharray="5 11" style={{ animationDelay: `${-i * 0.3}s` }} />)}
      </g>
      <IsoCylinder r={0.95} z={0.98} h={0.12} fill={palette.secondary} top={tint(palette.secondary, 12)} />
      <ellipse {...isoEllipse(0, 0, 1.1, 0.22)} fill={shade(palette.secondary, 40)} {...thin} />
      {/* a label tape on the top flange */}
      <path d={`M ${P(0.5, 0.5, 1.1).x} ${P(0.5, 0.5, 1.1).y} L ${P(0.85, 0.2, 1.1).x} ${P(0.85, 0.2, 1.1).y}`} stroke={palette.accent} strokeWidth={3} strokeLinecap="round" />
      {/* the tail and its connector */}
      <path d={tail} fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
      <path d={tail} fill="none" stroke={yellow} strokeWidth={2} strokeLinecap="round" />
      <IsoBox x={0.82} y={1.1} w={0.22} d={0.3} h={0.16} fill="var(--rpg-photonics-s-470)" />
      <circle cx={P(0.93, 1.4, 0.1).x} cy={P(0.93, 1.4, 0.1).y} r={1.6} fill={palette.glow} />
    </g>
  )
}

/** שולחן אופטי (floor): a breadboard table with a laser, a beam splitter, a lens, a turning mirror and beam dumps. Half the beam goes straight on, half is folded by the splitter onto the mirror; as the mirror turns the reflected beam turns twice as far. */
const OpticalTable: FC<ArtProps> = ({ palette }) => {
  const top = 1.11, zb = top + 0.32
  const steel = mix(TOKENS.metal, palette.secondary, 18)
  const holes: [number, number][] = []
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) holes.push([-1.05 + i * 0.26, -0.78 + j * 0.26])
  const lp = (gx: number, gy: number, z = zb) => ({ x: P(gx, gy, z).x, y: P(gx, gy, z).y })
  const beam = (a: { x: number; y: number }, b: { x: number; y: number }, cls?: string) => (
    <g fill="none" strokeLinecap="round" className={cls}>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={mix(palette.accent, 'transparent', 62)} strokeWidth={4} />
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={palette.accent} strokeWidth={1.5} />
    </g>
  )
  const yF = 0.55, yB = -0.45, sx = 0.05
  const mirrorO = lp(sx, yB)
  const m = (u: number, n: number, z: number) => P(sx + (0.707 * u + 0.707 * n), yB + (-0.707 * u + 0.707 * n), z)
  const mp = (list: [number, number, number][]) => pts(...list.map(([u, n, z]) => m(u, n, z)))
  const mh = 0.3
  return (
    <g className="rpg-photonics-table">
      <FloorShadow r={1.5} />
      {[[-1.12, -0.9], [0.98, -0.9], [-1.12, 0.76], [0.98, 0.76]].map(([x, y]) => <IsoBox key={`${x}${y}`} x={x} y={y} w={0.14} d={0.14} h={0.95} fill={shade(TOKENS.metal, 14)} />)}
      <IsoBox x={-1.18} y={-0.82} z={0.4} w={2.36} d={1.64} h={0.06} fill={shade(palette.secondary, 10)} />
      <IsoBox x={-1.25} y={-1.0} z={0.95} w={2.5} d={2.0} h={0.16} fill={steel} top={tint(steel, 12)} />
      <g fill={shade(steel, 52)}>{holes.map(([gx, gy]) => <ellipse key={`${gx}${gy}`} {...isoEllipse(gx, gy, top, 0.03)} />)}</g>
      {/* back to front: the folded beam and its mirror */}
      {beam(lp(sx, yF), lp(sx, yB))}
      <IsoBox x={0.98} y={yB - 0.25} z={top} w={0.22} d={0.5} h={0.4} fill={TOKENS.night} />
      <g className="rpg-photonics-reflected" style={{ transformOrigin: `${mirrorO.x}px ${mirrorO.y}px` }}>
        {beam(mirrorO, lp(0.98, yB))}
      </g>
      <IsoCylinder gx={sx} gy={yB} z={top} r={0.07} h={0.18} fill={TOKENS.metal} />
      <g className="rpg-photonics-mirror" style={{ transformOrigin: `${mirrorO.x}px ${mirrorO.y}px` }}>
        <polygon points={mp([[-0.22, -0.03, zb - 0.2], [0.22, -0.03, zb - 0.2], [0.22, -0.03, zb + mh - 0.2], [-0.22, -0.03, zb + mh - 0.2]])} fill={shade(TOKENS.metal, 30)} {...thin} />
        <polygon points={mp([[-0.22, 0.03, zb - 0.2], [0.22, 0.03, zb - 0.2], [0.22, 0.03, zb + mh - 0.2], [-0.22, 0.03, zb + mh - 0.2]])} fill={mix(TOKENS.glass, TOKENS.metal, 30)} {...thin} />
        <polygon points={mp([[-0.22, -0.03, zb + mh - 0.2], [0.22, -0.03, zb + mh - 0.2], [0.22, 0.03, zb + mh - 0.2], [-0.22, 0.03, zb + mh - 0.2]])} fill={TOKENS.metal} {...thin} />
      </g>
      {/* the straight beam, the splitter, the lens and the second dump */}
      {beam(lp(-0.7, yF), lp(0.98, yF))}
      <g className="rpg-photonics-flow-host" fill="none" strokeLinecap="round">
        <line className="rpg-photonics-flow" x1={lp(-0.7, yF).x} y1={lp(-0.7, yF).y} x2={lp(0.98, yF).x} y2={lp(0.98, yF).y} stroke={TOKENS.paper} strokeWidth={0.9} strokeDasharray="2 10" />
      </g>
      <IsoBox x={-1.12} y={yF - 0.22} z={top} w={0.46} d={0.44} h={0.5} fill={mix(palette.primary, TOKENS.metal, 30)} />
      <circle cx={lp(-0.66, yF, top + 0.32).x} cy={lp(-0.66, yF, top + 0.32).y} r={1.5} fill={TOKENS.night} />
      <IsoBox x={sx - 0.11} y={yF - 0.11} z={top} w={0.22} d={0.22} h={0.1} fill={shade(TOKENS.metal, 16)} />
      <IsoBox x={sx - 0.11} y={yF - 0.11} z={zb - 0.16} w={0.22} d={0.22} h={0.22} fill={mix(TOKENS.glass, 'transparent', 35)} />
      <line x1={lp(sx - 0.11, yF + 0.11).x} y1={lp(sx - 0.11, yF + 0.11).y} x2={lp(sx + 0.11, yF - 0.11).x} y2={lp(sx + 0.11, yF - 0.11).y} stroke={palette.glow} strokeWidth={1} />
      <IsoCylinder gx={0.62} gy={yF} z={top} r={0.06} h={0.2} fill={TOKENS.metal} />
      {(() => { const l = isoLyingCylinder('gx', 0.64, yF, zb, 0.2, 0.06); return <polygon points={l.body} fill={mix(TOKENS.glass, 'transparent', 25)} {...thin} /> })()}
      <IsoBox x={0.98} y={yF - 0.18} z={top} w={0.22} d={0.36} h={0.36} fill={TOKENS.night} />
    </g>
  )
}

const art: ClassArt = {
  Background,
  Companion,
  items: {
    'photonics.spectrum-poster': SpectrumPoster,
    'photonics.interference': Interference,
    'photonics.laser': Laser,
    'photonics.prism': Prism,
    'photonics.fiber-spool': FiberSpool,
    'photonics.optical-table': OpticalTable,
  },
}
export default art
