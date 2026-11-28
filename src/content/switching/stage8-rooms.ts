import type { MachineSpec, Room } from '../types'
import { tableOf, designFunctions } from '../../ui/lab/seqLogic'
import { ltr } from './helpers'

/**
 * Machines of stage 8, shared by its rooms, cards and lessons. States are S<code>; the first state variable is
 * the MSB and the input is the LSB of a table row. Every answer is computed from src/logic (never typed).
 */

/** Mod-3 counter with enable (the sample room sw-8-r1): S0 → S1 → S2 → S0 on X = 1; Z = 1 in S2. Code 11 is unused. */
export const MOD3: MachineSpec = { from: 'rows', stateVars: ['A', 'B'], inputs: ['X'], outputs: ['Z'], used: [0, 1, 2], next: [[0, 1], [1, 2], [2, 0]], out: [[0, 0], [0, 0], [1, 1]] }
/** The sample reduction room: five states, three classes. */
export const FIVE3: MachineSpec = { from: 'rows', stateVars: ['A', 'B', 'C'], inputs: ['X'], outputs: ['Z'], used: [0, 1, 2, 3, 4], next: [[1, 2], [3, 4], [0, 1], [1, 2], [0, 3]], out: [[0, 0], [0, 1], [1, 0], [0, 1], [1, 0]] }

/** Mealy detector of "11" (a 1 right after a 1): S0 = the last input was 0 (or the start), S1 = it was 1. Overlapping: A+ = X, Z = A·X. */
export const DET11: MachineSpec = { from: 'rows', stateVars: ['A'], inputs: ['X'], outputs: ['Z'], next: [[0, 1], [0, 1]], out: [[0, 0], [0, 1]] }
/** Mealy detector of "00" (a 0 right after a 0): S1 = the last input was 0. A+ = X', Z = A·X'. */
export const DET00: MachineSpec = { from: 'rows', stateVars: ['A'], inputs: ['X'], outputs: ['Z'], next: [[1, 0], [1, 0]], out: [[0, 0], [1, 0]] }
/**
 * Mealy detector of "101" with overlap: S0 = no progress, S1 = saw "1", S2 = saw "10". Z = 1 on the final 1 of 101;
 * that 1 also starts a new "1", so the machine goes to S1. Code 11 is unused.
 */
export const DET101: MachineSpec = {
  from: 'rows', stateVars: ['A', 'B'], inputs: ['X'], outputs: ['Z'], used: [0, 1, 2],
  next: [[0, 1], [2, 1], [0, 1], [0, 0]], out: [[0, 0], [0, 0], [0, 1], [0, 0]],
}
/**
 * Mealy detector of "010" with overlap, used in lesson 1 (not in a room): S0 = no progress, S1 = saw "0", S2 = saw "01".
 * Z = 1 on the last 0 of 010, and that 0 starts a new "0", so the machine goes to S1. Code 11 is unused.
 */
export const DET010: MachineSpec = {
  from: 'rows', stateVars: ['A', 'B'], inputs: ['X'], outputs: ['Z'], used: [0, 1, 2],
  next: [[1, 0], [1, 2], [1, 0], [0, 0]], out: [[0, 0], [0, 0], [1, 0], [0, 0]],
}
/** Mealy detector of "01" (a 1 right after a 0): S1 = the last input was 0. A+ = X', Z = A·X. */
export const DET01: MachineSpec = { from: 'rows', stateVars: ['A'], inputs: ['X'], outputs: ['Z'], next: [[1, 0], [1, 0]], out: [[0, 0], [0, 1]] }
/** Mod-4 down-counter with enable: S0 goes to S3 on X = 1; Z = 1 in S0. */
export const DOWN4: MachineSpec = { from: 'rows', stateVars: ['A', 'B'], inputs: ['X'], outputs: ['Z'], next: [[0, 3], [1, 0], [2, 1], [3, 2]], out: [[1, 1], [0, 0], [0, 0], [0, 0]] }
/** Mod-3 counter with enable and an output gate: Z = 1 whenever the count is not 0 (S1 or S2). Code 11 is unused. */
export const MOD3X: MachineSpec = { from: 'rows', stateVars: ['A', 'B'], inputs: ['X'], outputs: ['Z'], used: [0, 1, 2], next: [[0, 1], [1, 2], [2, 0], [0, 0]], out: [[0, 0], [1, 1], [1, 1], [0, 0]] }
/** Six states, four classes: {S0,S2}, {S1}, {S3,S4}, {S5}. */
export const SIX4: MachineSpec = {
  from: 'rows', stateVars: ['A', 'B', 'C'], inputs: ['X'], outputs: ['Z'], used: [0, 1, 2, 3, 4, 5],
  next: [[1, 2], [4, 5], [1, 0], [5, 2], [5, 0], [2, 3]], out: [[0, 0], [1, 1], [0, 0], [0, 0], [0, 0], [1, 1]],
}
/** Mod-4 counter with enable: counts up on X = 1 and holds on X = 0; Z = 1 in S3. */
export const CNT4: MachineSpec = { from: 'rows', stateVars: ['A', 'B'], inputs: ['X'], outputs: ['Z'], next: [[0, 1], [1, 2], [2, 3], [3, 0]], out: [[0, 0], [0, 0], [0, 0], [1, 1]] }
/**
 * Sequential plus combinational: the same mod-4 counter, but the output goes through a combinational gate on the
 * state bits: Z = 1 when the count is 1 or 2, that is, when A differs from B (an XOR).
 */
export const CNT4X: MachineSpec = { from: 'rows', stateVars: ['A', 'B'], inputs: ['X'], outputs: ['Z'], next: [[0, 1], [1, 2], [2, 3], [3, 0]], out: [[0, 0], [1, 1], [1, 1], [0, 0]] }
/** One-bit toggle with enable: A toggles on X = 1; Z = A. */
export const TOG1: MachineSpec = { from: 'rows', stateVars: ['A'], inputs: ['X'], outputs: ['Z'], next: [[0, 1], [1, 0]], out: [[0, 0], [1, 1]] }
/** A parity machine with redundant states: S0,S2 = even number of 1s, S1,S3 = odd. Four states reduce to two: {S0,S2}, {S1,S3}. */
export const PAR4: MachineSpec = { from: 'rows', stateVars: ['A', 'B'], inputs: ['X'], outputs: ['Z'], next: [[2, 1], [3, 0], [0, 3], [1, 2]], out: [[0, 0], [1, 1], [0, 0], [1, 1]] }
/** Six states, three classes: {S0,S3}, {S1,S4}, {S2,S5}. */
export const SIX3: MachineSpec = {
  from: 'rows', stateVars: ['A', 'B', 'C'], inputs: ['X'], outputs: ['Z'], used: [0, 1, 2, 3, 4, 5],
  next: [[1, 3], [2, 0], [5, 3], [4, 0], [5, 3], [2, 0]], out: [[0, 0], [1, 1], [0, 0], [0, 0], [1, 1], [0, 0]],
}

/** The fewest flip-flops that hold `states` states: ceil(log2 states), at least 1. */
export const ffCount = (states: number): number => Math.max(1, Math.ceil(Math.log2(states)))

/** The D function covers of DET101, from the logic: DA, DB, Z over (A, B, X). */
const det101 = designFunctions(tableOf(DET101), 'D')
const SPEC_ROWS = (n: number) => `מלאו את ${ltr(`A+`)} ו-Z בכל אחת מ-${n} השורות.`

/**
 * Stage 8 rooms. The first two are samples that tests/e2e/seq.spec.ts solves: keep their ids, puzzles and order
 * (new rooms come after them).
 */
export const stage8Rooms: Room[] = [
  {
    id: 'sw-8-r1', title: 'מונה עד 3 עם D',
    intro: `מונה שסופר S0, S1, S2 וחוזר ל-S0 כאשר ${ltr('X = 1')}, ונשאר במקומו כאשר ${ltr('X = 0')}. הקידוד נתון בטבלה, והקוד 11 לא בשימוש. היציאה Z שווה 1 רק במצב S2.`,
    puzzle: { type: 'fsm-equations', show: 'table', machine: MOD3 },
    hints: [
      { text: 'בדלגלג D הכניסה שווה למצב הבא: DA היא עמודת A במצב הבא.' },
      { text: 'השורות של הקוד 11 הן Don\'t Care בכל המפות. נצלו אותן לקבוצות גדולות.' },
    ],
  },
  {
    id: 'sw-8-r2', title: 'מצבים כפולים',
    intro: 'למכונה חמישה מצבים, כניסה X ויציאה Z. חלקו את המצבים לקבוצות של מצבים שקולים.',
    puzzle: { type: 'state-reduce', show: 'table', machine: FIVE3 },
    hints: [
      { text: 'התחילו מהיציאות: מצבים עם יציאות שונות לא יכולים להיות שקולים.' },
      { text: 'בתוך כל קבוצה בדקו שהמצבים הבאים נמצאים גם הם באותן קבוצות.' },
    ],
  },
  {
    id: 'sw-8-r3', title: 'גלאי 01',
    intro: `מתכננים גלאי: היציאה Z שווה 1 כשהכניסה ${ltr('X')} הנוכחית היא 1 וגם הכניסה שלפניה הייתה 0. שני מצבים מספיקים. במצב S0 ${ltr('(A = 0)')} הכניסה הקודמת הייתה 1 או שהמכונה רק התחילה, ובמצב S1 ${ltr('(A = 1)')} הכניסה הקודמת הייתה 0. היציאה תלויה גם בכניסה, ולכן זו מכונת Mealy. ${SPEC_ROWS(4)}`,
    puzzle: { type: 'state-table', show: 'none', machine: DET01 },
    hints: [
      { text: `המצב הבא תלוי רק בכניסה הנוכחית: אחרי ${ltr('X = 0')} המכונה זוכרת "הקודמת הייתה 0", ואחרי ${ltr('X = 1')} היא זוכרת "הקודמת הייתה 1".` },
      { text: `Z שווה 1 רק בשורה אחת: מצב S1 והכניסה ${ltr('X = 1')}.` },
    ],
  },
  {
    id: 'sw-8-r4', title: 'גלאי הרצף 101',
    intro: `מתכננים גלאי של הרצף 101 עם חפיפה: ${ltr('Z = 1')} ברגע שנקלט ה-1 האחרון של הרצף. מצבים: S0 ${ltr('(AB = 00)')} אין התקדמות, S1 ${ltr('(AB = 01)')} נקלט 1, S2 ${ltr('(AB = 10)')} נקלט 10. הקוד 11 לא בשימוש. ה-1 האחרון של 101 הוא גם התחלה של רצף חדש. מלאו את המצב הבא ${ltr('A+B+')} ואת Z בשש השורות.`,
    puzzle: { type: 'state-table', show: 'none', machine: DET101 },
    hints: [
      { text: `ממצב S0: הכניסה 0 לא מקדמת, והכניסה 1 מובילה ל-S1. ממצב S1: הכניסה 0 מובילה ל-S2.` },
      { text: `ממצב S1 הכניסה 1 משאירה אותנו ב-S1: ה-1 החדש הוא תחילת רצף חדש.` },
      { text: `ממצב S2 הכניסה 1 משלימה את 101, ולכן Z הוא 1 והמכונה עוברת ל-S1 (חפיפה). ממצב S2 עם ${ltr('X = 0')} הרצף נשבר וחוזרים ל-S0.` },
    ],
  },
  {
    id: 'sw-8-r5', title: 'משוואות D לגלאי 101',
    intro: `הדיאגרמה היא של גלאי הרצף 101 עם הקידוד הנתון: ${ltr('S0 = 00')}, ${ltr('S1 = 01')}, ${ltr('S2 = 10')}. כתבו את משוואות ה-D של A ו-B ואת היציאה Z, בצורת SOP מינימלית. הקוד 11 לא בשימוש, ולכן השורות שלו Don't Care.`,
    puzzle: { type: 'fsm-equations', show: 'diagram', machine: DET101 },
    hints: [
      { text: `לכל דלגלג טבלת אמת: ${ltr('DA')} היא עמודת A במצב הבא, ו-${ltr('DB')} היא עמודת B במצב הבא.` },
      { text: 'השורות 110 ו-111 הן Don\'t Care בכל שלוש הפונקציות: אפשר לכלול אותן בקבוצה כשזה מגדיל אותה.' },
    ],
  },
  {
    id: 'sw-8-r6', title: 'מפת קרנו של DA',
    intro: `בגלאי 101 המשתנים הם ${ltr('A, B')} והכניסה ${ltr('X')}. במפה, ${ltr('C')} הוא ${ltr('X')}. סמנו את הכיסוי המינימלי של DA: הפונקציה שהדלגלג A צריך בכניסתו. השורות של הקוד 11 הן Don't Care.`,
    puzzle: { type: 'kmap', nVars: 3, minterms: det101[0].minterms, dontCares: det101[0].dontCares },
    hints: [
      { text: 'ב-DA יש 1 אחד בלבד: מצב S1 והכניסה 0. מצאו אותו על המפה.' },
      { text: 'התא הסמוך לו, מצב S2 עם כניסה 0, הוא Don\'t Care. אפשר לצרף אותו.' },
    ],
  },
  {
    id: 'sw-8-r7', title: 'מונה יורד עם דלגלגי T',
    intro: `מונה מודולו 4 יורד עם כניסת הפעלה ${ltr('X')}: כש-${ltr('X = 1')} הוא יורד ב-1 (S0 עובר ל-S3) וכש-${ltr('X = 0')} הוא נשאר במקומו. יציאה Z שווה 1 במצב S0. תכננו אותו בדלגלגי T: דלגלג T מחליף ערך כש-${ltr('T = 1')} ושומר כש-${ltr('T = 0')}.`,
    puzzle: { type: 'fsm-equations', show: 'table', machine: DOWN4, ff: 'T' },
    hints: [
      { text: 'TA הוא 1 בשורות שבהן A משתנה בין המצב הנוכחי למצב הבא.' },
      { text: `כתבו את המצב הבא של כל שורה, והשוו אותו למצב הנוכחי ביט אחר ביט: ביט שמשתנה נותן ${ltr('T = 1')}.` },
    ],
  },
  {
    id: 'sw-8-r8', title: 'אותו מונה עם JK',
    intro: `חזרו למונה עד 3 של החדר הראשון, והפעם תכננו אותו עם דלגלגי JK. לכל משתנה מצב יש שתי משוואות: J ו-K. מעבר 0 ל-1 דורש ${ltr('J = 1')} ו-K חופשי, ומעבר 1 ל-0 דורש ${ltr('K = 1')} ו-J חופשי. מה שחופשי הוא Don't Care.`,
    puzzle: { type: 'fsm-equations', show: 'diagram', machine: MOD3, ff: 'JK' },
    hints: [
      { text: `בנו לכל משתנה מצב שתי עמודות: מתי הוא עולה מ-0 ל-1 ${ltr('(J)')}, ומתי הוא יורד מ-1 ל-0 ${ltr('(K)')}.` },
      { text: 'בשורות שבהן הדלגלג כבר ב-0 הערך של K לא משנה. בשורות שבהן הוא כבר ב-1 הערך של J לא משנה.' },
    ],
  },
  {
    id: 'sw-8-r9', title: 'שישה מצבים, כמה קבוצות',
    intro: 'בטבלה שישה מצבים. חלקו אותם לקבוצות של מצבים שקולים. מצבים שקולים נותנים אותה יציאה בכל כניסה, והמצבים הבאים שלהם שייכים לאותן קבוצות.',
    puzzle: { type: 'state-reduce', show: 'table', machine: SIX4 },
    hints: [
      { text: 'הפרידו קודם לפי היציאה Z: מצבים שהיציאה שלהם שונה לא יכולים להיות באותה קבוצה.' },
      { text: 'אחרי החלוקה לפי היציאה, פצלו קבוצה אם שני חבריה עוברים לקבוצות שונות באותה כניסה. חזרו על כך עד שאין שינוי.' },
    ],
  },
  {
    id: 'sw-8-r10', title: 'כמה דלגלגים נחסכים',
    intro: 'למכונה 11 מצבים. אחרי בדיקת שקילות התברר שיש בה רק 4 קבוצות של מצבים שקולים, ולכן אפשר לבנות מכונה עם 4 מצבים בלבד שמתנהגת אותו דבר. כל מצב מקודד בקוד בינארי שנשמר בדלגלגים.',
    puzzle: { type: 'number', prompt: 'בכמה דלגלגים פחות משתמשים אחרי הצמצום?', answer: String(ffCount(11) - ffCount(4)), check: 'numeric', compute: () => String(ffCount(11) - ffCount(4)) },
    hints: [
      { text: `n דלגלגים מקודדים עד ${ltr('2^n')} מצבים. מצאו את המספר הקטן ביותר שמספיק ל-11 מצבים.` },
      { text: `${ltr('2^3 = 8')} קטן מ-11, ו-${ltr('2^4 = 16')} מספיק. עכשיו עשו את אותו חישוב ל-4 מצבים.` },
    ],
  },
  {
    id: 'sw-8-r11', title: 'מונה ורכיב צירופי',
    intro: `מונה עד 3 עם הפעלה ${ltr('X')}, בדלגלגי T: S0 עובר ל-S1, ל-S2 וחוזר ל-S0 כש-${ltr('X = 1')}, והקוד 11 לא בשימוש. ליציאת המונה מחובר רכיב צירופי: Z שווה 1 כשהספירה אינה 0, כלומר ב-S1 וב-S2. הדלגלגים קובעים את המצב הבא, והרכיב הצירופי קובע את היציאה מהמצב. כתבו את ${ltr('TA')}, ${ltr('TB')} ואת Z בצורת SOP מינימלית.`,
    puzzle: { type: 'fsm-equations', show: 'table', machine: MOD3X, ff: 'T' },
    hints: [
      { text: 'המצב הבא של המונה לא תלוי ברכיב הצירופי: הוא תלוי רק בדלגלגים ובכניסה.' },
      { text: 'Z היא פונקציה של המצב בלבד. סמנו בטבלה את השורות שבהן היא 1, ובדקו מה אפשר לעשות עם השורות של הקוד 11.' },
    ],
  },
]
