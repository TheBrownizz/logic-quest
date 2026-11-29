import type { FC, ReactNode } from 'react'
import { FloorShadow, IsoBox, IsoCylinder, OnWall, line } from '../art/kit'
import { INK, ROOM_ORIGIN, STROKE, TOKENS, WALL_H, WALL_W, isoEllipse, mix, project, shade, tint, useSvgId } from '../art/iso'
import type { ArtProps, ClassArt, CompanionProps } from '../types'
import './dsp.css'

/**
 * מהנדס עיבוד אותות (DSP Engineer): a recording studio. Padded walls with a discrete-time sine drawn as stems
 * on the wainscot, a control-room window onto the booth, a REC lamp, and a vinyl record inlaid in the floor.
 * Follows the grid, stroke and token conventions of the theorist (src/rpg/art/STYLE.md).
 */

const P = (gx: number, gy: number, gz = 0) => project(gx, gy, gz)
const thin = { stroke: INK, strokeWidth: STROKE / 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

/** The flat part of an IsoBox's left face (the face toward the viewer's left, spanning gx): u across, v down from its top-left corner. */
function LeftFace({ x, y, z, d, h, children }: { x: number; y: number; z: number; d: number; h: number; children: ReactNode }) {
  const o = P(x, y + d, z + h)
  return <g transform={`matrix(1 0.5 0 1 ${o.x} ${o.y})`}>{children}</g>
}

/** A knob seen from the front: a disc with a pointer. */
const Knob = ({ x, y, r, fill, a = 0 }: { x: number; y: number; r: number; fill: string; a?: number }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={fill} {...thin} />
    <line x1={x} y1={y} x2={x + Math.sin((a * Math.PI) / 180) * r * 0.85} y2={y - Math.cos((a * Math.PI) / 180) * r * 0.85} stroke={INK} strokeWidth={Math.max(0.7, r * 0.3)} strokeLinecap="round" />
  </g>
)

// ---------------------------------------------------------------- background

/** Padded fabric panels, a wooden wainscot carrying x[n] as stems, a control-room window, a REC lamp (pulsing) and a vinyl record inlaid in the floor. */
const Background: FC<ArtProps> = ({ palette }) => {
  const fabric = palette.primary
  const wood = palette.secondary
  const seam = shade(fabric, 38)
  const booth = mix(TOKENS.night, fabric, 14)
  const side = (kind: 'left' | 'right') => (
    <g>
      {/* quilted fabric panels */}
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i}>
          <rect x={i * 32 + 2} y={14} width={28} height={92} rx={4} fill={tint(fabric, kind === 'left' ? 6 : 0)} stroke={seam} strokeWidth={STROKE / 2} />
          {[0, 1, 2, 3].map(r => <circle key={r} cx={i * 32 + 16} cy={30 + r * 21} r={1.1} fill={shade(fabric, 50)} />)}
        </g>
      ))}
      <rect x={0} y={0} width={WALL_W} height={9} fill={shade(wood, 12)} {...thin} />
      {/* the wainscot and the discrete-time sine x[n] = sin(2πn/8), as stems */}
      <rect x={0} y={108} width={WALL_W} height={WALL_H - 108} fill={shade(wood, 16)} {...thin} />
      <line x1={0} y1={131} x2={WALL_W} y2={131} stroke={tint(wood, 25)} strokeWidth={0.7} />
      <g stroke={palette.glow} strokeWidth={1.1} strokeLinecap="round">
        {Array.from({ length: 32 }, (_, n) => {
          const v = Math.sin((2 * Math.PI * n) / 8) * 13
          return <line key={n} x1={3 + n * 6} y1={131} x2={3 + n * 6} y2={131 - v} />
        })}
      </g>
      <g fill={palette.accent} stroke={INK} strokeWidth={0.5}>
        {Array.from({ length: 32 }, (_, n) => <circle key={n} cx={3 + n * 6} cy={131 - Math.sin((2 * Math.PI * n) / 8) * 13} r={1.7} />)}
      </g>
    </g>
  )
  const ring = (r: number) => isoEllipse(7, 7, 0, r, ROOM_ORIGIN)
  return (
    <g className="rpg-dsp-bg">
      {/* floor: a vinyl record, grooves and a label (under the rug when there is one) */}
      <ellipse {...ring(2.4)} fill={shade(palette.primary, 55)} stroke={INK} strokeWidth={STROKE} />
      {[2.1, 1.8, 1.5, 1.25].map(r => <ellipse key={r} {...ring(r)} fill="none" stroke={tint(palette.primary, 12)} strokeWidth={0.6} />)}
      <ellipse {...ring(0.8)} fill={palette.accent} {...thin} />
      <ellipse {...ring(0.12)} fill={INK} />
      <OnWall side="left">
        {side('left')}
        {/* the control-room window onto the booth: a mic on its stand, foam on the far wall */}
        <rect x={6} y={30} width={64} height={78} rx={2} fill={tint(fabric, 20)} {...line} />
        <rect x={12} y={36} width={52} height={66} fill={booth} {...line} />
        <g fill={tint(fabric, 12)} stroke={seam} strokeWidth={0.6}>
          {Array.from({ length: 4 }, (_, i) => Array.from({ length: 3 }, (_, j) => <path key={`${i}${j}`} d={`M ${14 + i * 12} ${40 + j * 8} l 6 -3 l 6 3 l -6 5 Z`} />))}
        </g>
        <line x1={38} y1={102} x2={38} y2={70} stroke={TOKENS.metal} strokeWidth={1.6} strokeLinecap="round" />
        <rect x={34.5} y={58} width={7} height={13} rx={3.5} fill={TOKENS.metal} {...thin} />
        <circle cx={38} cy={52} r={7} fill="none" stroke={tint(fabric, 40)} strokeWidth={0.9} />
        <path d="M 14 100 L 36 38 M 24 100 L 46 38" stroke={TOKENS.glass} strokeWidth={4} opacity={0.12} />
        <rect x={2} y={106} width={72} height={5} fill={tint(wood, 10)} {...line} />
      </OnWall>
      <OnWall side="right">
        {side('right')}
        {/* the REC lamp, toward the back corner */}
        <rect x={6} y={18} width={40} height={22} rx={3} fill={shade(fabric, 55)} {...line} />
        <circle className="rpg-dsp-rec" cx={16} cy={29} r={4.6} fill={palette.accent} {...thin} />
        <text x={24} y={32.4} fontSize={9} fontWeight={700} fill={palette.accent}>REC</text>
        {/* an LED level meter, toward the far end: green low, pink at the top */}
        <rect x={158} y={22} width={20} height={78} rx={3} fill={shade(fabric, 55)} {...line} />
        {Array.from({ length: 12 }, (_, i) => {
          const lit = i < 8
          return <rect key={i} x={163} y={26 + i * 5.8} width={10} height={3.6} rx={0.8} fill={i < 3 ? palette.accent : palette.glow} opacity={lit ? 1 : 0.18} />
        })}
      </OnWall>
    </g>
  )
}

// ---------------------------------------------------------------- companion

/** ינשוף עם אוזניות: a round plum owl in big studio headphones. It nods to the beat; tilts and hops when clicked; flaps and throws notes when celebrating. */
const Companion: FC<CompanionProps> = ({ palette, mood }) => {
  const feather = palette.secondary
  const face = tint(feather, 52)
  const belly = tint(feather, 38)
  const cup = palette.accent
  return (
    <g className={`rpg-dsp-owl is-${mood}`}>
      <FloorShadow r={0.75} />
      <g className="rpg-dsp-owl-hop">
        <g className="rpg-dsp-owl-notes" fill={palette.glow}>
          <text x={14} y={34} fontSize={15} fontWeight={700}>♪</text>
          <text x={96} y={28} fontSize={17} fontWeight={700}>♫</text>
          <text x={8} y={74} fontSize={13} fontWeight={700}>♫</text>
          <text x={102} y={70} fontSize={14} fontWeight={700}>♪</text>
        </g>
        <g stroke={palette.glow} strokeWidth={2.4} strokeLinecap="round">
          <path d="M 52 97 l -3 4 M 52 97 l 0 5 M 52 97 l 3 4" />
          <path d="M 68 97 l -3 4 M 68 97 l 0 5 M 68 97 l 3 4" />
        </g>
        <g className="rpg-dsp-owl-wing-l"><path d="M 38 62 C 24 70 26 92 42 98 L 48 72 Z" fill={shade(feather, 24)} {...line} /></g>
        <g className="rpg-dsp-owl-wing-r"><path d="M 82 62 C 96 70 94 92 78 98 L 72 72 Z" fill={shade(feather, 24)} {...line} /></g>
        <ellipse cx={60} cy={76} rx={23} ry={23} fill={feather} {...line} />
        <ellipse cx={60} cy={82} rx={15} ry={15} fill={belly} {...thin} />
        <g fill="none" stroke={shade(belly, 30)} strokeWidth={1.2} strokeLinecap="round">
          {[[54, 76], [66, 76], [60, 82], [54, 88], [66, 88], [60, 94]].map(([x, y], i) => <path key={i} d={`M ${x - 3} ${y - 1} l 3 3 l 3 -3`} />)}
        </g>
        {/* a music player on the belly */}
        <rect x={53} y={69} width={14} height={9} rx={2} fill={shade(palette.primary, 30)} {...thin} />
        <path d="M 55 74 l 2 -2.6 l 2 4 l 2 -5 l 2 3.6 l 1.6 -1" fill="none" stroke={palette.glow} strokeWidth={0.9} strokeLinejoin="round" />
        <g className="rpg-dsp-owl-head">
          <path d="M 42 40 L 38 21 L 52 32 Z" fill={shade(feather, 12)} {...line} />
          <path d="M 78 40 L 82 21 L 68 32 Z" fill={shade(feather, 12)} {...line} />
          <ellipse cx={60} cy={46} rx={22} ry={19} fill={feather} {...line} />
          {/* the heart-shaped facial disc of a barn owl */}
          <path d="M 60 40 C 56 32 40 34 40 47 C 40 57 52 62 60 64 C 68 62 80 57 80 47 C 80 34 64 32 60 40 Z" fill={face} {...thin} />
          <circle cx={51} cy={47} r={7} fill={TOKENS.paper} {...thin} />
          <circle cx={69} cy={47} r={7} fill={TOKENS.paper} {...thin} />
          <circle cx={51.6} cy={47.6} r={4.6} fill={INK} />
          <circle cx={69.6} cy={47.6} r={4.6} fill={INK} />
          <circle cx={53} cy={45.8} r={1.4} fill={TOKENS.paper} />
          <circle cx={71} cy={45.8} r={1.4} fill={TOKENS.paper} />
          <path d="M 57.6 54 L 62.4 54 L 60 60 Z" fill={mix(palette.accent, TOKENS.paper, 35)} {...thin} />
          {/* headphones: a band over the head and a cup on each side, with a glowing ring */}
          <path d="M 38 46 C 36 16 84 16 82 46" fill="none" stroke={INK} strokeWidth={5.4} strokeLinecap="round" />
          <path d="M 38 46 C 36 16 84 16 82 46" fill="none" stroke={shade(palette.primary, 10)} strokeWidth={3} strokeLinecap="round" />
          {[[36, -1], [84, 1]].map(([x]) => (
            <g key={x}>
              <rect x={x - 6} y={38} width={12} height={19} rx={5.5} fill={cup} {...line} />
              <ellipse cx={x} cy={47.5} rx={3} ry={5.6} fill={shade(cup, 30)} {...thin} />
              <ellipse cx={x} cy={47.5} rx={1.2} ry={2.6} fill={palette.glow} />
            </g>
          ))}
          <g className="rpg-dsp-owl-waves" fill="none" stroke={palette.glow} strokeWidth={1.5} strokeLinecap="round">
            <path d="M 26 43 a 6 6 0 0 0 0 9" /><path d="M 94 43 a 6 6 0 0 1 0 9" />
            <path d="M 22 39 a 10 10 0 0 0 0 17" /><path d="M 98 39 a 10 10 0 0 1 0 17" />
          </g>
        </g>
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- items

const COLS = 20, ROWS = 14
/** The spectrogram's intensity (0..1) at time column n and frequency row r: a repeating up-chirp with its 2nd harmonic, over a steady tone with a harmonic. */
function spec(n: number, r: number): number {
  const t = (n % COLS) / COLS, f = r / (ROWS - 1)
  const g = (x: number, s: number) => Math.exp(-(x * x) / (2 * s * s))
  const fc = 0.06 + 0.8 * t
  return Math.min(1, g(f - fc, 0.05) + 0.55 * g(f - fc * 2, 0.045) + 0.5 * g(f - 0.24, 0.035) + 0.28 * g(f - 0.48, 0.035) + 0.07 * (0.5 + 0.5 * Math.sin(n * 7.3 + r * 3.1)))
}

/** ספקטרוגרמה (left wall): a monitor showing frequency (up) against time (right) as colour; a repeating chirp and a steady tone with a harmonic. The picture scrolls left like a live display. */
const Spectrogram: FC<ArtProps> = ({ palette }) => {
  const id = useSvgId('spec')
  const ramp = [mix(TOKENS.night, palette.primary, 14), mix(TOKENS.night, palette.primary, 55), palette.primary, mix(palette.primary, palette.accent, 70), palette.accent, mix(palette.glow, TOKENS.paper, 35)]
  const level = (v: number) => (v < 0.12 ? 0 : v < 0.28 ? 1 : v < 0.45 ? 2 : v < 0.65 ? 3 : v < 0.85 ? 4 : 5)
  const x0 = 24, y0 = 20, cw = 3.9, ch = 4.1
  const cells: ReactNode[] = []
  for (let n = 0; n < 2 * COLS; n++) for (let r = 0; r < ROWS; r++) {
    const l = level(spec(n, r))
    if (l > 0) cells.push(<rect key={`${n}-${r}`} x={x0 + n * cw} y={y0 + (ROWS - 1 - r) * ch} width={cw + 0.3} height={ch + 0.3} fill={ramp[l]} />)
  }
  return (
    <g className="rpg-dsp-spectrogram">
      <rect x={5} y={10} width={110} height={82} rx={4} fill={shade(palette.secondary, 28)} {...line} />
      <rect x={10} y={15} width={100} height={72} rx={2} fill={TOKENS.night} {...line} />
      <defs><clipPath id={id}><rect x={x0} y={y0} width={COLS * cw} height={ROWS * ch} /></clipPath></defs>
      <rect x={x0} y={y0} width={COLS * cw} height={ROWS * ch} fill={ramp[0]} />
      <g clipPath={`url(#${id})`}>
        <g className="rpg-dsp-scroll" shapeRendering="crispEdges">{cells}</g>
      </g>
      <rect x={x0} y={y0} width={COLS * cw} height={ROWS * ch} fill="none" {...thin} />
      {/* axes */}
      <g fill={TOKENS.paper} fontSize={4.6} opacity={0.9}>
        <text x={12} y={y0 + 4}>8k</text><text x={12} y={y0 + ROWS * ch / 2 + 2}>4k</text><text x={15} y={y0 + ROWS * ch}>0</text>
        <text x={x0} y={y0 + ROWS * ch + 7}>t →</text>
        <text x={x0 + 54} y={y0 + ROWS * ch + 7}>Hz ↑ STFT</text>
      </g>
      {/* the colour scale */}
      {ramp.map((c, i) => <rect key={i} x={106} y={64 - i * 7.5} width={3} height={7.5} fill={c} />)}
      <rect x={106} y={19.5} width={3} height={45} fill="none" {...thin} />
      <path d="M 50 92 l -6 6 M 70 92 l 6 6" stroke={INK} strokeWidth={STROKE} strokeLinecap="round" />
    </g>
  )
}

/** לוחות בידוד אקוסטי (right wall): pyramid foam tiles that soak up sound; waves arrive from the left, are drawn in and fade, and nothing comes back. */
const AcousticPanel: FC<ArtProps> = ({ palette }) => {
  const foam = mix(palette.primary, palette.secondary, 35)
  const cols = 6, rows = 4, s = 13, x0 = 34, y0 = 16
  return (
    <g className="rpg-dsp-panel">
      <rect x={x0 - 3} y={y0 - 3} width={cols * s + 6} height={rows * s + 6} rx={2} fill={shade(foam, 45)} {...line} />
      {Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
        const x = x0 + c * s, y = y0 + r * s, m = { x: x + s / 2, y: y + s / 2 }
        return (
          <g key={`${r}${c}`} stroke={INK} strokeWidth={0.6} strokeLinejoin="round">
            <polygon points={`${x},${y} ${x + s},${y} ${m.x},${m.y}`} fill={tint(foam, 22)} />
            <polygon points={`${x},${y} ${m.x},${m.y} ${x},${y + s}`} fill={foam} />
            <polygon points={`${x + s},${y} ${x + s},${y + s} ${m.x},${m.y}`} fill={shade(foam, 24)} />
            <polygon points={`${x},${y + s} ${m.x},${m.y} ${x + s},${y + s}`} fill={shade(foam, 42)} />
          </g>
        )
      }))}
      <rect x={x0 - 3} y={y0 + rows * s + 6} width={cols * s + 6} height={7} rx={1} fill={shade(palette.secondary, 20)} {...line} />
      {/* incoming sound: arcs that fade out as they enter the foam */}
      {[0, 1, 2].map(k => (
        <g key={k} className="rpg-dsp-absorb" style={{ animationDelay: `${-k * 1.1}s`, transform: `translate(${k * 9}px, 0)`, opacity: 0.8 - k * 0.3 }}>
          <path d="M 4 24 q 8 22 0 44" fill="none" stroke={palette.glow} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}

/** שולחן מיקס (floor): a console on a stand, with a meter bridge (LED bars) behind rows of channel strips; the faders ride up and down along their slots. */
const Mixer: FC<ArtProps> = ({ palette }) => {
  const body = palette.primary
  const gx = -1.35, gy = -0.75, w = 2.7, d = 1.5, z0 = 0.5, h = 0.42
  const zt = z0 + h
  const N = 8
  const Tp = (a: number, b: number, z = zt) => P(gx + a, gy + b, z)
  const ch = Array.from({ length: N }, (_, i) => 0.17 + (i * (w - 0.34)) / (N - 1))
  const legs = [[gx + 0.1, gy + 0.1], [gx + w - 0.3, gy + 0.1], [gx + 0.1, gy + d - 0.3], [gx + w - 0.3, gy + d - 0.3]]
  const meter = { y: gy, d: 0.32, h: 0.55 }
  return (
    <g className="rpg-dsp-mixer">
      <FloorShadow r={1.45} />
      {legs.map(([x, y], i) => <IsoBox key={i} x={x} y={y} w={0.2} d={0.2} h={z0} fill={shade(palette.secondary, 25)} />)}
      <IsoBox x={gx} y={gy} z={z0} w={w} d={d} h={h} fill={body} top={tint(body, 8)} />
      {/* the meter bridge at the back: its front face carries two LED bar graphs */}
      <IsoBox x={gx} y={meter.y} z={zt} w={w} d={meter.d} h={meter.h} fill={shade(body, 14)} top={tint(body, 4)} />
      <LeftFace x={gx} y={meter.y} z={zt} d={meter.d} h={meter.h}>
        {[0, 1].map(m => (
          <g key={m}>
            {Array.from({ length: 12 }, (_, i) => {
              const on = i < (m ? 7 : 9)
              return <rect key={i} x={5 + m * 18 + i * 1.2} y={3.5 + m * 0 } width={0.9} height={7} fill={i > 9 ? palette.accent : palette.glow} opacity={on ? 1 : 0.2} />
            })}
          </g>
        ))}
        {Array.from({ length: 8 }, (_, i) => <rect key={i} x={7 + i * 4.6} y={3 + (i % 3)} width={2.6} height={6 - (i % 3)} fill="none" stroke="none" />)}
        <circle cx={w * 16 - 8} cy={6} r={1.4} fill={palette.accent} {...thin} />
      </LeftFace>
      {/* the strips: a slot and a fader cap per channel, a trim knob and a button above */}
      {ch.map((a, i) => {
        const s0 = Tp(a, 0.62), s1 = Tp(a, 1.32)
        const cap = Tp(a, 1.0)
        return (
          <g key={i}>
            <line x1={s0.x} y1={s0.y} x2={s1.x} y2={s1.y} stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
            <line x1={s0.x} y1={s0.y} x2={s1.x} y2={s1.y} stroke={shade(body, 50)} strokeWidth={1} strokeLinecap="round" />
            <circle cx={Tp(a, 0.45).x} cy={Tp(a, 0.45).y} r={1.5} fill={i % 3 === 0 ? palette.accent : tint(body, 35)} {...thin} />
            <g className="rpg-dsp-fader" style={{ animationDelay: `${-i * 0.9}s`, animationDuration: `${5 + (i % 3)}s` }}>
              <rect x={cap.x - 2.2} y={cap.y - 2.1} width={4.4} height={3.6} rx={0.8} fill={i % 2 ? TOKENS.paper : tint(palette.secondary, 25)} {...thin} />
            </g>
          </g>
        )
      })}
      {/* the master section's two big knobs */}
      {[0.9, 1.25].map((b, i) => { const k = Tp(w - 0.2, b); return <ellipse key={i} cx={k.x} cy={k.y - 0.4} rx={3} ry={2} fill={palette.accent} {...thin} /> })}
    </g>
  )
}

/** רמקול מוניטור (floor): a studio monitor with a woofer, a tweeter and a bass port on a pedestal; the woofer cone pumps with the beat. */
const MonitorSpeaker: FC<ArtProps> = ({ palette }) => {
  const body = shade(palette.primary, 30)
  const gx = -0.8, gy = -0.5, w = 1.6, d = 1.0, z0 = 0.35, h = 2.05
  const W = w * 16, H = h * 20
  return (
    <g className="rpg-dsp-speaker">
      <FloorShadow r={1.05} />
      <IsoBox x={-0.55} y={-0.4} w={1.1} d={0.8} h={z0} fill={palette.secondary} />
      <IsoBox x={gx} y={gy} z={z0} w={w} d={d} h={h} fill={body} top={tint(body, 10)} />
      <LeftFace x={gx} y={gy} z={z0} d={d} h={h}>
        <rect x={2} y={2} width={W - 4} height={H - 4} rx={2} fill="none" stroke={tint(body, 18)} strokeWidth={0.7} />
        {/* the tweeter: a dome in a ring */}
        <circle cx={W / 2} cy={9} r={4.4} fill={shade(body, 40)} {...thin} />
        <circle cx={W / 2} cy={9} r={2.4} fill={palette.accent} {...thin} />
        {/* the woofer: a surround, the cone (pumping) and a dust cap */}
        <circle cx={W / 2} cy={26} r={10.4} fill={shade(body, 45)} {...line} />
        <circle cx={W / 2} cy={26} r={8.6} fill={shade(body, 10)} {...thin} />
        <g className="rpg-dsp-cone">
          <circle cx={W / 2} cy={26} r={6.6} fill={mix(body, TOKENS.metal, 25)} {...thin} />
          <circle cx={W / 2} cy={26} r={2.6} fill={tint(body, 30)} {...thin} />
        </g>
        {/* the bass port and the power LED */}
        <rect x={W / 2 - 6} y={H - 12} width={12} height={3.2} rx={1.6} fill={INK} />
        <circle cx={W / 2} cy={H - 5.5} r={1.1} fill={palette.glow} />
      </LeftFace>
    </g>
  )
}

/** מיקרופון אולפן (floor): a large-diaphragm condenser mic in a shock mount on a boom stand, with a pop filter in front; sound arrives from the right and is picked up. */
const Microphone: FC<ArtProps> = ({ palette }) => {
  const metal = TOKENS.metal
  return (
    <g className="rpg-dsp-mic">
      <FloorShadow r={1.1} />
      {/* the stand: a heavy round base, a pole and a boom */}
      <IsoCylinder r={0.62} h={0.2} fill={palette.secondary} top={tint(palette.secondary, 12)} />
      <IsoCylinder r={0.12} z={0.2} h={2.4} fill={shade(metal, 12)} />
      <path d="M 60 40 L 78 24" stroke={INK} strokeWidth={4.4} strokeLinecap="round" />
      <path d="M 60 40 L 78 24" stroke={shade(metal, 8)} strokeWidth={2.2} strokeLinecap="round" />
      <circle cx={60} cy={41} r={3.8} fill={palette.accent} {...line} />
      {/* the shock mount and the mic, hanging from the end of the boom */}
      <line x1={78} y1={24} x2={78} y2={30} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      <ellipse cx={78} cy={47} rx={11} ry={15.5} fill="none" stroke={INK} strokeWidth={3.4} />
      <ellipse cx={78} cy={47} rx={11} ry={15.5} fill="none" stroke={palette.accent} strokeWidth={1.4} />
      <rect x={71.5} y={33} width={13} height={31} rx={6.5} fill={shade(metal, 22)} {...line} />
      <rect x={71.5} y={33} width={13} height={14} rx={6.5} fill={tint(metal, 12)} {...line} />
      {[0, 1, 2, 3].map(i => <line key={i} x1={73.5} y1={36.6 + i * 3} x2={82.5} y2={36.6 + i * 3} stroke={shade(metal, 45)} strokeWidth={0.7} />)}
      <rect x={72.5} y={52} width={11} height={4.2} rx={1} fill={palette.secondary} {...thin} />
      <circle cx={78} cy={60} r={1.1} fill={palette.glow} />
      {/* the pop filter: a round nylon mesh on a gooseneck, in front of the mic */}
      <path d="M 40 100 C 30 78 38 62 50 58" fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
      <path d="M 40 100 C 30 78 38 62 50 58" fill="none" stroke={shade(metal, 20)} strokeWidth={1.6} strokeLinecap="round" />
      <ellipse cx={55} cy={54} rx={10} ry={15} fill={mix(TOKENS.glass, 'transparent', 70)} stroke={INK} strokeWidth={STROKE} />
      <g stroke={INK} strokeWidth={0.45} opacity={0.7}>
        {[-10, -5, 0, 5, 10].map(k => <line key={`a${k}`} x1={55 + k * 0.8} y1={54 - 14 * Math.sqrt(Math.max(0, 1 - (k / 10) ** 2))} x2={55 + k * 0.8} y2={54 + 14 * Math.sqrt(Math.max(0, 1 - (k / 10) ** 2))} />)}
        {[-10, -5, 0, 5, 10].map(k => <line key={`b${k}`} x1={55 - 9.4 * Math.sqrt(Math.max(0, 1 - (k / 14) ** 2))} y1={54 + k} x2={55 + 9.4 * Math.sqrt(Math.max(0, 1 - (k / 14) ** 2))} y2={54 + k} />)}
      </g>
      {/* sound arriving from the right and fading as it reaches the filter */}
      {[0, 1, 2].map(k => (
        <g key={k} className="rpg-dsp-voice" style={{ animationDelay: `${-k * 0.9}s`, transform: `translate(${-k * 7}px, 0)`, opacity: 0.8 - k * 0.3 }}>
          <path d="M 100 40 q -7 14 0 28" fill="none" stroke={palette.glow} strokeWidth={1.7} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}

/** סינתיסייזר (floor): a modular synthesizer case with two rows of modules (knobs, jacks, a scope), patch cables and a keyboard-less front; the scope shows a sine that scrolls as the oscillator runs. */
const Synth: FC<ArtProps> = ({ palette }) => {
  const id = useSvgId('scope')
  const body = palette.secondary
  const gx = -1.5, gy = -0.65, w = 3.0, d = 1.3, z0 = 0.18, h = 1.5
  const W = w * 16, H = h * 20
  const modX = [3, 17]
  const sine = Array.from({ length: 4 }, () => 'q 1.6 -5 3.2 0 q 1.6 5 3.2 0').join(' ')
  return (
    <g className="rpg-dsp-synth">
      <FloorShadow r={1.6} />
      <IsoBox x={gx} y={gy} z={0} w={w} d={d} h={z0} fill={shade(body, 30)} />
      <IsoBox x={gx} y={gy} z={z0} w={w} d={d} h={h} fill={body} top={tint(body, 12)} />
      <LeftFace x={gx} y={gy} z={z0} d={d} h={h}>
        <rect x={2} y={2} width={W - 4} height={H - 4} fill={shade(palette.primary, 50)} {...thin} />
        {[0, 1].map(row => modX.map((x, i) => (
          <g key={`${row}${i}`}>
            <rect x={x} y={4 + row * 13.6} width={12.6} height={12.2} fill={tint(palette.primary, row * 6 + i * 5)} stroke={INK} strokeWidth={0.5} />
            <Knob x={x + 4.2} y={8.6 + row * 13.6} r={2.2} fill={i === 1 && row === 0 ? palette.accent : tint(body, 30)} a={i * 70 - 60 + row * 40} />
            <Knob x={x + 9} y={8.6 + row * 13.6} r={1.6} fill={tint(body, 30)} a={30 + i * 40} />
            {[0, 1, 2].map(j => <circle key={j} cx={x + 2.6 + j * 3.6} cy={13.8 + row * 13.6} r={1} fill={INK} stroke={TOKENS.metal} strokeWidth={0.4} />)}
          </g>
        )))}
        {/* the scope module */}
        <rect x={31} y={4} width={16} height={25.8} fill={tint(palette.primary, 6)} stroke={INK} strokeWidth={0.5} />
        <defs><clipPath id={id}><rect x={32.6} y={6} width={12.8} height={10} /></clipPath></defs>
        <rect x={32.6} y={6} width={12.8} height={10} fill={TOKENS.night} {...thin} />
        <g clipPath={`url(#${id})`}>
          <path className="rpg-dsp-sine" d={`M 32.6 11 ${sine}`} fill="none" stroke={palette.glow} strokeWidth={0.9} strokeLinejoin="round" />
        </g>
        <Knob x={36.6} y={21.4} r={2.3} fill={palette.accent} a={50} />
        <Knob x={43} y={21.4} r={2.3} fill={tint(body, 30)} a={-40} />
        {[0, 1, 2].map(j => <circle key={j} cx={35 + j * 4.6} cy={26.6} r={1} fill={INK} stroke={TOKENS.metal} strokeWidth={0.4} />)}
        {/* patch cables hanging between jacks */}
        <g fill="none" strokeLinecap="round" strokeWidth={1.4}>
          <path d="M 5.6 13.8 C 1 26 16 30 19.6 27.4" stroke={palette.glow} />
          <path d="M 12.8 13.8 C 20 22 28 22 35 26.6" stroke={palette.accent} />
          <path d="M 26.8 13.8 C 30 24 36 22 39.6 26.6" stroke={TOKENS.paper} />
          <path d="M 26.8 27.4 C 28 34 38 34 44.2 26.6" stroke={palette.accent} />
        </g>
      </LeftFace>
    </g>
  )
}

const art: ClassArt = {
  Background,
  Companion,
  items: {
    'dsp.spectrogram': Spectrogram,
    'dsp.acoustic-panel': AcousticPanel,
    'dsp.mixer': Mixer,
    'dsp.monitor-speaker': MonitorSpeaker,
    'dsp.microphone': Microphone,
    'dsp.synth': Synth,
  },
}
export default art
