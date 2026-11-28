import type { Figures, Lesson } from '../../lessons/types'
import { widgetStep } from '../../lessons/widgetTypes'
import { designFunctions, tableOf } from '../../../ui/lab/seqLogic'
import { reduceStates, type Partition, type StateTable } from '../../../logic/fsm'
import { excitation } from '../../../logic/sequential'
import { formatSOP, minimizeSOP } from '../../../logic/qm'
import { ltr } from '../helpers'
import { syl } from '../syllabus'
import { CNT4, DET00, DET010, DET11, MOD3, PAR4, SIX3, TOG1, ffCount } from '../stage8-rooms'

const STAGE = 'sw-8-design'

/* ---- every number and formula below comes from src/logic ---- */
const minimal = (t: StateTable, ff: 'D' | 'T', i: number): string => {
  const f = designFunctions(t, ff)[i]
  return formatSOP(minimizeSOP(t.stateBits + t.inputs.length, f.minterms, f.dontCares), [...t.stateVars, ...t.inputs])
}
const t11 = tableOf(DET11)
const tCnt = tableOf(CNT4)
const tSix = tableOf(SIX3)
const DA_11 = minimal(t11, 'D', 0)
const Z_11 = minimal(t11, 'D', 1)
const t010 = tableOf(DET010)
const DA_010 = minimal(t010, 'D', 0)
const DB_010 = minimal(t010, 'D', 1)
const tMod3 = tableOf(MOD3)
const TA_CNT = minimal(tCnt, 'T', 0)
const TB_CNT = minimal(tCnt, 'T', 1)
const x = (v: 'x' | 0 | 1) => String(v)
const jk = (q: 0 | 1, qn: 0 | 1) => { const [j, k] = excitation('JK', q, qn); return ltr(`J = ${x(j)}, K = ${x(k)}`) }
const tv = (q: 0 | 1, qn: 0 | 1) => ltr(`T = ${x(excitation('T', q, qn)[0])}`)
const bitOf = (v: number, i: number): 0 | 1 => ((v >> i) & 1) as 0 | 1
/** Row S1, X = 1 of the mod-3 counter: JA is A's 0 to 1 entry, KB is B's 1 to 0 entry. */
const jkA = x(excitation('JK', bitOf(tMod3.rows[3].state, 1), bitOf(tMod3.rows[3].next!, 1))[0])
const jkB = x(excitation('JK', bitOf(tMod3.rows[3].state, 0), bitOf(tMod3.rows[3].next!, 0))[1])
const sName = (s: number) => `S${s}`
const group = (g: number[]) => `{${g.map(sName).join(', ')}}`
const partition = (p: Partition) => ltr(p.map(group).join(' '))
/** The partition by output vectors only (the first step of the refinement). */
function byOutputs(t: StateTable): Partition {
  const nIn = 1 << t.inputs.length
  const states = [...new Set(t.rows.filter(r => r.next !== null).map(r => r.state))]
  const m = new Map<string, number[]>()
  for (const s of states) {
    const k = Array.from({ length: nIn }, (_, i) => t.rows[s * nIn + i].out).join(',')
    m.set(k, [...(m.get(k) ?? []), s])
  }
  return [...m.values()].sort((a, b) => a[0] - b[0])
}
const blockOf = (p: Partition, s: number) => p.findIndex(g => g.includes(s))
/** Do S`a` and S`b` of `t` go to different blocks of `p` under some input? */
const splits = (t: StateTable, p: Partition, a: number, b: number): boolean => {
  const nIn = 1 << t.inputs.length
  return Array.from({ length: nIn }, (_, i) => blockOf(p, t.rows[a * nIn + i].next!) !== blockOf(p, t.rows[b * nIn + i].next!)).some(Boolean)
}
/** The state reached from S0 after `n` inputs of 1, on a one-input machine. */
function afterOnes(t: StateTable, n: number): number {
  let s = 0
  for (let i = 0; i < n; i++) s = t.rows[(s << 1) | 1].next!
  return s
}
const rowText = (t: StateTable, i: number): string => {
  const r = t.rows[i]
  return ltr(`${r.state.toString(2).padStart(t.stateBits, '0')} ${r.input} → ${r.next!.toString(2).padStart(t.stateBits, '0')} ${r.out}`)
}

const l1: Lesson = {
  id: 'sw-8-l1', stage: STAGE, order: 1,
  title: 'מהתיאור לטבלה ולמשוואות D', minutes: 14,
  blurb: 'איך הופכים תיאור במילים לטבלה, ואת הטבלה למשוואות של דלגלגי D.',
  source: syl(10),
  steps: [
    {
      id: 'idea', kind: 'explain',
      text: 'מכונת מצבים זוכרת את העבר בעזרת המצב שלה. לתכנן מכונה פירושו לעבור שלושה שלבים: לכתוב טבלה של המצב הבא ושל היציאה לפי התיאור, לכתוב משוואה לכל דלגלג ולכל יציאה, ולצמצם את המשוואות במפות קרנו. נתחיל מגלאי קטן, ואחר כך נעבור למכונה גדולה יותר.',
    },
    {
      id: 'spec', kind: 'explain',
      text: `גלאי שתי אחדות: היציאה Z שווה 1 כשהכניסה ${ltr('X')} הנוכחית היא 1 וגם הכניסה שלפניה הייתה 1. כדי לענות מספיק לזכור דבר אחד: האם הכניסה הקודמת הייתה 1. לכן שני מצבים: S0 ${ltr('(A = 0)')}, הקודמת הייתה 0 או שזו ההתחלה, ו-S1 ${ltr('(A = 1)')}, הקודמת הייתה 1.`,
    },
    widgetStep({
      id: 'walk-11', widget: 'StateWalker',
      prompt: `הזינו 1, 1, 1 ואחר כך 0, ועקבו אחרי Z. ב-Mealy היציאה כתובה על החץ ${ltr('(x/z)')}: היא תלויה גם במצב וגם בכניסה.`,
      config: { table: DET11, kind: 'mealy' },
    }),
    {
      id: 'z-after', kind: 'check',
      prompt: `המכונה במצב S1 וקולטת ${ltr('X = 1')}. מה היציאה Z ולאן עוברים?`,
      options: [`${ltr('Z = 1')} ונשארים ב-S1`, `${ltr('Z = 1')} ועוברים ל-S0`, `${ltr('Z = 0')} ונשארים ב-S1`, `${ltr('Z = 0')} ועוברים ל-S0`],
      correct: 0,
      feedback: [
        'הכניסה הנוכחית 1 והקודמת הייתה 1, ולכן Z הוא 1. הכניסה החדשה היא 1, ולכן "הקודמת הייתה 1" ממשיך להיות נכון והמכונה נשארת ב-S1.',
        'בדקו שוב את המצב הבא: מה המכונה צריכה לזכור אחרי שקלטה כניסה 1? המצב מתאר את הכניסה הקודמת.',
        'בדקו שוב את היציאה: מה הגלאי מחפש, ומה הן שתי הכניסות האחרונות כאן?',
        'גם היציאה וגם המצב הבא שגויים. חשבו קודם מה הגלאי מחפש, ואז מה צריך לזכור אחרי כניסה 1.',
      ],
    },
    {
      id: 'table', kind: 'explain',
      text: `מעתיקים את התיאור לטבלה: בכל שורה מצב ${ltr('A')}, כניסה ${ltr('X')}, מצב הבא ${ltr('A+')} ויציאה ${ltr('Z')}. השורות הן ${t11.rows.map((_, i) => rowText(t11, i)).join(' ו-')}, בכל אחת כך: ${ltr('A X → A+ Z')}. שימו לב: בכל שורה ${ltr('A+')} שווה ל-${ltr('X')}.`,
    },
    {
      id: 'd', kind: 'explain',
      text: `בדלגלג D, אחרי קצה השעון, ${ltr('Q+ = D')}: הכניסה היא המצב הבא. לכן כותבים ${ltr('DA = A+')}, כלומר מעתיקים את עמודת A במצב הבא. כך מקבלים משוואה לכל דלגלג ועוד משוואה לכל יציאה, כולן פונקציות של ${ltr('A')} ו-${ltr('X')}, ומצמצמים אותן כמו כל פונקציה.`,
    },
    {
      id: 'da', kind: 'check',
      prompt: 'מהי משוואת DA המינימלית של גלאי שתי האחדות?',
      options: [ltr(DA_11), ltr('A'), ltr('AX'), ltr("X'")],
      correct: 0,
      feedback: [
        `${ltr('A+')} שווה ל-${ltr('X')} בכל ארבע השורות, ולכן ${ltr(`DA = ${DA_11}`)}. המצב לא משפיע על המצב הבא.`,
        `${ltr('DA = A')} אומר שהמכונה לא משנה את A אף פעם. בטבלה ${ltr('A+')} משתנה לפי הכניסה.`,
        `${ltr('AX')} היא משוואת היציאה Z, לא של המצב הבא: ${ltr('A+')} הוא 1 גם כש-${ltr('A = 0')} ו-${ltr('X = 1')}.`,
        `${ltr("X'")} הפוך: אחרי כניסה 1 המכונה צריכה להיות ב-S1, כלומר ${ltr('A+ = 1')}.`,
      ],
    },
    {
      id: 'det00', kind: 'try',
      prompt: `גלאי שתי אפסים: Z שווה 1 כש-${ltr('X = 0')} וגם הכניסה שלפניה הייתה 0. במצב S1 ${ltr('(A = 1)')} הכניסה הקודמת הייתה 0, ובמצב S0 ${ltr('(A = 0)')} היא הייתה 1 או שזו ההתחלה. מלאו את ${ltr('A+')} ואת Z בכל השורות.`,
      puzzle: { type: 'state-table', show: 'none', machine: DET00 },
      hints: [
        { text: `אחרי כניסה 0 המכונה זוכרת "הקודמת הייתה 0", כלומר ${ltr('A+ = 1')}. אחרי כניסה 1 היא זוכרת ${ltr('A+ = 0')}.` },
        { text: `Z הוא 1 בשורה אחת: מצב S1 והכניסה ${ltr('X = 0')}.` },
      ],
    },
    {
      id: 'overlap', kind: 'explain',
      text: `בגלאי עם חפיפה ${ltr('(Overlap)')} הביט האחרון של הרצף יכול להיות גם תחילת זיהוי חדש. בגלאי של 010: S0 אין התקדמות, S1 נקלט 0, S2 נקלט 01. הקידוד ${ltr('S0 = 00')}, ${ltr('S1 = 01')}, ${ltr('S2 = 10')}, והקוד 11 לא בשימוש, ולכן שורותיו Don't Care. ב-S2 הכניסה 0 משלימה את 010 ו-Z שווה 1.`,
    },
    {
      id: 'ov-s2', kind: 'check',
      prompt: `הגלאי של 010 במצב S2 וקולט ${ltr('X = 0')}: הרצף 010 הושלם. לאיזה מצב עוברים?`,
      options: ['S0', 'S1', 'S2'],
      correct: tableOf(DET010).rows[(2 << 1) | 0].next!,
      feedback: [
        'במעבר ל-S0 המכונה "שוכחת" את ה-0 האחרון, ובמקרה של 01010 היא הייתה מפספסת את הזיהוי השני. בחפיפה ה-0 הזה עדיין שימושי.',
        'נכון: ה-0 שהשלים את 010 הוא גם 0 ראשון של זיהוי חדש. לכן אחרי 01010 מתקבלים שני זיהויים, והמכונה נמצאת ב-S1 ולא מתחילה מהתחלה.',
        'S2 אומר שנקלט 01, אבל הכניסה האחרונה הייתה 0. המצב צריך לתאר את הסיומת האחרונה שהיא התחלה של הרצף.',
      ],
    },
    widgetStep({
      id: 'map-da', widget: 'TruthToMap',
      prompt: `זו המפה של ${ltr('DA')} בגלאי 010. במפה ${ltr('C')} הוא הכניסה ${ltr('X')}. ה-1 היחיד הוא מצב S1 עם כניסה 1, והתאים של הקוד 11 הם Don't Care. סמנו את הקבוצה הגדולה ביותר שמכסה את ה-1, בלי תא עם 0.`,
      config: { nVars: 3, minterms: designFunctions(t010, 'D')[0].minterms, dontCares: designFunctions(t010, 'D')[0].dontCares, startPlaced: true, groups: true },
      goal: { kind: 'pick', cells: [3, 7] },
      example: { placed: [0, 1, 2, 3, 4, 5, 6, 7], picked: [3, 7] },
    }),
    {
      id: 'da010', kind: 'check',
      prompt: 'איזו משוואה נותנת הקבוצה שסימנתם עבור DA?',
      options: [ltr(DA_010), ltr("B'X"), ltr('AX'), ltr("BX'")],
      correct: 0,
      feedback: [
        `הקבוצה היא שני תאים בעמודת ${ltr('X = 1')}, כש-${ltr('B = 1')} ו-${ltr('A')} חופשי. נשארים ${ltr('B')} ו-${ltr('X')}.`,
        `${ltr("B'X")} אומר ${ltr('B = 0')}: זה תא אחר במפה, שבו DA הוא 0.`,
        `${ltr('AX')} כולל את A, אבל שני תאי הקבוצה נבדלים בדיוק ב-A, ולכן A לא מופיע במכפלה.`,
        `${ltr("BX'")} דורש ${ltr('X = 0')}, והקבוצה שסימנתם היא בכניסה 1.`,
      ],
    },
    {
      id: 'eq-11', kind: 'try',
      prompt: `כתבו את משוואות הגלאי של שתי האחדות: ${ltr('DA')} ואת היציאה ${ltr('Z')}, בצורת SOP מינימלית. מצב S0 הוא ${ltr('A = 0')}.`,
      puzzle: { type: 'fsm-equations', show: 'table', machine: DET11 },
      hints: [
        { text: `${ltr('DA')} היא עמודת ${ltr('A+')}, ו-Z היא עמודת היציאה. כל אחת מהן פונקציה של A ו-X.` },
        { text: `Z שווה 1 רק בשורה ${ltr('A = 1, X = 1')}, כלומר המכפלה ${ltr(Z_11)}.` },
      ],
    },
    {
      id: 'recap', kind: 'recap',
      points: [
        'תכנון מתחיל בטבלה: מצב, כניסה, מצב הבא ויציאה, כמו שהתיאור המילולי מכתיב.',
        `בדלגלג D, ${ltr('D = A+')}: מעתיקים את עמודת המצב הבא כפונקציה של המצב והכניסה.`,
        'קוד מצב שלא בשימוש הוא Don\'t Care בכל המפות, ומאפשר קבוצות גדולות יותר.',
        'בגלאי עם חפיפה, הביט האחרון של הרצף הוא גם תחילת זיהוי חדש, ולכן המכונה לא חוזרת ל-S0 אחרי זיהוי.',
      ],
    },
  ],
  skipQuiz: [
    { id: 'q1', prompt: 'מהו המצב הבא של דלגלג D אחרי קצה השעון?', options: [ltr('D'), ltr('Q'), ltr('D ⊕ Q'), ltr("D'")], correct: 0 },
    { id: 'q2', prompt: 'בגלאי שתי האחדות, בכמה מארבע שורות הטבלה Z שווה 1?', options: ['0', '1', '2', '4'], correct: 1 },
    { id: 'q3', prompt: 'כמה שורות יש בטבלת מצב-הבא של מכונה עם שני משתני מצב וכניסה אחת?', options: ['2', '4', '8', '16'], correct: 2 },
    { id: 'q4', prompt: `בגלאי 010 עם חפיפה והקידוד ${ltr('S0 = 00')}, ${ltr('S1 = 01')}, ${ltr('S2 = 10')}: מהי משוואת DB המינימלית, כש-${ltr('DB')} הוא המצב הבא של B? המעברים: S0 עם 0 ל-S1, עם 1 ל-S0; S1 עם 0 ל-S1, עם 1 ל-S2; S2 עם 0 ל-S1, עם 1 ל-S0.`, options: [ltr('X'), ltr('AX'), ltr(DB_010), ltr('B + X')], correct: 2 },
    { id: 'q5', prompt: 'מה עושים בטבלה עם הקוד של מצב שלא בשימוש?', options: ['משמיטים את הכניסה שלו', 'מסמנים את השורות שלו כ-Don\'t Care', 'מגדירים אותן כ-0', 'מוסיפים לו דלגלג'], correct: 1 },
    { id: 'q6', prompt: `בגלאי שתי האחדות, מצב S1 קולט ${ltr('X = 0')}. לאיזה מצב עוברים?`, options: ['S0', 'S1'], correct: t11.rows[(1 << 1) | 0].next! },
    { id: 'q7', prompt: 'מהי משוואת היציאה Z המינימלית בגלאי שתי האחדות?', options: [ltr("A'X"), ltr('A + X'), ltr(Z_11), ltr('X')], correct: 2 },
  ],
}

const l2: Lesson = {
  id: 'sw-8-l2', stage: STAGE, order: 2,
  title: 'דלגלגי T ו-JK בקצרה', minutes: 12,
  blurb: 'איך מתכננים עם דלגלגי T ו-JK: טבלת עירור, מונה, ו-Don\'t Care.',
  source: syl(9),
  steps: [
    {
      id: 't', kind: 'explain',
      text: `בדלגלג T יש כניסה אחת. כש-${ltr('T = 0')} הערך נשמר, וכש-${ltr('T = 1')} הוא מתהפך בקצה השעון. כלומר ${ltr('Q+ = T ⊕ Q')}: זה בדיוק מה שמונה צריך, כי ביט במונה מתהפך או נשאר.`,
    },
    widgetStep({
      id: 'toy-t', widget: 'GateToy',
      prompt: `הנורה היא ${ltr('Q+')}, הערך אחרי קצה השעון. נסו את ארבעת הצירופים של T ו-Q וראו מתי הערך מתהפך.`,
      config: { vars: ['T', 'Q'], expr: { fn: v => ((v.T ^ v.Q) as 0 | 1), display: 'T ⊕ Q' } },
      goal: { kind: 'all-rows' }, example: { inputs: { T: 1, Q: 1 }, tried: [0, 1, 2, 3] },
    }),
    {
      id: 't-need', kind: 'check',
      prompt: `הדלגלג T מחזיק ${ltr('Q = 1')}, ורוצים ש-${ltr('Q+ = 0')}. מה צריך להיות T?`,
      options: [tv(1, 0), tv(1, 1), 'T לא משנה'],
      correct: 0,
      feedback: [
        `המעבר מ-1 ל-0 הוא שינוי, ולכן הדלגלג צריך להתהפך: ${tv(1, 0)}.`,
        `${tv(1, 1)} שומר על הערך: Q נשאר 1, ולא עובר ל-0.`,
        'ב-T הכניסה תמיד קובעת: ללא T הדלגלג לא יודע אם להתהפך או לשמור.',
      ],
    },
    {
      id: 'exc', kind: 'explain',
      text: `בתכנון הולכים הפוך: נתון המעבר מ-Q ל-${ltr('Q+')}, ומחשבים איזו כניסה גורמת לו. זו טבלת עירור. ב-T: ${ltr('0 → 0')} דורש ${tv(0, 0)}, ${ltr('0 → 1')} דורש ${tv(0, 1)}, ${ltr('1 → 0')} דורש ${tv(1, 0)}, ו-${ltr('1 → 1')} דורש ${tv(1, 1)}. בקיצור, T שווה 1 בדיוק כשהביט משתנה.`,
    },
    {
      id: 'hold', kind: 'check-number',
      prompt: `מהו T במעבר ${ltr('1 → 1')}, כלומר כשהביט נשאר 1? (0 או 1)`,
      answer: '0', compute: () => x(excitation('T', 1, 1)[0]),
      feedbackWrong: 'הביט לא משתנה. T שווה 1 רק כשהביט צריך להתהפך.',
    },
    widgetStep({
      id: 'walk-cnt', widget: 'StateWalker',
      prompt: `זה מונה מודולו 4 עם הפעלה ${ltr('X')}. לחצו על 1 כמה פעמים וראו את המצב עולה ואת Z, שהופך ל-1 במצב S3. לחיצה על 0 משאירה את המצב.`,
      config: { table: CNT4, kind: 'moore' },
    }),
    {
      id: 'after3', kind: 'check',
      prompt: `המונה במצב S0. באיזה מצב הוא נמצא אחרי שלוש פעימות עם ${ltr('X = 1')}?`,
      options: ['S0', 'S1', 'S2', 'S3'],
      correct: afterOnes(tCnt, 3),
      feedback: [
        'זה יקרה רק אחרי ארבע פעימות, כשהמונה גולש בחזרה ל-S0.',
        `זה המצב אחרי פעימה אחת בלבד. כל פעימה עם ${ltr('X = 1')} מקדמת מצב אחד, ויש שלוש פעימות.`,
        'זה המצב אחרי שתי פעימות. עוד פעימה מקדמת אותו.',
        'S0 עולה ל-S1, ל-S2 ואז ל-S3: שלוש פעימות, שלושה צעדים.',
      ],
    },
    {
      id: 'tdesign', kind: 'explain',
      text: `בתכנון עם T, בכל משתנה מצב ${ltr('T')} שווה 1 בשורות שבהן הוא משתנה. במונה, B משתנה בכל פעימה: ${ltr(`TB = ${TB_CNT}`)}. A משתנה רק במעבר מ-S1 ל-S2 ומ-S3 ל-S0, כש-${ltr('B = 1')} וגם ${ltr('X = 1')}: ${ltr(`TA = ${TA_CNT}`)}.`,
    },
    {
      id: 'tog', kind: 'try',
      prompt: `דלגלג T אחד: הביט ${ltr('A')} מתהפך כש-${ltr('X = 1')} ונשאר כש-${ltr('X = 0')}, והיציאה היא ${ltr('Z = A')}. כתבו את ${ltr('TA')} ואת Z.`,
      puzzle: { type: 'fsm-equations', show: 'table', machine: TOG1, ff: 'T' },
      hints: [
        { text: `${ltr('TA')} הוא 1 בשורות שבהן A משתנה: בין המצב הנוכחי למצב הבא.` },
        { text: 'A משתנה בכל פעם שהכניסה היא 1, בלי קשר לערך של A.' },
      ],
    },
    {
      id: 'jk', kind: 'explain',
      text: `ל-JK שתי כניסות: ${ltr('J = 1')} קובע 1, ${ltr('K = 1')} מאפס, שניהם 0 שומרים, ושניהם 1 מחליפים. טבלת העירור: ${ltr('0 → 0')}: ${jk(0, 0)}; ${ltr('0 → 1')}: ${jk(0, 1)}; ${ltr('1 → 0')}: ${jk(1, 0)}; ${ltr('1 → 1')}: ${jk(1, 1)}. ה-x הוא Don't Care.`,
    },
    {
      id: 'jk-hold', kind: 'check',
      prompt: `מה נדרש בכניסות JK כדי שביט ששווה 1 יישאר 1?`,
      options: [jk(1, 1), jk(0, 0), jk(0, 1), jk(1, 0)],
      correct: 0,
      feedback: [
        `${ltr('K = 0')} מבטיח שלא מאפסים, ו-J חופשי: ${ltr('J = 1')} קובע 1, ו-${ltr('J = 0')} שומר.`,
        `${ltr('K')} לא יכול להיות חופשי: עם ${ltr('K = 1')} וגם ${ltr('J = 0')} הביט היה מתאפס. כדי לשמור על 1 חייבים ${ltr('K = 0')}.`,
        `${ltr('J = 1')} לא מספיק: עם ${ltr('K = 1')} הדלגלג מחליף ערך והביט עובר ל-0. ${ltr('K')} חייב להיות 0.`,
        `${ltr('K = 1')} מאפס את הביט, והוא היה יורד ל-0.`,
      ],
    },
    {
      id: 'jk-row', kind: 'check',
      prompt: `במונה עד 3 עם JK, בקידוד ${ltr('S0 = 00')}, ${ltr('S1 = 01')}, ${ltr('S2 = 10')}, המצב הנוכחי הוא S1 והכניסה ${ltr('X = 1')}. המצב הבא הוא S2. מה צריכים ${ltr('JA')} ו-${ltr('KB')}?`,
      options: [ltr(`JA = ${jkA}, KB = ${jkB}`), ltr('JA = 0, KB = 1'), ltr('JA = 1, KB = 0'), ltr('JA = 0, KB = 0')],
      correct: 0,
      feedback: [
        `A עובר מ-0 ל-1, ולכן ${ltr('J = 1')} ו-K חופשי. B עובר מ-1 ל-0, ולכן ${ltr('K = 1')} ו-J חופשי. השורה הזו מוסיפה ${ltr('x')} ב-${ltr('KA')} וב-${ltr('JB')}, ושורות של קוד שלא בשימוש מוסיפות עוד.`,
        `A חייב לעלות מ-0 ל-1, ולכן ${ltr('JA')} לא יכול להיות 0: עם ${ltr('J = 0')} הדלגלג לא עולה.`,
        `B חייב לרדת מ-1 ל-0, ולכן ${ltr('KB = 0')} לא מספיק: עם ${ltr('K = 0')} הדלגלג לא יורד.`,
        `שניהם צריכים להשתנות: A עולה ו-B יורד. עם ${ltr('J = 0')} וגם ${ltr('K = 0')} הדלגלג נשאר.`,
      ],
    },
    {
      id: 'recap', kind: 'recap',
      points: [
        `T: ${ltr('Q+ = T ⊕ Q')}. T שווה 1 בדיוק בשורות שבהן הביט משתנה.`,
        'JK: J קובע, K מאפס, 00 שומר, 11 מחליף. בטבלת העירור יש Don\'t Care.',
        `מונה מודולו 4 עם הפעלה: ${ltr(`TB = ${TB_CNT}`)} ו-${ltr(`TA = ${TA_CNT}`)}.`,
      ],
    },
  ],
  skipQuiz: [
    { id: 'q1', prompt: `מה קורה בדלגלג T כש-${ltr('T = 1')} בקצה השעון?`, options: ['הערך נשמר', 'הערך מתהפך', 'הערך מתאפס', 'הערך נקבע ל-1'], correct: 1 },
    { id: 'q2', prompt: 'איזו כניסה T נדרשת למעבר Q מ-0 ל-1?', options: [tv(0, 1), tv(0, 0)], correct: 0 },
    { id: 'q3', prompt: 'איזו כניסת JK נדרשת למעבר מ-1 ל-0?', options: [jk(0, 1), jk(1, 1), jk(0, 0), jk(1, 0)], correct: 3 },
    { id: 'q4', prompt: `מה קורה בדלגלג JK כש-${ltr('J = 1')} וגם ${ltr('K = 1')}?`, options: ['הערך נשמר', 'הערך מתהפך', 'המצב אסור', 'הערך נקבע ל-1'], correct: 1 },
    { id: 'q5', prompt: 'במונה מודולו 4 עם הפעלה X, מהי משוואת TB המינימלית?', options: [ltr('A'), ltr('B'), ltr(TB_CNT), ltr("X'")], correct: 2 },
    { id: 'q6', prompt: 'איזו כניסת JK נדרשת למעבר 0 ל-0?', options: [jk(0, 0), jk(1, 1), jk(0, 1), jk(1, 0)], correct: 0 },
    { id: 'q7', prompt: 'מהי משוואת הדלגלג T?', options: [ltr('Q+ = T'), ltr('Q+ = T ⊕ Q'), ltr("Q+ = Q'"), ltr('Q+ = T · Q')], correct: 1 },
  ],
}

const out0 = byOutputs(tSix)
const l3: Lesson = {
  id: 'sw-8-l3', stage: STAGE, order: 3,
  title: 'צמצום מצבים כחלק מהתכנון', minutes: 15,
  blurb: 'שיטת החלוקה במלואה, ולמה מצמצמים לפני הקידוד: פחות מצבים, פחות דלגלגים.',
  source: syl(10),
  steps: [
    {
      id: 'recall', kind: 'explain',
      text: 'ראיתם בשלב 7 שמצבים שאי אפשר להבדיל ביניהם מבחוץ הם שקולים. כאן נעשה את זה בשיטה שמוצאת את כל הקבוצות, על מכונה של שישה מצבים, ונשתמש בה בתוך תהליך התכנון, לפני הקידוד.',
    },
    {
      id: 'algo', kind: 'explain',
      text: 'שיטת החלוקה: קודם מחלקים את המצבים לפי וקטור היציאות שלהם. אחר כך מפצלים כל קבוצה שבה שני מצבים עוברים, באותה כניסה, לקבוצות שונות. חוזרים על הפיצול עד שאין עוד שינוי. הקבוצות שנשארות הן מחלקות השקילות.',
    },
    widgetStep({
      id: 'walk-six', widget: 'StateWalker',
      prompt: 'זו המכונה של שישה מצבים. הזינו כניסות וראו באילו מצבים Z שווה 1. אלה הם המצבים שנפרדים מהאחרים כבר בחלוקה הראשונה.',
      config: { table: SIX3, kind: 'moore' },
    }),
    {
      id: 'step0', kind: 'check',
      prompt: 'מהי החלוקה הראשונה של המצבים, לפי היציאות בלבד?',
      options: [partition(out0), partition(reduceStates(tSix)), ltr('{S0, S1, S2} {S3, S4, S5}'), ltr('{S0, S1} {S2, S3} {S4, S5}')],
      correct: 0,
      feedback: [
        `במצבים ${group(out0[1])} היציאה 1, ובכל האחרים 0. זו החלוקה לפי יציאות, לפני שבדקנו את המצבים הבאים.`,
        'זו החלוקה הסופית, אחרי הפיצולים. בצעד הראשון מסתכלים על היציאות בלבד.',
        'זו חלוקה לפי מיקום בטבלה. היציאות של המצבים בכל קבוצה כאן שונות זו מזו.',
        'גם זו חלוקה לפי מיקום, ולא לפי היציאות.',
      ],
    },
    {
      id: 'split', kind: 'check',
      prompt: `במצב S0 ובמצב S2 היציאה זהה. כש-${ltr('X = 0')} S0 עובר ל-${sName(tSix.rows[0].next!)} ו-S2 עובר ל-${sName(tSix.rows[4].next!)}. מה עושים לפי החלוקה הראשונה?`,
      options: ['מפצלים: הם עוברים לקבוצות שונות באותה כניסה', 'משאירים יחד: אותה יציאה מספיקה', 'מפצלים: הקידוד שלהם שונה', 'משאירים יחד: הם לא שכנים בדיאגרמה'],
      correct: splits(tSix, out0, 0, 2) ? 0 : 1,
      feedback: [
        `נכון: ${sName(tSix.rows[0].next!)} ו-${sName(tSix.rows[4].next!)} נמצאים בקבוצות שונות של החלוקה הראשונה, ולכן אפשר להבדיל בין S0 ל-S2 אחרי כניסה אחת.`,
        'אותה יציאה היא רק התנאי הראשון. שקילות דורשת גם שהמצבים הבאים יהיו באותן קבוצות.',
        'הקידוד לא משפיע על השקילות: הוא נבחר רק אחרי הצמצום.',
        'שכנות בדיאגרמה לא קובעת שקילות. מה שקובע הוא היציאות והקבוצות של המצבים הבאים.',
      ],
    },
    {
      id: 'classes', kind: 'check-number',
      prompt: 'אחרי שחוזרים על הפיצול עד שהחלוקה יציבה, כמה מחלקות שקילות יש למכונה בת ששת המצבים?',
      answer: '3', compute: () => String(reduceStates(tSix).length),
      feedbackWrong: `בחלוקה לפי היציאות יש ${out0.length} קבוצות, אבל זו רק ההתחלה. בדקו אם קבוצה גדולה מתפצלת לפי המצבים הבאים.`,
    },
    {
      id: 'try-par', kind: 'try',
      prompt: 'זו מכונת זוגיות: היא סופרת אם מספר האחדות עד כה זוגי או אי-זוגי, אבל לכל זוגיות יש בה שני מצבים. חלקו את המצבים לקבוצות של מצבים שקולים: התחילו מהיציאות, ואז בדקו את המצבים הבאים.',
      puzzle: { type: 'state-reduce', show: 'table', machine: PAR4 },
      hints: [
        { text: 'לפי היציאות יש שתי קבוצות. בדקו אם המצבים הבאים של חברי כל קבוצה נמצאים בקבוצות זהות.' },
        { text: 'בתוך כל קבוצה, שני חבריה עוברים בכל כניסה לאותן קבוצות, ולכן אין פיצול.' },
      ],
    },
    {
      id: 'pipeline', kind: 'explain',
      text: 'תהליך התכנון המלא: תיאור מילולי, דיאגרמת מצבים וטבלה, צמצום, קידוד, ורק אז משוואות. מצמצמים לפני הקידוד, כי מספר הדלגלגים נקבע לפי מספר המצבים. אחרי הצמצום מקודדים את המחלקות ב-n ביטים, כש-n הקטן ביותר שמקיים ' + ltr('2^n ≥ k') + ', כש-' + ltr('k') + ' הוא מספר המחלקות.',
    },
    {
      id: 'order', kind: 'check',
      prompt: 'למה מצמצמים את המצבים לפני בחירת הקידוד?',
      options: [
        'אחרי הצמצום יש פחות מצבים, ולפעמים פחות ביטי קידוד, פחות דלגלגים ופחות משתנים במפות',
        'הצמצום משנה את סוג הדלגלג שאפשר להשתמש בו',
        'אי אפשר לכתוב משוואות לפני שהמצבים צומצמו',
        'הצמצום מבטל את הצורך בשעון',
      ],
      correct: 0,
      feedback: [
        `נכון. למשל, 6 מצבים דורשים ${ffCount(6)} דלגלגים, ושלוש מחלקות דורשות ${ffCount(reduceStates(tSix).length)}: המפות קטנות במשתנה אחד: מארבעה משתנים לשלושה.`,
        'סוג הדלגלג נבחר בנפרד, ואפשר לתכנן את אותה מכונה עם D, T או JK.',
        'אפשר לכתוב משוואות גם למכונה לא מצומצמת. פשוט היא תהיה גדולה מהנדרש.',
        'השעון נדרש בכל מכונה סינכרונית, גם אחרי צמצום.',
      ],
    },
    {
      id: 'savings', kind: 'explain',
      text: `ששת המצבים דורשים ${ffCount(6)} דלגלגים, ושלוש המחלקות דורשות ${ffCount(reduceStates(tSix).length)}. לכן המפות הן של ${ltr(`${ffCount(reduceStates(tSix).length)}`)} משתני מצב ועוד כניסה, ולא של ${ffCount(6)}. גם משוואות קצרות יותר וגם דלגלג חסוך הם רווח אמיתי.`,
    },
    {
      id: 'ff-after', kind: 'check-number',
      prompt: 'למכונה 6 מצבים ואחרי הצמצום נשארו 3 מחלקות. כמה דלגלגים מספיקים?',
      answer: '2', compute: () => String(ffCount(reduceStates(tSix).length)),
      feedbackWrong: `n דלגלגים מקודדים עד ${ltr('2^n')} מצבים. מצאו את ה-n הקטן ביותר שמתאים ל-3 מחלקות.`,
    },
    {
      id: 'one-ff', kind: 'check',
      prompt: 'למכונה של 4 מצבים התברר שיש בה שתי מחלקות שקילות בלבד. אפשר לממש אותה עם דלגלג אחד?',
      options: ['כן: שתי מחלקות מקודדות בביט אחד', 'לא: 4 מצבים תמיד דורשים שני דלגלגים', 'כן, אבל רק בדלגלג JK', 'לא: דלגלג אחד לא מחזיק יציאה'],
      correct: ffCount(2) === 1 ? 0 : 1,
      feedback: [
        'נכון: אחרי הצמצום יש שני מצבים, ודלגלג אחד מחזיק ביט אחד.',
        'ארבעה מצבים לא מצומצמים דורשים שניים, אבל המכונה המצומצמת מתנהגת אותו דבר עם שני מצבים בלבד.',
        'כל סוג דלגלג מחזיק ביט אחד, ולכן הסוג לא משנה כאן.',
        'היציאה היא פונקציה צירופית של המצב והכניסה: היא לא נשמרת בדלגלג.',
      ],
    },
    widgetStep({
      id: 'xor', widget: 'GateToy',
      prompt: `אחרי הצמצום, מכונת הזוגיות של ארבעה מצבים נעשית דלגלג אחד ${ltr('A')}, וכניסה ${ltr('X')}. המצב הבא הוא ${ltr('A+ = A ⊕ X')}: מצאו צירוף שבו המצב הבא הוא 1.`,
      config: { vars: ['A', 'X'], expr: { fn: v => ((v.A ^ v.X) as 0 | 1), display: 'A ⊕ X' } },
      goal: { kind: 'output', value: 1 }, example: { inputs: { A: 0, X: 1 }, tried: [1] },
    }),
    {
      id: 'recap', kind: 'recap',
      points: [
        'שיטת החלוקה: מחלקים לפי יציאות, מפצלים לפי המצבים הבאים, וחוזרים עד שאין שינוי.',
        'מצמצמים לפני הקידוד: המחלקות הן המצבים של המכונה הסופית.',
        `n דלגלגים מקודדים עד ${ltr('2^n')} מצבים, ולכן צמצום יכול לחסוך דלגלג.`,
        'מכונה שמצטמצמת לשני מצבים נבנית בדלגלג אחד.',
      ],
    },
  ],
  skipQuiz: [
    { id: 'q1', prompt: 'כמה דלגלגים נדרשים לקידוד של 5 מצבים?', options: ['2', '3', '4', '5'], correct: 1 },
    { id: 'q2', prompt: 'כמה דלגלגים נדרשים לקידוד של 8 מצבים?', options: ['2', '3', '4', '8'], correct: 1 },
    { id: 'q3', prompt: 'כמה דלגלגים נדרשים לקידוד של 9 מצבים?', options: ['3', '4', '8', '9'], correct: 1 },
    { id: 'q4', prompt: 'במה מתחילה שיטת החלוקה?', options: ['חלוקה לפי היציאות', 'חלוקה לפי הקידוד', 'חלוקה לפי המצבים הבאים', 'כתיבת משוואות D'], correct: 0 },
    { id: 'q5', prompt: 'מתי עוצרים את הפיצול בשיטת החלוקה?', options: ['כשכל קבוצה כוללת שני מצבים', 'כשאין קבוצה שמתפצלת עוד', 'אחרי פיצול אחד', 'כשיש קבוצה אחת'], correct: 1 },
    { id: 'q6', prompt: 'מכונה שמצטמצמת לשני מצבים. כמה דלגלגים מספיקים לה?', options: ['1', '2', '3', '4'], correct: 0 },
    { id: 'q7', prompt: 'מה סדר הפעולות בתכנון מכונה?', options: ['משוואות, צמצום, קידוד', 'צמצום, קידוד, משוואות', 'קידוד, משוואות, צמצום', 'קידוד, צמצום, משוואות'], correct: 1 },
  ],
}

export const lessons: Lesson[] = [l1, l2, l3]

export const figures: Figures = {}
