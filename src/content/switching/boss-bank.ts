import type { ExamQuestion } from '../types'
import type { Circuit, Node, Wire } from '../../logic/circuit'
import { arrivalTimes } from '../../logic/circuit'
import type { Out } from '../../logic/boolean'
import type { Netlist } from '../../ui/schematic/netlist'
import { complementR, complementR1, decodeIEEE754, digitsValue, findBases, fromBase, toBase } from '../../logic/numbers'
import { fromGray, toGray } from '../../logic/codes'
import { muxTree, romBits } from '../../logic/sizing'
import { referenceChips } from '../chips'
import { cardsFor, ltr, node as n, wire as w } from './helpers'
import { stage5 } from './stage5'
import { minimizeSOP, formatSOP, literalCount } from '../../logic/qm'
import { designFunctions, tableOf, varsOf } from '../../ui/lab/seqLogic'
import { syl } from './syllabus'

const BOSS = 'sw-boss'
const { claim, mcq } = cardsFor(BOSS)

/** Carry-in to carry-out delay of one full adder in the topic-2 question (ns). */
const FA_CARRY_NS = 20

/**
 * The mock-exam bank: questions by topic (spec 6.7.1). Task 6 adds 12 more (at least 4 per topic in total).
 * Every answer is computed by src/logic. Ids: sw-boss-q<n>; part ids sw-boss-q<n>-b / -c.
 */
const sampleBank: ExamQuestion[] = [
  {
    id: 'sw-boss-q1', topic: 1,
    prompt: `כל המספרים במשוואה כתובים באותו בסיס לא ידוע r: ${ltr('(3)_r · (5)_r = (21)_r')}. מצאו את r.`,
    a: {
      type: 'number', prompt: 'מהו הבסיס r?', answer: '7', check: 'numeric',
      compute: () => findBases(r => digitsValue('3', r) * digitsValue('5', r), r => digitsValue('21', r), 6).join(','),
    },
    b: claim('sw-boss-q1-b', {
      text: 'בתקן IEEE-754 בדיוק יחיד, מילה שכל ביטי המעריך והמנטיסה שלה אפסים מייצגת את המספר 0.',
      isTrue: true,
      reasons: [
        'מעריך מוטה 0 יחד עם מנטיסה 0 שמורים לייצוג האפס, בשני ערכי ביט הסימן',
        'מעריך מוטה 0 פירושו חזקה 0, ולכן המילה מייצגת את המספר 1',
        `מעריך מוטה 0 הוא חזקה ${ltr('−127')}, ומנטיסה 0 כופלת אותה ב-0, ולכן יוצא 0`,
      ],
      correctReason: 0,
      agreesWithVerdict: [2],
      examReason: 'מעריך ומנטיסה אפסים שמורים לאפס, עם כל אחד מערכי ביט הסימן',
      knowledge: 'ב-IEEE-754 מעריך מוטה 0 עם מנטיסה 0 הוא אפס; מעריך 0 עם מנטיסה שאינה 0 הוא מספר תת-נורמלי.',
      source: syl(2),
    }),
    c: mcq('sw-boss-q1-c', {
      text: `מהו הייצוג של ${ltr('−5')} בשיטת המשלים ל-2, ברוחב 8 ביטים?`,
      options: [complementR('00000101', 2), complementR1('00000101', 2), '10000101', '00000101', '11111101', '01111011'],
      correct: 0,
      knowledge: 'משלים ל-2: הופכים כל ביט ומוסיפים 1. משלים ל-1 רק הופך, וגודל וסימן רק מדליק את ביט הסימן.',
      source: syl(2),
    }),
    review: { room: 'sw-1-r5', lesson: 'sw-1-l1' },
  },
  {
    id: 'sw-boss-q2', topic: 2,
    prompt: 'מצאו כיסוי מינימלי במפת קרנו. התאים המסומנים X הם Don\'t Care.',
    a: { type: 'kmap', nVars: 4, minterms: [1, 3, 5, 7, 9], dontCares: [11, 15] },
    b: claim('sw-boss-q2-b', {
      text: 'בשיטת הטבלה, כל Prime Implicant שמצאנו חייב להופיע בכיסוי המינימלי.',
      isTrue: false,
      reasons: [
        'רק Prime Implicants חיוניים חייבים להופיע, ואת השאר בוחרים רק כשצריך אותם לכיסוי',
        'רק ה-Prime Implicant הגדול ביותר במפה חייב להופיע, ואת השאר מוסיפים לפי סדר הגודל עד שהכיסוי שלם',
        'בשיטת הטבלה אין שלב של בחירת כיסוי, ולכן כולם נכנסים לביטוי',
      ],
      correctReason: 0,
      agreesWithVerdict: [1],
      examReason: 'רק החיוניים חייבים להופיע; את השאר בוחרים לפי הצורך',
      knowledge: 'אחרי מציאת כל ה-Prime Implicants בוחרים קודם את החיוניים, ואז מינימום של נוספים שמשלימים את הכיסוי.',
      source: syl(5),
    }),
    c: mcq('sw-boss-q2-c', {
      text: 'במחבר ripple-carry של 4 ביטים, ההשהיה מכניסת הנשא ליציאת הנשא בכל מחבר מלא היא 20 ns. מה ההשהיה הגרועה ביותר מ-C0 עד C4?',
      options: [`${4 * FA_CARRY_NS} ns`, `${FA_CARRY_NS} ns`, `${2 * FA_CARRY_NS} ns`, `${3 * FA_CARRY_NS} ns`, `${5 * FA_CARRY_NS} ns`, `${8 * FA_CARRY_NS} ns`],
      correct: 0,
      knowledge: 'בשרשרת ripple-carry הנשא עובר דרך כל המחברים המלאים אחד אחרי השני, ולכן ההשהיות מצטברות.',
      source: syl(4),
    }),
    review: { room: 'sw-4-r5', lesson: 'sw-4-l3' },
  },
  {
    id: 'sw-boss-q3', topic: 3,
    prompt: 'רכיב צירופי עם 5 כניסות ו-3 יציאות ממומש בזיכרון ROM שלם. כמה ביטים יש בזיכרון?',
    a: { type: 'number', prompt: 'מספר הביטים ב-ROM', answer: '96', check: 'numeric', compute: () => String(romBits(5, 3)) },
    b: claim('sw-boss-q3-b', {
      text: `מרבב עם 3 קווי בחירה יכול לממש כל פונקציה של 4 משתנים, אם מותר לחבר לכניסות הנתונים 0, 1, X או ${ltr("X'")}.`,
      isTrue: true,
      reasons: [
        `שלושה משתנים בוחרים כניסה, ובכל כניסה הפונקציה של המשתנה הרביעי היא 0, 1, X או ${ltr("X'")}`,
        'מרבב עם 3 קווי בחירה מממש רק פונקציות של 3 משתנים',
        `מרבב עם 3 קווי בחירה הוא בעצם 8 שערי AND, ועם ${ltr("X'")} בכניסות אפשר להפוך כל AND ל-NAND ולבנות ממנו כל פונקציה`,
      ],
      correctReason: 0,
      agreesWithVerdict: [2],
      examReason: 'כל כניסת נתונים מקבלת את הפונקציה של המשתנה הרביעי',
      knowledge: `מרבב עם n קווי בחירה מממש כל פונקציה של ${ltr('n + 1')} משתנים כשכניסות הנתונים מקבלות 0, 1, X או ${ltr("X'")}.`,
      source: syl(4),
    }),
    c: mcq('sw-boss-q3-c', {
      text: `כמה מרבבי ${ltr('4×1')} צריך כדי לבנות מרבב ${ltr('16×1')}?`,
      options: [String(muxTree(16, 4).total), '4', '6', '8', '3', '16'],
      correct: 0,
      knowledge: 'ברמה הראשונה 4 מרבבים בוחרים מתוך 16 כניסות, ומרבב אחד נוסף בוחר בין 4 היציאות שלהם.',
      source: syl(4),
    }),
    review: { room: 'sw-5-r4', lesson: 'sw-5-l2' },
  },
  {
    id: 'sw-boss-q4', topic: 4,
    prompt: 'הדיאגרמה מתארת מכונת Mealy שמזהה את הרצף 101 בכניסה X (עם חפיפה). מלאו את טבלת המצבים: מצב הבא ויציאה לכל מצב וכניסה.',
    a: {
      type: 'state-table', show: 'diagram',
      machine: { from: 'rows', stateVars: ['A', 'B'], inputs: ['X'], outputs: ['Z'], used: [0, 1, 2], next: [[0, 1], [2, 1], [0, 1]], out: [[0, 0], [0, 0], [0, 1]] },
    },
    b: claim('sw-boss-q4-b', {
      text: 'מכונה עם 5 מצבים, שאף שניים מהם אינם שקולים, צריכה לפחות 3 דלגלגים.',
      isTrue: true,
      reasons: [
        'שני דלגלגים נותנים רק 4 קודים, ולחמישה מצבים שונים צריך 5 קודים',
        'מספר הדלגלגים תמיד שווה למספר המצבים של המכונה',
        'כל דלגלג מוסיף שני מצבים בלבד, ולכן לחמישה מצבים צריך שלושה ולתשעה מצבים חמישה',
      ],
      correctReason: 0,
      agreesWithVerdict: [2],
      examReason: 'שני ביטים נותנים 4 קודים בלבד, ויש 5 מצבים שונים',
      knowledge: 'k דלגלגים נותנים 2 בחזקת k קודים. כדי לקודד n מצבים שונים צריך שהקודים יספיקו לכולם.',
      source: syl(10),
    }),
    c: mcq('sw-boss-q4-c', {
      text: 'איזה רכיב משנה את היציאה שלו רק ברגע שהשעון עולה מ-0 ל-1?',
      options: ['D Flip-Flop רגיש לקצה עולה', 'D Latch רגיש לרמה גבוהה', 'SR Latch בלי שעון', 'D Flip-Flop רגיש לקצה יורד', 'JK Latch רגיש לרמה', 'T Latch רגיש לרמה נמוכה'],
      correct: 0,
      knowledge: 'Latch רגיש לרמה ושקוף כל זמן שה-Enable פעיל; Flip-Flop מגיב רק לקצה של השעון.',
      source: syl(9),
    }),
    review: {
      room: 'sw-7-r3', lesson: 'sw-7-l1',
      b: { room: 'sw-7-r6', lesson: 'sw-7-l2' },
      c: { room: 'sw-6-r4', lesson: 'sw-6-l3' },
    },
  },
]

/* ---------- Task 6: twelve more questions, three per topic (ids q5..q16) ---------- */

const signed = (v: number) => ltr(`${v < 0 ? '−' : ''}${Math.abs(v)}`)
const FA_CHIPS = referenceChips({ id: 'chips', title: '', icon: '', stages: [stage5] })
/** Adder/subtractor like stage 5's, with this bank's own delays: XOR 30 ns, FA 80 ns, M ideal. */
const XOR_NS = 30, FA_NS = 80
function addSub(bits: number): Circuit {
  const nodes: Node[] = [n('M', 'IN', 'M')]
  const wires: Wire[] = []
  for (let i = 0; i < bits; i++) {
    nodes.push(n(`A${i}`, 'IN', `A${i}`), n(`B${i}`, 'IN', `B${i}`), n(`x${i}`, 'XOR', undefined, XOR_NS), n(`f${i}`, { chip: 'FA' }, undefined, FA_NS), n(`S${i}`, 'OUT', `S${i}`))
    wires.push(
      w(`B${i}`, `x${i}`, 0), w('M', `x${i}`, 1),
      w(`A${i}`, `f${i}`, 0), w(`x${i}`, `f${i}`, 1), w(i === 0 ? 'M' : `f${i - 1}`, `f${i}`, 2, 0),
      w(`f${i}`, `S${i}`, 0, 1),
    )
  }
  const last = `f${bits - 1}`
  nodes.push(n('C', 'OUT', 'C'), n('xv', 'XOR', undefined, XOR_NS), n('V', 'OUT', 'V'))
  wires.push(w(last, 'C', 0, 0), w(`f${bits - 2}`, 'xv', 0, 0), w(last, 'xv', 1, 0), w('xv', 'V'))
  return { nodes, wires }
}
const TPD_C = (bits: number) => arrivalTimes(addSub(bits), FA_CHIPS).C
const TPD_V6 = arrivalTimes(addSub(6), FA_CHIPS).V
export const addSubForTest = addSub

/** Truth-table rows of fns over inputs (first input is the MSB of the row index). */
const rowsOf = (nIn: number, fns: Array<(v: number[]) => number>): Out[][] =>
  Array.from({ length: 1 << nIn }, (_, i) => {
    const v = Array.from({ length: nIn }, (_, j) => (i >> (nIn - 1 - j)) & 1)
    return fns.map(f => f(v) as 0 | 1)
  })

/** Code TG (q5): d4 = b4, d3 = b3 ⊕ b4, d_i = (b_i ⊕ b_(i+1))·b_(i+2) + b_i·b_(i+2)' for i = 0..2. */
function encodeTG(bits: string): string {
  const b = [...bits].reverse().map(Number)
  const d: number[] = []
  d[4] = b[4]
  d[3] = b[3] ^ b[4]
  for (let i = 0; i <= 2; i++) d[i] = ((b[i] ^ b[i + 1]) & b[i + 2]) | (b[i] & (1 - b[i + 2]))
  return [4, 3, 2, 1, 0].map(i => d[i]).join('')
}

const W6 = '1' + '10000011' + '0101' + '0'.repeat(19)
const W6_SHOWN = `${W6[0]} ${W6.slice(1, 9)} ${W6.slice(9).replace(/(.{4})/g, '$1 ').trim()}`
const expRange = (e: number) => ltr(`[${2 ** (e - 127)}, ${2 ** (e - 126)})`)

const SUB8 = toBase(fromBase('5314', 8) - fromBase('2756', 8), 8).padStart(4, '0')
const TWOS = '11010110'
const GRAY_NEXT = toGray(toBase(fromBase(fromGray('1101'), 2) + 1, 2).padStart(4, '0'))

/** Overflow example of q10: 1010 − 0100 as 1010 + 1011 + 1. */
function addBits(a: string, b: string, cin: number) {
  let c = cin
  const out: string[] = []
  const carries: number[] = []
  for (let i = a.length - 1; i >= 0; i--) {
    const t = Number(a[i]) + Number(b[i]) + c
    out.unshift(String(t & 1)); c = t >> 1; carries.unshift(c)
  }
  return { sum: out.join(''), cout: c, cIntoMsb: carries.length > 1 ? carries[1] : cin }
}
const SUB = addBits('1010', '1011', 1)

/** Data inputs of an 8×1 MUX (A,B,C select, D data) implementing minterms of F(A,B,C,D). */
const MUX_MINTERMS = [1, 2, 4, 6, 7, 11, 13, 14]
const muxData = (ms: number[]): string[] =>
  Array.from({ length: 8 }, (_, k) => {
    const lo = ms.includes(2 * k), hi = ms.includes(2 * k + 1)
    return lo && hi ? '1' : !lo && !hi ? '0' : hi ? 'D' : "D'"
  })
const dataText = (d: string[]) => ltr(d.join(', '))
const swapD = (d: string[]) => d.map(x => (x === 'D' ? "D'" : x === "D'" ? 'D' : x))
const MUX_DATA = muxData(MUX_MINTERMS)

const ROM_F = [0, 1, 2, 3, 4, 5, 6, 7].filter(a => (((a >> 2) & 1) && ((a >> 1) & 1)) || !(a & 1))
const addrText = (l: number[]) => l.join(', ')

/** SR latch with enable from four NAND gates (q14 ג). */
export const srNandFigure: Netlist = {
  parts: [
    { id: 'A', kind: 'in', label: 'A', at: [0, 0] },
    { id: 'E', kind: 'in', label: 'E', at: [0, 1] },
    { id: 'B', kind: 'in', label: 'B', at: [0, 2] },
    { id: 'g1', kind: 'NAND', at: [1, 0.5] },
    { id: 'g2', kind: 'NAND', at: [1, 1.5] },
    { id: 'L', kind: 'latch', gate: 'NAND', at: [2.4, 1] },
    { id: 'Q', kind: 'out', label: 'Q', at: [3.4, 1 / 3] },
    { id: 'Qn', kind: 'out', label: "Q'", at: [3.4, 5 / 3] },
  ],
  wires: [
    { from: 'A', to: 'g1.0' }, { from: 'E', to: 'g1.1', viaX: 0.45 }, { from: 'E', to: 'g2.0', viaX: 0.45 }, { from: 'B', to: 'g2.1' },
    { from: 'g1', to: 'L.a' }, { from: 'g2', to: 'L.b' }, { from: 'L.Q', to: 'Q' }, { from: 'L.Qn', to: 'Qn' },
  ],
  frame: { from: [0.75, -0.3], to: [3.95, 2.3] },
}

/** Master-slave D flip-flop: a low-level latch followed by a high-level latch on one clock (q16 ג). */
export const masterSlaveFigure: Netlist = {
  parts: [
    { id: 'D', kind: 'in', label: 'D', at: [0, 0] },
    { id: 'C', kind: 'in', label: 'C', at: [0, 1.6] },
    { id: 'M', kind: 'ff', ff: 'D', clock: 'low', at: [1.4, 0.4] },
    { id: 'Sl', kind: 'ff', ff: 'D', clock: 'high', at: [3.2, 0.4] },
    { id: 'Q', kind: 'out', label: 'Q', at: [4.8, 0.1] },
    { id: 'Qn', kind: 'out', label: "Q'", at: [4.8, 0.9] },
  ],
  wires: [
    { from: 'D', to: 'M.D' }, { from: 'M.Q', to: 'Sl.D' }, { from: 'C', to: 'M.C' }, { from: 'C', to: 'Sl.C' },
    { from: 'Sl.Q', to: 'Q' }, { from: 'Sl.Qn', to: 'Qn' },
  ],
}

/** Comparator from NOR gates: G = AB', E = XNOR (q10). */
const cmpNor: Circuit = {
  nodes: [n('A', 'IN', 'A'), n('B', 'IN', 'B'), n('g1', 'NOR'), n('g2', 'NOR'), n('g3', 'NOR'), n('g4', 'NOR'), n('E', 'OUT', 'E'), n('G', 'OUT', 'G')],
  wires: [w('A', 'g1', 0), w('B', 'g1', 1), w('A', 'g2', 0), w('g1', 'g2', 1), w('B', 'g3', 0), w('g1', 'g3', 1), w('g2', 'g4', 0), w('g3', 'g4', 1), w('g3', 'G'), w('g4', 'E')],
}
/** MUX 2×1 from four NAND gates (q13). */
const muxNand: Circuit = {
  nodes: [n('I0', 'IN', 'I0'), n('I1', 'IN', 'I1'), n('S', 'IN', 'S'), n('g1', 'NAND'), n('g2', 'NAND'), n('g3', 'NAND'), n('g4', 'NAND'), n('Y', 'OUT', 'Y')],
  wires: [w('I0', 'g1', 0), w('S', 'g1', 1), w('I0', 'g2', 0), w('g1', 'g2', 1), w('I1', 'g3', 0), w('S', 'g3', 1), w('g2', 'g4', 0), w('g3', 'g4', 1), w('g4', 'Y')],
}

const MACHINE14: Extract<ExamQuestion['a'], { type: 'state-table' }>['machine'] = {
  from: 'equations', stateVars: ['A', 'B', 'C'], inputs: ['X', 'Y'],
  next: { A: "B·X' + C·Y", B: "A'·C + B·Y + C'·X·Y'", C: "A·Y' + B'·C'·X'" },
  out: { Z: "A·X + C'·Y" },
}

const WAVE15 = {
  clk: [0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0] as Array<0 | 1>,
  D: [1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1] as Array<0 | 1>,
}

/** Six-state mod-6 counter of 1s in X; Z = 1 when the count is 2 or 5 (mod 6). Equivalent pairs (s, s+3). */
const next16 = Array.from({ length: 6 }, (_, s) => [s, (s + 1) % 6])
const out16 = Array.from({ length: 6 }, (_, s) => [s % 3 === 2 ? 1 : 0, s % 3 === 2 ? 1 : 0])

/**
 * q17 (Review I3): an up/down counter mod 3 given in words. X = 1 counts up (S0→S1→S2→S0), X = 0 counts down
 * (S0→S2→S1→S0); Z = 1 in S2 only (Moore). Encoding AB: S0 = 00, S1 = 01, S2 = 10; code 11 unused.
 */
export const UPDN3: Extract<ExamQuestion['a'], { type: 'fsm-equations' }>['machine'] = {
  from: 'rows', stateVars: ['A', 'B'], inputs: ['X'], outputs: ['Z'], used: [0, 1, 2],
  next: [[2, 1], [0, 2], [1, 0]], out: [[0, 0], [0, 0], [1, 1]],
}
const T17 = tableOf(UPDN3)
const V17 = varsOf(T17)
const FN17 = Object.fromEntries(designFunctions(T17, 'D').map(f => [f.name, f]))
/** Minimal SOP of a design function, with or without the unused code's don't-cares. */
const sop17 = (name: string, dc = true) => minimizeSOP(V17.length, FN17[name].minterms, dc ? FN17[name].dontCares : [])
const DB17 = formatSOP(sop17('DB'), V17)
export const q17Facts = { DA: formatSOP(sop17('DA'), V17), DB: DB17, Z: formatSOP(sop17('Z'), V17), daLits: literalCount(sop17('DA')), daLitsNoDC: literalCount(sop17('DA', false)) }

const Q = (id: string) => `sw-boss-${id}`
const mk = <T extends ExamQuestion>(q: T) => q

const newQuestions: ExamQuestion[] = [
  // ---------------- topic 1 ----------------
  mk({
    id: Q('q5'), topic: 1,
    prompt: 'מהנדסת המציאה קוד בשם TG, שלא מופיע באף ספר. עבדו לפי הנוסחאות שבהגדרה בלבד. כל מספר עשרוני מומר תחילה לבינארי בן 5 ביטים, ואחר כך לקוד TG.',
    a: {
      type: 'code',
      definition: `קוד TG (מומצא, לא סטנדרטי): לכל מילה b4b3b2b1b0 (b4 הוא ה-MSB) מילת הקוד היא d4d3d2d1d0:\n${ltr('d4 = b4')}\n${ltr('d3 = b3 ⊕ b4')}\n${ltr("d_i = (b_i ⊕ b_(i+1))·b_(i+2) + b_i·b_(i+2)'")}   לכל ${ltr('0 ≤ i ≤ 2')}`,
      encode: dec => encodeTG(toBase(Number(dec), 2).padStart(5, '0')),
      inputs: ['22', '13', '26', '7'],
    },
    b: claim('sw-boss-q5-b', {
      text: 'בתקן IEEE-754 בדיוק יחיד שדה המנטיסה בן 23 ביטים, ולכן למספר נורמלי יש 23 ספרות בינאריות משמעותיות.',
      isTrue: false,
      reasons: [
        'לפני הנקודה הבינארית יש ביט חבוי שהוא תמיד 1 ואינו נשמר, ולכן הספרות המשמעותיות הן 24',
        'הביט החבוי תופס את אחד מ-23 המקומות הנשמרים של המנטיסה, ולכן נשארים רק 22 ביטים משמעותיים ולא 23',
        'ביט הסימן נספר כספרה משמעותית נוספת לצד 23 ביטי המנטיסה, ולכן יש 24 ביטים משמעותיים',
      ],
      correctReason: 0,
      agreesWithVerdict: [1, 2],
      examReason: 'יש ביט חבוי 1 שלא נשמר, ולכן יש 24 ביטים משמעותיים',
      knowledge: 'במנטיסה נשמרים 23 הביטים שאחרי הנקודה, והביט שלפניה (1 במספרים נורמליים) חבוי. בסך הכל 24 ביטים משמעותיים.',
      source: syl(2),
    }),
    c: mcq('sw-boss-q5-c', {
      text: `מהו הערך העשרוני של המילה ${ltr(TWOS)}, כשהיא כתובה בשיטת המשלים ל-2 ברוחב 8 ביטים?`,
      options: [
        signed(-fromBase(complementR(TWOS, 2), 2)), signed(-fromBase(complementR1(TWOS, 2), 2)), signed(fromBase(TWOS, 2)),
        signed(-fromBase(TWOS.slice(1), 2)), signed(fromBase(complementR(TWOS, 2), 2)), signed(-fromBase(TWOS, 2)),
      ],
      correct: 0,
      knowledge: `ביט הסימן 1, ולכן הופכים את כל הביטים ומוסיפים 1: ${complementR(TWOS, 2)} הוא ${fromBase(complementR(TWOS, 2), 2)}, והערך ${signed(-fromBase(complementR(TWOS, 2), 2))}. משלים ל-1 היה נותן ${signed(-fromBase(complementR1(TWOS, 2), 2))}, וגודל וסימן ${signed(-fromBase(TWOS.slice(1), 2))}.`,
      source: syl(2),
    }),
    review: { room: 'sw-2-r8', lesson: 'sw-2-l3' },
  }),
  mk({
    id: Q('q6'), topic: 1,
    prompt: `המילה הבאה כתובה בתקן IEEE-754 בדיוק יחיד (32 ביטים), עם רווחים לשם הקריאה: ${ltr(W6_SHOWN)}. מה המספר העשרוני שהיא מייצגת?`,
    a: { type: 'number', prompt: 'מהו המספר העשרוני?', answer: '-21', check: 'numeric', compute: () => String(decodeIEEE754(W6)) },
    b: claim('sw-boss-q6-b', {
      text: 'בתקן IEEE-754 בדיוק יחיד, ההבדל בין הייצוג של 0.5 לייצוג של 0.25 הוא בשדה המעריך בלבד.',
      isTrue: true,
      reasons: [
        'שני המספרים הם חזקות של 2: אחרי הביט החבוי כל ביטי המנטיסה הם 0, ורק החזקה שונה',
        'במספרים קטנים מ-1 שדה המנטיסה תמיד אפס והערך נקבע מהמעריך בלבד, ולכן גם בין 0.5 ל-0.25 רק המעריך שונה',
        'המנטיסה של 0.5 היא 0.5 והמנטיסה של 0.25 היא 0.25, ולכן שדות המנטיסה נבדלים',
      ],
      correctReason: 0,
      agreesWithVerdict: [1],
      examReason: 'שניהם חזקות של 2: המנטיסה זהה (אפסים), והמעריך שונה ב-1',
      knowledge: `חזקה של 2 היא 1.0 כפול 2 בחזקת ${ltr('e')}, ולכן כל 23 ביטי המנטיסה הם 0. המעריך המוטה הוא ${ltr('e + 127')}: 126 עבור 0.5 ו-125 עבור 0.25.`,
      source: syl(2),
    }),
    c: mcq('sw-boss-q6-c', {
      text: 'מספר חיובי כתוב ב-IEEE-754 בדיוק יחיד, וערך שדה המעריך שלו (בעשרוני) הוא 125. באיזה תחום נמצא ערכו?',
      options: [expRange(125), expRange(126), expRange(124), expRange(127), expRange(123), expRange(128)],
      correct: 0,
      knowledge: `המעריך המוטה 125 מייצג את החזקה ${ltr('125 − 127 = −2')}, והמנטיסה 1.xxx נותנת ערכים מ-0.25 (כולל) עד 0.5 (לא כולל).`,
      source: syl(2),
    }),
    review: { room: 'sw-2-r5', lesson: 'sw-2-l2' },
  }),
  mk({
    id: Q('q7'), topic: 1,
    prompt: `מחשבים ${ltr('(5314)₈ − (2756)₈')} בשיטת המשלים ל-8: מחברים למינואנד את המשלים ל-8 של המחסר, ומתעלמים מהנשא היוצא. כתבו את התוצאה בבסיס 8.`,
    a: {
      type: 'number', prompt: 'מהי התוצאה בבסיס 8 (4 ספרות)?', answer: SUB8, check: 'exact',
      compute: () => toBase((fromBase('5314', 8) + fromBase(complementR('2756', 8), 8)) % 8 ** 4, 8).padStart(4, '0'),
    },
    b: claim('sw-boss-q7-b', {
      text: 'ביט זוגיות זוגית שנוסף למילה מאפשר למקלט לתקן שגיאה של ביט יחיד שהתהפך בשידור.',
      isTrue: false,
      reasons: [
        'ביט הזוגיות מגלה שמספר האחדות השתנה, אך לא מצביע על המקום שבו הביט התהפך',
        'ביט הזוגיות מסמן את מקום השגיאה, כי הוא נקבע לפי מיקום האחדות במילה',
        'ביט זוגיות זוגית לא מגלה בכלל היפוך של ביט יחיד, כי היפוך אחד משאיר את מספר האחדות זוגי, ולכן אין מה לתקן',
      ],
      correctReason: 0,
      agreesWithVerdict: [2],
      examReason: 'הזוגיות מגלה שגיאה בודדת אך לא מאתרת את הביט שהתהפך',
      knowledge: 'ביט זוגיות מגלה שגיאה במספר אי-זוגי של ביטים, אך כל אחד מהביטים יכול להיות הפגוע, ולכן אי אפשר לתקן. תיקון דורש קוד כמו Hamming.',
      source: syl(2),
    }),
    c: mcq('sw-boss-q7-c', {
      text: `ברצף קוד גריי בן 4 ביטים, לפי סדר הערכים ${ltr('0, 1, 2, …')} של המספרים הבינאריים, מהי המילה שבאה מיד אחרי ${ltr('1101')}?`,
      options: [GRAY_NEXT, toBase(parseInt('1101', 2) + 1, 2), toGray(toBase(fromBase(fromGray('1101'), 2) - 1, 2).padStart(4, '0')), toBase(fromBase(fromGray('1101'), 2) + 1, 2), fromGray('1101'), '0101'],
      correct: 0,
      knowledge: `ממירים לבינארי: 1101 הוא ${fromGray('1101')} (ערך ${fromBase(fromGray('1101'), 2)}). העוקב הוא ערך ${fromBase(fromGray('1101'), 2) + 1}, וקוד גריי שלו ${GRAY_NEXT}. בגריי כל מעבר משנה ביט אחד.`,
      source: syl(2),
    }),
    review: { room: 'sw-1-r8', lesson: 'sw-1-l3' },
  }),
  // ---------------- topic 2 ----------------
  mk({
    id: Q('q8'), topic: 2,
    prompt: `מצאו כיסוי מינימלי למפה של הפונקציה ${ltr('F(A,B,C,D)')}. התאים המסומנים X הם Don't Care.`,
    a: { type: 'kmap', nVars: 4, minterms: [2, 3, 6, 7, 8, 10, 13, 15], dontCares: [0, 4, 11] },
    b: claim('sw-boss-q8-b', {
      text: 'לכל פונקציה בוליאנית יש ביטוי SOP מינימלי אחד ויחיד.',
      isTrue: false,
      reasons: [
        'בחלק מהפונקציות יש כמה כיסויים שונים באותו מספר איברים ובאותו מספר ליטרלים',
        'הביטוי המינימלי נקבע לפי הצורה הקנונית של הפונקציה, ולכן הוא תמיד אחד',
        "רק תאי Don't Care יוצרים כמה ביטויים מינימליים, כי לכל אחד מהם בוחרים 0 או 1; בלעדיהם הביטוי המינימלי תמיד יחיד",
      ],
      correctReason: 0,
      agreesWithVerdict: [2],
      examReason: 'בכיסוי מעגלי אפשר לבחור באיזה Prime Implicants לכסות, ולכן יש כמה מינימליים',
      knowledge: 'לעיתים כמה כיסויים שונים של אותה פונקציה נותנים אותו מספר איברים ואותו מספר ליטרלים, למשל כשה-Prime Implicants יוצרים מעגל.',
      source: syl(5),
    }),
    c: mcq('sw-boss-q8-c', {
      text: `מהי המשוואה של נשא היציאה ${ltr('Cout')} במחבר מלא עם הכניסות A, B ו-Cin?`,
      options: [ltr('AB + Cin·(A ⊕ B)'), ltr('AB + Cin'), ltr('A ⊕ B ⊕ Cin'), ltr('A + B + Cin'), ltr('AB·Cin'), ltr('AB + (A ⊕ B)')],
      correct: 0,
      knowledge: `נשא יוצא נוצר כששני הביטים הם 1, או כשהם שונים ויש נשא נכנס: ${ltr('Cout = AB + Cin·(A ⊕ B)')}.`,
      source: syl(4),
    }),
    review: { room: 'sw-4-r5', lesson: 'sw-4-l2' },
  }),
  mk({
    id: Q('q9'), topic: 2,
    prompt: `מחבר/מחסר של 6 ביטים: לפני כל FA יש שער ${ltr('XOR (30 ns)')} שהופך את ${ltr('B_i')} כש-${ltr('M = 1')}, ו-M נכנס גם כנשא של ה-FA הראשון. כל FA הוא 80 ns מכל כניסה לכל יציאה, ו-M היא כניסה אידיאלית ללא השהיה. שער XOR נוסף מחשב ${ltr('V = C₆ ⊕ C₅')} (גלישה). חשבו את ה-TPD ביציאה V.`,
    a: { type: 'delay', circuit: addSub(6), askAt: 'V', answer: TPD_V6 },
    b: claim('sw-boss-q9-b', {
      text: 'במחבר/מחסר ripple-carry מהסוג שבסעיף א׳, הכפלת מספר הביטים מ-4 ל-8 מכפילה בדיוק פי 2 את ה-TPD של הנשא היוצא C.',
      isTrue: false,
      reasons: [
        'ה-XOR שלפני ה-FA הראשון מוסיף השהיה קבועה אחת, ורק השהיות ה-FA גדלות פי 2',
        'בנשא ripple כל ביט מוסיף השהיה, ולכן ההשהיה גדלה פי 2 בכל הכפלת ביטים',
        'במחבר ripple-carry הנשא מחושב במקביל בכל הביטים, ולכן ה-TPD לא תלוי במספר הביטים',
      ],
      correctReason: 0,
      agreesWithVerdict: [2],
      examReason: 'יש השהיית XOR קבועה בתחילה; רק חלק ה-FA גדל פי 2',
      knowledge: `${ltr(`${TPD_C(4)} ns`)} עבור 4 ביטים ו-${ltr(`${TPD_C(8)} ns`)} עבור 8: ${ltr(`${XOR_NS} + n·${FA_NS}`)}. הקבוע ${ltr(String(XOR_NS))} אינו מוכפל.`,
      source: syl(4),
    }),
    c: mcq('sw-boss-q9-c', {
      text: `נתונה הפונקציה ${ltr('F(A,B,C) = Σ(1, 3, 5, 6)')} עם Don't Care בצירוף ${ltr('7')}. מהו הביטוי SOP המינימלי שלה?`,
      options: [ltr('C + AB'), ltr("C + ABC'"), ltr("C + A'B"), ltr('A + C'), ltr('B + C'), ltr("AB + A'C")],
      correct: 0,
      knowledge: `עם 7 כ-Don't Care אפשר לקבץ את 1, 3, 5, 7 ל-${ltr('C')}, ואת 6 ו-7 ל-${ltr('AB')}. הביטוי ${ltr('C + AB')}.`,
      source: syl(5),
    }),
    review: { room: 'sw-5-r8', lesson: 'sw-5-l1' },
  }),
  mk({
    id: Q('q10'), topic: 2,
    prompt: `ממשו משווה של שני ביטים בודדים A ו-B באמצעות שערי NOR בלבד, עם מספר שערים מינימלי. היציאה G שווה 1 כאשר ${ltr('A > B')}, והיציאה E שווה 1 כאשר ${ltr('A = B')}.`,
    a: {
      type: 'circuit', optimalGates: 4, allowed: ['NOR'], reference: cmpNor,
      spec: { inputs: ['A', 'B'], outputs: ['E', 'G'], rows: rowsOf(2, [([a, b]) => (a === b ? 1 : 0), ([a, b]) => (a && !b ? 1 : 0)]) },
    },
    aNeedsOptimal: true,
    b: claim('sw-boss-q10-b', {
      text: 'אפשר לבנות מחבר מלא משני חצאי מחברים ושער OR אחד.',
      isTrue: true,
      reasons: [
        'החצי הראשון מחבר את A ו-B, השני מחבר את הסכום החלקי עם Cin, והנשא היוצא הוא OR של שני הנשאים',
        'שני חצאי המחברים מחוברים בטור, והנשא של השני הוא הנשא הסופי, בלי שער נוסף',
        'השני מחבר את Cin עם הנשא של הראשון, וה-OR מאחד את שני הסכומים החלקיים לסכום',
      ],
      correctReason: 0,
      agreesWithVerdict: [2],
      examReason: 'חצי מחבר על A,B; חצי מחבר על הסכום ו-Cin; OR בין הנשאים',
      knowledge: `חצי מחבר: ${ltr('S = X ⊕ Y, C = XY')}. שניים כאלה נותנים ${ltr('S = A ⊕ B ⊕ Cin')}, ושני הנשאים אף פעם לא 1 יחד, ולכן OR מספיק.`,
      source: syl(4),
    }),
    c: mcq('sw-boss-q10-c', {
      text: `מחסרים בשיטת המשלים ל-2 ברוחב 4 ביטים: ${ltr('1010 − 0100')}, כלומר מחשבים ${ltr('1010 + 1011 + 1')}. מה התוצאה (4 ביטים) והאם יש גלישה?`,
      options: [
        `${SUB.sum}, יש גלישה`, `${SUB.sum}, אין גלישה, כי נוצר נשא יוצא`, `${SUB.sum}, אין גלישה, כי חיסור לא יכול לגלוש`,
        '1110, אין גלישה', '1001, יש גלישה', '1010, אין גלישה',
      ],
      correct: 0,
      knowledge: `${ltr('1010 + 1011 + 1 = 1 0110')}: התוצאה ${SUB.sum}, הנשא היוצא ${SUB.cout} והנשא לביט העליון ${SUB.cIntoMsb}, ולכן ${ltr(`V = C₄ ⊕ C₃ = ${SUB.cout ^ SUB.cIntoMsb}`)}. שלילי פחות חיובי נתן חיובי.`,
      source: syl(2),
    }),
    review: { room: 'sw-3-r6', lesson: 'sw-3-l3' },
  }),
  // ---------------- topic 3 ----------------
  mk({
    id: Q('q11'), topic: 3,
    prompt: `רכיב צירופי מקבל שני מספרים ללא סימן בני 3 ביטים, X ו-Y, ומוציא את מכפלתם ${ltr('X · Y')}, בלי קלט נוסף. הוא ממומש ב-ROM שלם, כך שכל צירוף כניסות הוא כתובת, ורוחב המילה הוא המינימלי הדרוש למכפלה הגדולה ביותר. כמה ביטים יש ב-ROM?`,
    a: { type: 'number', prompt: 'מספר הביטים ב-ROM', answer: '384', check: 'numeric', compute: () => String(romBits(6, toBase(7 * 7, 2).length)) },
    b: claim('sw-boss-q11-b', {
      text: 'ברכיב צירופי שממומש ב-ROM שלם, הוספת כניסה אחת מוסיפה לזיכרון מספר ביטים השווה למספר היציאות בלבד.',
      isTrue: false,
      reasons: [
        'כל כניסה נוספת מכפילה את מספר הכתובות, ולכן הגודל גדל פי 2',
        'הכניסה הנוספת מוסיפה כתובת אחת למילים הקיימות, ולכן נוספת מילה אחת',
        'רק מספר היציאות קובע את רוחב המילה, ולכן הכניסות אינן משפיעות על הגודל',
      ],
      correctReason: 0,
      agreesWithVerdict: [2],
      examReason: 'כל כניסה נוספת מכפילה את מספר הכתובות, ולכן הגודל מוכפל',
      knowledge: `ROM שלם עם n כניסות ו-m יציאות מכיל ${ltr('2ⁿ · m')} ביטים. כניסה נוספת מכפילה את ${ltr('2ⁿ')}.`,
      source: syl(11),
    }),
    c: mcq('sw-boss-q11-c', {
      text: `רכיב צירופי עם 8 כניסות ו-3 יציאות ממומש פעם ב-ROM שלם ופעם ב-PLA, שבו 9 איברי מכפלה מספיקים לכל שלוש היציאות יחד. איזו קביעה נכונה לגבי גודל שני המימושים?`,
      options: [
        `ב-ROM שמורים ${romBits(8, 3)} ביטים, ואילו ה-PLA מממש רק 9 איברי מכפלה במקום ${2 ** 8} כתובות`, `ב-ROM שמורים ${8 * 3} ביטים, כי מכפילים את מספר הכניסות במספר היציאות`,
        `שני המימושים דורשים ${2 ** 8} שורות, כי מספר השורות נקבע לפי מספר הכניסות`, `ב-PLA חייבים ${2 ** 8} איברי מכפלה, כמספר הכתובות ב-ROM`,
        `ב-ROM שמורים ${romBits(8, 3)} ביטים, וה-PLA גדול ממנו כי הוא מכיל גם מערך OR`, `ב-ROM שמורים ${2 ** 8} ביטים, כי כל כתובת שומרת ביט יחיד`,
      ],
      correct: 0,
      knowledge: `ב-ROM שלם יש ${ltr('2⁸')} כתובות של 3 ביטים: ${romBits(8, 3)} ביטים, בלי קשר לפונקציה. ב-PLA מספר שורות ה-AND הוא מספר איברי המכפלה שבשימוש, כאן 9.`,
      source: syl(11),
    }),
    review: { room: 'sw-5-r7', lesson: 'sw-5-l3' },
  }),
  mk({
    id: Q('q12'), topic: 3,
    prompt: `PLA מממש שתי יציאות: ${ltr('F1(A,B,C) = Σ(2, 3, 5, 7)')} ו-${ltr('F2(A,B,C) = Σ(2, 3, 4, 6)')}. אפשר לשתף איבר מכפלה בין היציאות. כמה איברי מכפלה (שורות במערך ה-AND) דרושים לכל הפחות?`,
    a: {
      type: 'number', prompt: 'מספר איברי המכפלה המינימלי', answer: '3', check: 'numeric',
      compute: () => String(new Set([...minimizeSOP(3, [2, 3, 5, 7]), ...minimizeSOP(3, [2, 3, 4, 6])].map(t => formatSOP([t], ['A', 'B', 'C']))).size),
    },
    b: claim('sw-boss-q12-b', {
      text: `מימוש פונקציה של 3 משתנים במפענח ${ltr('3→8')} ושער OR מחייב לחבר לשער ה-OR את כל 8 יציאות המפענח.`,
      isTrue: false,
      reasons: [
        'שער ה-OR מחובר רק ליציאות המפענח שמתאימות למינטרמים שבהם הפונקציה שווה 1',
        'רק יציאות הצירופים שבהם הפונקציה היא 0 נכנסות לשער ה-OR, וזה כבר נותן את F בלי מהפך, ולכן לא כל 8 היציאות נכנסות',
        'יציאות המפענח שמתאימות לאפסים של הפונקציה מחוברות דרך מהפכים, ולכן גם הן נכנסות',
      ],
      correctReason: 0,
      agreesWithVerdict: [1],
      examReason: 'ה-OR מחובר רק ליציאות של מינטרמים שבהם הפונקציה היא 1',
      knowledge: 'כל יציאה של המפענח היא מינטרם אחד. הפונקציה היא OR של המינטרמים שלה בלבד, ולכן שאר היציאות נשארות לא מחוברות.',
      source: syl(4),
    }),
    c: mcq('sw-boss-q12-c', {
      text: `מממשים את ${ltr(`F(A,B,C,D) = Σ(${MUX_MINTERMS.join(', ')})`)} במרבב ${ltr('8×1')}. המשתנים A, B ו-C בקווי הבחירה (A הוא ה-MSB), ו-D בכניסות הנתונים לפי הצורך. מהם ערכי כניסות הנתונים ${ltr('I0 … I7')} לפי הסדר?`,
      options: [
        dataText(MUX_DATA), dataText(swapD(MUX_DATA)), dataText(MUX_DATA.map((x, i) => (i === 2 ? 'D' : x))),
        dataText(MUX_DATA.map((x, i) => (i === 3 ? '0' : i === 4 ? '1' : x))), dataText(MUX_DATA.map((x, i) => (i === 6 ? "D'" : x))), dataText([...MUX_DATA].reverse()),
      ],
      correct: 0,
      knowledge: `לכל צירוף של A,B,C מסתכלים על שני המינטרמים שנבדלים ב-D: שניהם 1 נותן 1, שניהם 0 נותן 0, רק זה שבו ${ltr('D = 1')} נותן D, ורק זה שבו ${ltr('D = 0')} נותן ${ltr("D'")}.`,
      source: syl(4),
    }),
    review: { room: 'sw-5-r7', lesson: 'sw-5-l3' },
  }),
  mk({
    id: Q('q13'), topic: 3,
    prompt: `ממשו מרבב ${ltr('2×1')} (כניסות נתונים I0 ו-I1, קו בחירה S, יציאה Y; כש-${ltr('S = 0')} היציאה היא I0, וכש-${ltr('S = 1')} היא I1) באמצעות שערי NAND בלבד, עם מספר שערים מינימלי.`,
    a: {
      type: 'circuit', optimalGates: 4, allowed: ['NAND'], reference: muxNand,
      spec: { inputs: ['I0', 'I1', 'S'], outputs: ['Y'], rows: rowsOf(3, [([i0, i1, s]) => (s ? i1 : i0)]) },
    },
    aNeedsOptimal: true,
    b: claim('sw-boss-q13-b', {
      text: 'ב-PLA אפשר לשתף איבר מכפלה אחד בין כמה יציאות של אותו רכיב.',
      isTrue: true,
      reasons: [
        'מערך ה-AND משותף לכל היציאות, ומערך ה-OR של כל יציאה בוחר אילו איברי מכפלה להכניס אליה',
        'כל יציאה ב-PLA מקבלת מערך AND משלה, ולכן איבר מכפלה שייך ליציאה אחת',
        'כל יציאה מקבלת עותק משלה של כל איברי המכפלה, ולכן אפשר לחבר איבר לכמה יציאות',
      ],
      correctReason: 0,
      agreesWithVerdict: [2],
      examReason: 'מערך ה-AND משותף, ולכל יציאה מערך OR שבוחר את איברי המכפלה שלה',
      knowledge: 'PLA בנוי ממערך AND ומערך OR שניתנים לתכנות. איבר מכפלה שנוצר פעם אחת במערך ה-AND יכול להיכנס לכמה שערי OR.',
      source: syl(11),
    }),
    c: mcq('sw-boss-q13-c', {
      text: `ROM בעל 3 קווי כתובת ${ltr('A, B, C')} (A הוא ה-MSB) ויציאה אחת מממש את ${ltr("F = AB + C'")}. באילו כתובות (בעשרוני) שמור הערך 1?`,
      options: [
        addrText(ROM_F), addrText(ROM_F.filter(a => a !== 4)), addrText([1, 3, 5, 6, 7]), addrText([0, 2, 4, 6]), addrText([6, 7]), addrText([1, 3, 5]),
      ],
      correct: 0,
      knowledge: `בכל כתובת שמור הערך של F עבור צירוף הכניסות שלה. ${ltr("C' = 1")} בכתובות הזוגיות 0, 2, 4, 6, ו-${ltr('AB = 1')} בכתובות 6 ו-7.`,
      source: syl(11),
    }),
    review: { room: 'sw-5-r2', lesson: 'sw-5-l3' },
  }),
  // ---------------- topic 4 ----------------
  mk({
    id: Q('q14'), topic: 4,
    prompt: `מעגל סדרתי בנוי משלושה דלגלגי D בשם A, B ו-C, שתי כניסות X ו-Y ויציאה Z, לפי המשוואות שלמטה. קוד מצב נקרא ABC, וצירוף כניסה נקרא XY. מלאו את המצב הבא ואת Z רק במצבים 011 ו-101, בכל ארבעת צירופי הכניסה.`,
    a: { type: 'state-table', machine: MACHINE14, show: 'equations', fill: 'both', rows: [3, 5] },
    b: claim('sw-boss-q14-b', {
      text: 'המערכת הסדרתית שבסעיף א׳ היא מכונת Mealy.',
      isTrue: true,
      reasons: [
        'משוואת היציאה Z כוללת את הכניסות X ו-Y, ולא רק את משתני המצב',
        'הכניסות X ו-Y מופיעות במשוואות המצב הבא, וכל מכונה שבה הכניסה משפיעה על המעבר היא Mealy',
        'היציאה Z נקבעת מהמצב הבא ולא מהמצב הנוכחי',
      ],
      correctReason: 0,
      agreesWithVerdict: [1],
      examReason: 'היציאה Z תלויה גם בכניסות, לא רק בערכי הדלגלגים',
      knowledge: `במכונת Moore היציאה תלויה במצב בלבד, ובמכונת Mealy גם בכניסה. כאן ${ltr("Z = A·X + C'·Y")} כוללת כניסות.`,
      source: syl(9),
    }),
    c: {
      ...mcq('sw-boss-q14-c', {
        text: `במעגל שלוש כניסות A, B ו-E, ארבעה שערי NAND ושתי יציאות, Q ו-${ltr("Q'")}. בדקו מה קורה ליציאה כש-E משתנה וכש-A ו-B משתנות, וקבעו איזה רכיב זיכרון המעגל מממש.`,
        options: ['SR Latch עם Enable, פעיל ברמה גבוהה של E', 'SR Latch עם Enable, פעיל ברמה נמוכה של E', 'D Latch פעיל ברמה גבוהה של E', 'JK Flip-Flop שמגיב לקצה עולה של E', 'SR Flip-Flop מסוג אדון-עבד', 'T Latch פעיל ברמה גבוהה של E'],
        correct: 0,
        knowledge: `כש-${ltr('E = 0')} שני שערי הכניסה נותנים 1 והנעילה שומרת. כש-${ltr('E = 1')}: ${ltr('A = 1')} מדליק את Q, ${ltr('B = 1')} מכבה אותו, ו-${ltr('A = B = 1')} אסור. שתי כניסות בלתי תלויות הן סימן ל-SR ולא ל-D.`,
        source: syl(9),
      }),
      figure: srNandFigure,
    },
    review: {
      room: 'sw-7-r1', lesson: 'sw-7-l2',
      b: { lesson: 'sw-7-l1', room: 'sw-7-r3' },
      c: { room: 'sw-6-r8', lesson: 'sw-6-l2' },
    },
  }),
  mk({
    id: Q('q15'), topic: 4,
    prompt: `D Latch שקוף כל עוד השעון ${ltr('(Enable)')} הוא 1, ו-${ltr('Q = 0')} לפני העמודה הראשונה. ציירו את Q בכל עמודה.`,
    a: { type: 'waveform', kind: 'latch-D', clk: WAVE15.clk, inputs: { D: WAVE15.D }, q0: 0 },
    b: claim('sw-boss-q15-b', {
      text: 'אם מחליפים את ה-D Latch ב-D Flip-Flop רגיש לקצה עולה, ומזינים אותם באותו שעון ובאותה כניסה D כמו בסעיף א׳, מתקבלת אותה צורת גל ב-Q.',
      isTrue: false,
      reasons: [
        'ה-Latch שקוף כל זמן שהשעון 1 ולכן שינוי של D באמצע הפולס עובר ל-Q, ואילו ה-Flip-Flop דוגם רק בקצה',
        'שניהם דוגמים את D ברגע שהשעון משתנה, ולכן Q זהה',
        'ה-Flip-Flop דוגם את D בקצה העולה וה-Latch דוגם אותו בקצה היורד, ולכן ה-Q של השניים מוזז בחצי מחזור בכל עמודה',
      ],
      correctReason: 0,
      agreesWithVerdict: [2],
      examReason: 'Latch שקוף בזמן השעון 1, ו-Flip-Flop דוגם רק בקצה עולה',
      knowledge: `Latch רגיש לרמה: כל זמן ש-${ltr('Enable = 1')} היציאה עוקבת אחרי D. Flip-Flop מגיב רק ברגע הקצה ושומר את הערך עד הקצה הבא.`,
      source: syl(9),
    }),
    c: mcq('sw-boss-q15-c', {
      text: `לדלגלג T רגיש לקצה עולה מחובר ${ltr('T = 1')} קבוע, ושעון בתדר ${ltr('f')}. מהו התדר של Q?`,
      options: [ltr('f / 2'), ltr('f'), ltr('2f'), ltr('f / 4'), 'Q קבוע ואין לו תדר', ltr('f / 3')],
      correct: 0,
      knowledge: `כש-${ltr('T = 1')} היציאה מתהפכת בכל קצה עולה, ולכן Q משלים מחזור (0 ואז 1) בכל שני מחזורי שעון: חצי מהתדר.`,
      source: syl(9),
    }),
    review: {
      room: 'sw-6-r3', lesson: 'sw-6-l3',
      a: { room: 'sw-6-r3', lesson: 'sw-6-l2' },
      b: { room: 'sw-6-r4', lesson: 'sw-6-l3' },
      c: { room: 'sw-6-r6', lesson: 'sw-6-l3' },
    },
  }),
  mk({
    id: Q('q16'), topic: 4,
    prompt: 'בטבלה מכונה סינכרונית עם 6 מצבים, כניסה X ויציאה Z. קבצו יחד את כל המצבים השקולים.',
    a: {
      type: 'state-reduce', show: 'table',
      machine: { from: 'rows', stateVars: ['A', 'B', 'C'], inputs: ['X'], outputs: ['Z'], used: [0, 1, 2, 3, 4, 5], next: next16, out: out16 },
    },
    b: claim('sw-boss-q16-b', {
      text: 'אפשר לממש את המכונה שבסעיף א׳ בדלגלג אחד בלבד, בלי לשנות את היציאה Z לאף רצף כניסות.',
      isTrue: false,
      reasons: [
        'אחרי איחוד המצבים השקולים נשארים 3 מצבים, ודלגלג אחד מקודד שני מצבים בלבד',
        'לכל מכונה בעלת כניסה אחת מספיק דלגלג אחד, כי הכניסה בוחרת את המצב הבא',
        'בלי לבדוק שקילות כל מצב צריך דלגלג משלו, ולכן דרושים 6 דלגלגים',
      ],
      correctReason: 0,
      agreesWithVerdict: [2],
      examReason: 'אחרי איחוד שקולים נשארים 3 מצבים; דלגלג אחד מקודד 2 בלבד',
      knowledge: `קודם מאחדים מצבים שקולים: כאן נשארות שלוש קבוצות. k דלגלגים נותנים ${ltr('2ᵏ')} קודים, ולכן 3 מצבים דורשים 2 דלגלגים.`,
      source: syl(10),
    }),
    c: {
      ...mcq('sw-boss-q16-c', {
        text: 'בשרטוט שני רכיבי זיכרון בטור ושעון משותף C. איזה רכיב מתואר?',
        options: ['D Flip-Flop משני Latches בטור, רגיש לקצה עולה', 'D Latch רגיש לרמה גבוהה', 'D Flip-Flop משני Latches בטור, רגיש לקצה יורד', 'JK Flip-Flop רגיש לקצה עולה', 'SR Latch רגיש לרמה נמוכה', 'D Latch רגיש לרמה נמוכה'],
        correct: 0,
        knowledge: `השעון נכנס ל-Master שקוף ב-0 ול-Slave שקוף ב-1. כש-${ltr('C = 0')} ה-Master עוקב אחרי D וה-Slave נעול; כש-C עולה ל-1 ה-Master ננעל וה-Slave מעביר את הערך ל-Q. Q משתנה רק בקצה עולה.`,
        source: syl(9),
      }),
      figure: masterSlaveFigure,
    },
    review: {
      room: 'sw-8-r2', lesson: 'sw-8-l3',
      a: { room: 'sw-8-r9', lesson: 'sw-8-l3' },
      b: { room: 'sw-7-r8', lesson: 'sw-7-l2' },
      c: { room: 'sw-6-r9', lesson: 'sw-6-l3' },
    },
  }),
  mk({
    id: Q('q17'), topic: 4,
    prompt: `מתכננים מונה מעגלי של שלושה מצבים S0, S1 ו-S2 עם כניסה X ושני דלגלגי D בשם A ו-B. בכל קצה שעון: אם ${ltr('X = 1')} המונה מתקדם (S0 ל-S1, S1 ל-S2, S2 ל-S0), ואם ${ltr('X = 0')} הוא חוזר צעד אחורה (S0 ל-S2, S2 ל-S1, S1 ל-S0). היציאה Z שווה 1 רק כשהמונה במצב S2 (מכונת Moore). הקידוד ${ltr('AB')}: ${ltr('S0 = 00')}, ${ltr('S1 = 01')}, ${ltr('S2 = 10')}, והקוד 11 אינו בשימוש. כתבו משוואות SOP מינימליות ל-DA, ל-DB ול-Z.`,
    a: { type: 'fsm-equations', show: 'none', machine: UPDN3, ff: 'D' },
    aNeedsOptimal: true,
    b: claim('sw-boss-q17-b', {
      text: `אם כותבים 0 בשורות של הקוד 11 במקום Don't Care, המשוואה המינימלית של DA במונה שבסעיף א׳ נשארת באותו מספר ליטרלים.`,
      isTrue: q17Facts.daLits === q17Facts.daLitsNoDC,
      reasons: [
        `בלי Don't Care בשורה 111 האיבר של השורה 011 כבר לא מתרחב ל-${ltr('BX')}, ולכן צריך ליטרל נוסף`,
        `כל שורה של קוד שאינו בשימוש חוסכת תמיד בדיוק ליטרל אחד בכל משוואה, ולכן בלי שתי השורות האלה DA מתארכת בשני ליטרלים`,
        "שורות של קוד שאינו בשימוש נכנסות רק למפת היציאה Z ולא למפות של משוואות ה-D, ולכן DA לא משתנה בכלל",
      ],
      correctReason: 0,
      agreesWithVerdict: [1],
      examReason: `בלי Don't Care האיבר של 011 לא מתרחב ל-BX, ונוסף ליטרל`,
      knowledge: `עם Don't Care: ${ltr(`DA = ${q17Facts.DA}`)} (${q17Facts.daLits} ליטרלים). בלעדיו: ${ltr(formatSOP(sop17('DA', false), V17))}, עם ${q17Facts.daLitsNoDC} ליטרלים. השורה 111 מאפשרת לצרף את 011 לזוג.`,
      source: syl(10),
    }),
    c: mcq('sw-boss-q17-c', {
      text: 'מהי משוואת ה-SOP המינימלית של DB במונה שבסעיף א׳ (הקוד 11 הוא Don\'t Care)?',
      options: [ltr(DB17), ltr("A'X + AX'"), ltr("B'X + AX'"), ltr(q17Facts.DA), ltr("AX + A'B'X"), ltr("BX' + A'B'X")],
      correct: 0,
      knowledge: `B עובר ל-1 רק במעבר ל-S1: מ-S0 עם ${ltr('X = 1')} (השורה 001) ומ-S2 עם ${ltr('X = 0')} (השורה 100). עם Don't Care בשורה 110, השורה 100 מתרחבת ל-${ltr("AX'")}.`,
      source: syl(10),
    }),
    review: { lesson: 'sw-8-l1', room: 'sw-8-r5', b: { room: 'sw-8-r6', lesson: 'sw-8-l1' } },
  }),
]

/** The exam shows part ב's reasons in a seeded shuffled order (exam.reasonOrder), so source order does not matter. */
export const bossBank: ExamQuestion[] = [...sampleBank, ...newQuestions]
