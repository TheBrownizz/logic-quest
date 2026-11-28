import type { MachineSpec, Room } from '../types'
import { reduceStates } from '../../logic/fsm'
import { tableOf } from '../../ui/lab/seqLogic'
import { ltr } from './helpers'

/** Machines of stage 7, shared by its rooms, cards and lessons. States are S<code>; the first variable is the MSB. */

/** Moore, three used states of two variables: Z = 1 only in S2. */
export const MOORE3: MachineSpec = {
  from: 'rows', stateVars: ['A', 'B'], inputs: ['X'], outputs: ['Z'],
  next: [[0, 1], [2, 1], [0, 2], [0, 0]], out: [[0, 0], [0, 0], [1, 1], [0, 0]], used: [0, 1, 2],
}
/** Mealy: Z = 1 when the input is 1 right after a 0 (the pattern "01"). S1 = the last input was 0. */
export const MEALY01: MachineSpec = { from: 'rows', stateVars: ['A'], inputs: ['X'], outputs: ['Z'], next: [[1, 0], [1, 0]], out: [[0, 0], [0, 1]] }
/** Moore parity: A remembers whether the number of 1s so far is odd; Z = A. */
export const PARITY: MachineSpec = { from: 'rows', stateVars: ['A'], inputs: ['X'], outputs: ['Z'], next: [[0, 1], [1, 0]], out: [[0, 0], [1, 1]] }
/** Exam style: three state variables, rows 010 and 101 only. */
export const EQ3: MachineSpec = {
  from: 'equations', stateVars: ['A', 'B', 'C'], inputs: ['X'],
  next: { A: "BC' + X", B: 'A ⊕ C', C: "A'X + B" }, out: { Z: "AB'C + X" },
}
/** Five states in three bits; S3 and S4 are equivalent, so four states remain. */
export const FIVE: MachineSpec = {
  from: 'rows', stateVars: ['A', 'B', 'C'], inputs: ['X'], outputs: ['Z'],
  next: [[1, 2], [2, 0], [1, 3], [4, 0], [3, 0], [0, 0], [0, 0], [0, 0]],
  out: [[0, 0], [1, 1], [0, 0], [1, 1], [1, 1], [0, 0], [0, 0], [0, 0]], used: [0, 1, 2, 3, 4],
}
/** Four states that reduce to two: {S0,S2} and {S1,S3}. */
export const FOUR: MachineSpec = {
  from: 'rows', stateVars: ['A', 'B'], inputs: ['X'], outputs: ['Z'],
  next: [[1, 0], [2, 0], [3, 2], [0, 2]], out: [[0, 0], [1, 1], [0, 0], [1, 1]],
}
/** Six states that reduce to three: {S0,S3}, {S1,S4}, {S2,S5}. */
export const SIX: MachineSpec = {
  from: 'rows', stateVars: ['A', 'B', 'C'], inputs: ['X'], outputs: ['Z'],
  next: [[1, 2], [2, 0], [0, 1], [4, 5], [5, 3], [3, 4], [0, 0], [0, 0]],
  out: [[0, 0], [1, 1], [0, 0], [0, 0], [1, 1], [0, 0], [0, 0], [0, 0]], used: [0, 1, 2, 3, 4, 5],
}

/**
 * Runs the machine from state 0 on `inputs`. `states` are the states visited (starting with S0); `outs` has one
 * output per step: Moore, the output of the state entered (the StateWalker convention); Mealy, the output of
 * the arrow taken.
 */
export function simulateMachine(spec: MachineSpec, inputs: number[], kind: 'moore' | 'mealy'): { states: number[]; outs: number[] } {
  const t = tableOf(spec)
  const nIn = 1 << t.inputs.length
  let s = 0
  const states = [s], outs: number[] = []
  for (const x of inputs) {
    const row = t.rows[s * nIn + x]
    outs.push(kind === 'moore' ? t.rows[row.next! * nIn].out! : row.out!)
    s = row.next!
    states.push(s)
  }
  return { states, outs }
}

/** The fewest flip-flops that can hold the states of the reduced machine: ceil(log2(number of classes)), at least 1. */
export function minFlipFlops(m: MachineSpec): number {
  const k = reduceStates(tableOf(m)).length
  return Math.max(1, Math.ceil(Math.log2(k)))
}
/** Number of equivalence classes of the machine's used states. */
export const classCount = (m: MachineSpec): number => reduceStates(tableOf(m)).length

/**
 * Stage 7 rooms. sw-7-r1 is a sample that tests/e2e/seq.spec.ts solves: keep its id, puzzle and place.
 */
export const stage7Rooms: Room[] = [
  {
    id: 'sw-7-r1', title: 'ממשוואות לטבלה',
    intro: 'למכונה שני משתני מצב, A ו-B, כניסה X ויציאה Y. מלאו את המצב הבא ואת היציאה בכל שורה, לפי המשוואות.',
    puzzle: {
      type: 'state-table', show: 'equations',
      machine: { from: 'equations', stateVars: ['A', 'B'], inputs: ['X'], next: { A: "B'X + AB", B: "A'X + BX'" }, out: { Y: 'AX' } },
    },
    hints: [
      { text: 'בכל שורה הציבו את ערכי A, B ו-X של השורה בכל משוואה.' },
      { text: 'A הוא ה-MSB של המצב, ו-X משתנה בין שתי השורות של אותו מצב.' },
    ],
  },
  {
    id: 'sw-7-r2', title: 'מדיאגרמת Moore לטבלה',
    intro: 'זו מכונת Moore: היציאה Z כתובה בתוך כל מצב, אחרי הלוכסן. הקוד של המצב הוא AB. קראו מהחצים לאן עוברים בכל כניסה, ומלאו את הטבלה. קוד 11 לא בשימוש.',
    puzzle: { type: 'state-table', show: 'diagram', machine: MOORE3 },
    hints: [
      { text: 'לכל מצב יש שני חצים היוצאים ממנו, אחד לכל ערך של X. התווית על החץ היא ערך X.' },
      { text: 'היציאה של שורה היא היציאה של המצב הנוכחי, זו שכתובה בתוך העיגול.' },
    ],
  },
  {
    id: 'sw-7-r3', title: 'מדיאגרמת Mealy לטבלה',
    intro: 'זו מכונת Mealy: על כל חץ כתוב x/z, כלומר הכניסה והיציאה באותו מעבר. מלאו את הטבלה. שימו לב שהיציאה תלויה גם בכניסה.',
    puzzle: { type: 'state-table', show: 'diagram', machine: MEALY01 },
    hints: [
      { text: 'חפשו את החץ שיוצא מהמצב ונושא את ערך X של השורה. אחרי הלוכסן כתובה היציאה של אותו חץ.' },
      { text: 'באותו מצב אפשר לקבל יציאה 0 בכניסה אחת ויציאה 1 בכניסה אחרת. זה מה שמבדיל Mealy מ-Moore.' },
    ],
  },
  {
    id: 'sw-7-r4', title: 'מתארים בלי ציור',
    intro: `מכונה עם משתנה מצב אחד, A, וכניסה X. A זוכר אם עד עכשיו נקלט מספר אי-זוגי של אחדות: ${ltr('A = 1')} אומר אי-זוגי. כל כניסה 1 הופכת את A, וכניסה 0 משאירה אותו. היציאה Z שווה ל-A, והיא תלויה במצב בלבד. מלאו את הטבלה.`,
    puzzle: { type: 'state-table', show: 'none', machine: PARITY },
    hints: [
      { text: 'כשהכניסה 0 המצב נשאר כמו שהוא. כשהכניסה 1 המצב מתהפך.' },
      { text: 'היציאה בכל שורה היא הערך של A בשורה הזו, בלי קשר ל-X.' },
    ],
  },
  {
    id: 'sw-7-r5', title: 'שתי שורות מתוך שמונה',
    intro: 'בסגנון המבחן: ל-A, B ו-C משתני מצב, ל-X כניסה וליציאה Z יש משוואה. אין צורך למלא את כל הטבלה. מלאו רק את השורות של המצבים 010 ו-101, ובכל אחת את שני ערכי X.',
    puzzle: { type: 'state-table', show: 'equations', machine: EQ3, rows: [2, 5] },
    hints: [
      { text: 'כתבו קודם את הערכים של A, B, C ו-X בשורה, ואז הציבו בכל משוואה בנפרד.' },
      { text: `אחרי ${ltr('A+')}, ${ltr('B+')}, ${ltr('C+')} חברו אותם לקוד אחד בסדר ABC.` },
      { text: `${ltr('A ⊕ C')} הוא 1 כש-A ו-C שונים זה מזה.` },
    ],
  },
  {
    id: 'sw-7-r6', title: 'כמה דלגלגים?',
    intro: 'למכונה יש חמישה מצבים, S0 עד S4, והם מקודדים בשלושה ביטים. שני מצבים שקולים אם אי אפשר להבדיל ביניהם מבחוץ. כמה דלגלגים מספיקים בדיוק למימוש המכונה אחרי שממזגים מצבים שקולים?',
    puzzle: {
      type: 'number', check: 'exact', answer: '2', compute: () => String(minFlipFlops(FIVE)),
      prompt: `כמה דלגלגים נדרשים למכונה אחרי מיזוג מצבים שקולים? (טבלה, בכל מצב: המצב הבא בכניסה 0, המצב הבא בכניסה 1, והיציאה: ${ltr('S0: S1, S2, Z=0')}; ${ltr('S1: S2, S0, Z=1')}; ${ltr('S2: S1, S3, Z=0')}; ${ltr('S3: S4, S0, Z=1')}; ${ltr('S4: S3, S0, Z=1')})`,
    },
    hints: [
      { text: 'התחילו בחלוקה לפי היציאה, ואז בדקו לאילו קבוצות כל מצב עובר בכל כניסה. מצבים שמתפצלים אינם שקולים.' },
      { text: `אחרי שמצאתם כמה מצבים נשארו, n דלגלגים מחזיקים עד ${ltr('2^n')} מצבים.` },
    ],
  },
  {
    id: 'sw-7-r7', title: 'מיזוג מצבים שקולים',
    intro: 'לכל מצב ב-Moore יש יציאה אחת. שני מצבים שקולים אם יש להם אותה יציאה, ובכל כניסה הם מגיעים למצבים שקולים. קבצו את המצבים השקולים של המכונה.',
    puzzle: { type: 'state-reduce', show: 'table', machine: SIX },
    hints: [
      { text: 'התחילו בחלוקה לפי היציאה. שני מצבים עם יציאות שונות אף פעם לא שקולים.' },
      { text: 'פצלו קבוצה אם שני מצבים בה עוברים, באותה כניסה, לקבוצות שונות. חזרו על זה עד שאין פיצול.' },
    ],
  },
  {
    id: 'sw-7-r8', title: 'האם דלגלג אחד מספיק?',
    intro: 'למכונה ארבעה מצבים, והמימוש הרגיל שלה דורש שני דלגלגים. בדקו אם היא מכילה מצבים שקולים, ומצאו כמה דלגלגים מספיקים אחרי המיזוג.',
    puzzle: {
      type: 'number', check: 'exact', answer: '1', compute: () => String(minFlipFlops(FOUR)),
      prompt: `כמה דלגלגים מספיקים למכונה אחרי מיזוג? (בכל מצב: המצב הבא בכניסה 0, המצב הבא בכניסה 1, והיציאה: ${ltr('S0: S1, S0, Z=0')}; ${ltr('S1: S2, S0, Z=1')}; ${ltr('S2: S3, S2, Z=0')}; ${ltr('S3: S0, S2, Z=1')})`,
    },
    hints: [
      { text: 'השוו את S0 עם S2 ואת S1 עם S3: יציאות, ואז לאילו קבוצות הם עוברים.' },
      { text: 'מצב אחד נשמר בדלגלג אחד כשיש לכל היותר שני מצבים.' },
    ],
  },
]
