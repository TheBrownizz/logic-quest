import type { Room } from '../types'
import { ltr } from './helpers'

const Qn = ltr("Q'")

/**
 * Stage 6 rooms. The first two are samples that tests/e2e/seq.spec.ts solves:
 * keep their ids, puzzles and order (new rooms come after them). Every waveform answer is computed by
 * src/logic/waveform.ts; the validator rejects a forbidden SR input and any race.
 */
export const stage6Rooms: Room[] = [
  {
    id: 'sw-6-r1', title: 'JK בקצה עולה',
    intro: `דלגלג JK רגיש לקצה עולה של השעון, ו-${ltr('Q = 0')} לפני העמודה הראשונה. ציירו את Q בכל עמודה. בין שני קצוות עולים היציאה לא זזה, גם כשהכניסות משתנות.`,
    puzzle: {
      type: 'waveform', kind: 'ff-JK', q0: 0,
      clk: [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0],
      inputs: { J: [1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1], K: [1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1] },
    },
    hints: [
      { text: 'מצאו את העמודות שבהן השעון עולה מ-0 ל-1. רק שם Q יכול להשתנות.' },
      { text: `בכל קצה עולה קראו את J ו-K שבעמודה שלפניו. ${ltr('J = K = 1')} הופך את Q.` },
    ],
  },
  {
    id: 'sw-6-r2', title: 'מי הרכיב?',
    intro: 'בשרטוט שתי כניסות, D ו-E, שני שערי AND, מהפך, ושני שערי NOR שמחוברים זה לזה במשוב.',
    puzzle: {
      type: 'identify',
      question: 'איזה רכיב זיכרון ממומש בשרטוט?',
      options: ['D Latch רגיש לרמה גבוהה', 'D Flip-Flop רגיש לקצה עולה', 'SR Latch בלי Enable', 'T Latch רגיש לרמה גבוהה', 'JK Flip-Flop רגיש לקצה עולה', 'רכיב Master-Slave'],
      correct: 0,
      schematic: {
        parts: [
          { id: 'D', kind: 'in', label: 'D', at: [0, 0] },
          { id: 'E', kind: 'in', label: 'E', at: [0, 1] },
          { id: 'inv', kind: 'NOT', at: [1, 0] },
          { id: 'g1', kind: 'AND', at: [2, 1 / 6] },
          { id: 'g2', kind: 'AND', at: [2, 11 / 6] },
          { id: 'L', kind: 'latch', gate: 'NOR', at: [3.4, 1] },
          { id: 'Q', kind: 'out', label: 'Q', at: [4.4, 1 / 3] },
          { id: 'Qn', kind: 'out', label: "Q'", at: [4.4, 5 / 3] },
        ],
        wires: [
          { from: 'D', to: 'inv' }, { from: 'inv', to: 'g1.0' }, { from: 'E', to: 'g1.1', viaX: 0.45 }, { from: 'E', to: 'g2.0', viaX: 0.45 }, { from: 'D', to: 'g2.1' },
          { from: 'g1', to: 'L.a' }, { from: 'g2', to: 'L.b' }, { from: 'L.Q', to: 'Q' }, { from: 'L.Qn', to: 'Qn' },
        ],
        frame: { from: [0.75, -0.3], to: [3.95, 2.3] },
      },
    },
    hints: [
      { text: `כש-${ltr('E = 0')} שני שערי ה-AND מוציאים 0, ולכן הנעילה שומרת את ערכה.` },
      { text: `כש-${ltr('E = 1')} שער אחד מקבל את D ושני את ההפך שלו: אין כאן צירוף אסור.` },
    ],
  },
  {
    id: 'sw-6-r3', title: 'Latch D: הנעילה עוקבת',
    intro: `נעילת D פתוחה כל זמן ש-${ltr('CLK = 1')}: אז Q עוקב אחרי D בכל עמודה, גם באמצע שלב השעון. כש-${ltr('CLK = 0')} הערך האחרון נשמר. ${ltr('Q = 0')} לפני העמודה הראשונה. ציירו את Q.`,
    puzzle: {
      type: 'waveform', kind: 'latch-D', q0: 0,
      clk: [0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0],
      inputs: { D: [0, 1, 1, 0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1] },
    },
    hints: [
      { text: 'סמנו קודם את העמודות שבהן השעון 1. רק בהן Q שווה ל-D של אותה עמודה.' },
      { text: 'בעמודות שבהן השעון 0, Q שווה לערך האחרון שהיה לו כשהשעון עוד היה 1.' },
    ],
  },
  {
    id: 'sw-6-r4', title: 'Flip-Flop D: אותו שעון, אחרת',
    intro: `אותם שעון ואותו D כמו בחדר הקודם, אבל כאן דלגלג D רגיש לקצה עולה, ו-${ltr('Q = 0')} בהתחלה. הוא דוגם את D רק בקצה, ומציג את הערך שנדגם מהעמודה שאחרי הקצה. ציירו את Q ושימו לב במה היא שונה מנעילה.`,
    puzzle: {
      type: 'waveform', kind: 'ff-D', q0: 0,
      clk: [0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0],
      inputs: { D: [0, 1, 1, 0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1] },
    },
    hints: [
      { text: 'מצאו את הקצוות העולים של השעון. בין קצה לקצה Q לא משתנה, גם כש-D משתנה.' },
      { text: 'בכל קצה עולה קראו את D שבעמודה שלפניו: זה הערך שיופיע ב-Q מהעמודה שבה השעון עלה.' },
    ],
  },
  {
    id: 'sw-6-r5', title: 'Latch SR משוער',
    intro: `נעילת SR עם כניסת שעון E מגיבה ל-S ול-R רק כש-${ltr('E = 1')}. כש-${ltr('E = 0')} היא מתעלמת מהם. ${ltr('Q = 0')} בהתחלה. ציירו את Q, ושימו לב לעמודות שבהן הכניסות פעילות אבל השעון כבוי.`,
    puzzle: {
      type: 'waveform', kind: 'latch-SR', q0: 0,
      clk: [0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0],
      inputs: { S: [0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0], R: [0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0] },
    },
    hints: [
      { text: `בעמודה שבה ${ltr('E = 1')}: ${ltr('S = 1')} מציב 1, ${ltr('R = 1')} מאפס, ושניהם 0 משאירים את Q כמו שהוא.` },
      { text: 'בעמודה שבה S פעיל אבל E כבוי Q לא משתנה.' },
    ],
  },
  {
    id: 'sw-6-r6', title: 'T Flip-Flop: מתג הפיכה',
    intro: `בדלגלג T, ערך ${ltr('T = 1')} בקצה העולה הופך את Q, וערך ${ltr('T = 0')} משאיר אותו. ${ltr('Q = 0')} בהתחלה. ציירו את Q. כמה קצוות עולים יש, ובכמה מהם T היה 1?`,
    puzzle: {
      type: 'waveform', kind: 'ff-T', q0: 0,
      clk: [0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0],
      inputs: { T: [0, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0] },
    },
    hints: [
      { text: 'רק בקצה עולה בודקים את T, והבדיקה היא של העמודה שלפני הקצה.' },
      { text: `אם ${ltr('T = 1')} בעמודה שלפני הקצה, Q הופך מהערך הקודם שלו. אחרת הוא נשאר.` },
    ],
  },
  {
    id: 'sw-6-r7', title: 'JK בשרטוט: מה זה?',
    intro: `בשרטוט שלוש כניסות: J, K ושעון C. שני שערי AND עם שלוש כניסות מזינים נעילת NOR, ויציאות הנעילה חוזרות אל שערי ה-AND. שימו לב לאיזה שער חוזר Q ולאיזה ${Qn}.`,
    puzzle: {
      type: 'identify',
      question: 'איזה רכיב זיכרון ממומש בשרטוט?',
      options: [
        'JK Latch רגיש לרמה, עם משוב מהיציאות',
        'JK Flip-Flop רגיש לקצה עולה',
        'SR Latch משוער בלי משוב',
        'D Latch רגיש לרמה גבוהה',
        'T Flip-Flop רגיש לקצה יורד',
        'SR Latch בלי שעון, עם כניסות פעילות בנמוך',
      ],
      correct: 0,
      schematic: {
        parts: [
          { id: 'K', kind: 'in', label: 'K', at: [0, 0] },
          { id: 'C', kind: 'in', label: 'C', at: [0, 1] },
          { id: 'J', kind: 'in', label: 'J', at: [0, 2] },
          { id: 'g1', kind: 'AND', inputs: 3, at: [2, 0.4] },
          { id: 'g2', kind: 'AND', inputs: 3, at: [2, 1.6] },
          { id: 'L', kind: 'latch', gate: 'NOR', at: [3.4, 1] },
          { id: 'Q', kind: 'out', label: 'Q', at: [4.4, 1 / 3] },
          { id: 'Qn', kind: 'out', label: "Q'", at: [4.4, 5 / 3] },
        ],
        wires: [
          { from: 'K', to: 'g1.0' }, { from: 'C', to: 'g1.1', viaX: 0.45 }, { from: 'C', to: 'g2.1', viaX: 0.45 }, { from: 'J', to: 'g2.0' },
          { from: 'g1', to: 'L.a' }, { from: 'g2', to: 'L.b' },
          { from: 'L.Q', to: 'g1.2', viaY: -0.6 }, { from: 'L.Qn', to: 'g2.2', viaY: 2.6 },
          { from: 'L.Q', to: 'Q' }, { from: 'L.Qn', to: 'Qn' },
        ],
        frame: { from: [0.75, -0.3], to: [3.95, 2.3] },
      },
    },
    hints: [
      { text: 'אין משולש שעון ואין שני שלבים: השעון C נכנס כרמה אל שערי ה-AND, ולכן הרכיב פתוח כל זמן ש-C הוא 1.' },
      { text: 'הכניסות J ו-K מקבלות משוב מהיציאות, כמו ב-JK: זה מה שמבדיל אותו מנעילת SR.' },
    ],
  },
  {
    id: 'sw-6-r8', title: 'שערי NAND ושעון',
    intro: `בשרטוט כניסות S, R ו-E. שני שערי NAND מקדימים מזינים נעילה משני שערי NAND. שימו לב: בכניסות S ו-R הרכיב פועל בגבוה, ואילו הנעילה שבלב שלו פועלת בנמוך.`,
    puzzle: {
      type: 'identify',
      question: 'איזה רכיב זיכרון ממומש בשרטוט?',
      options: [
        `SR Latch משוער מ-NAND, כניסות S ו-R פעילות בגבוה כש-${ltr('E = 1')}`,
        'SR Latch בלי Enable, כניסות פעילות בנמוך',
        'SR Latch משוער מ-NOR',
        'D Latch רגיש לרמה גבוהה',
        'SR Flip-Flop רגיש לקצה עולה',
        'JK Latch רגיש לרמה',
      ],
      correct: 0,
      schematic: {
        parts: [
          { id: 'S', kind: 'in', label: 'S', at: [0, 0] },
          { id: 'E', kind: 'in', label: 'E', at: [0, 1] },
          { id: 'R', kind: 'in', label: 'R', at: [0, 2] },
          { id: 'g1', kind: 'NAND', at: [2, 1 / 6] },
          { id: 'g2', kind: 'NAND', at: [2, 11 / 6] },
          { id: 'L', kind: 'latch', gate: 'NAND', at: [3.4, 1] },
          { id: 'Q', kind: 'out', label: 'Q', at: [4.4, 1 / 3] },
          { id: 'Qn', kind: 'out', label: "Q'", at: [4.4, 5 / 3] },
        ],
        wires: [
          { from: 'S', to: 'g1.0' }, { from: 'E', to: 'g1.1', viaX: 0.45 }, { from: 'E', to: 'g2.0', viaX: 0.45 }, { from: 'R', to: 'g2.1' },
          { from: 'g1', to: 'L.a' }, { from: 'g2', to: 'L.b' }, { from: 'L.Q', to: 'Q' }, { from: 'L.Qn', to: 'Qn' },
        ],
        frame: { from: [0.75, -0.3], to: [3.95, 2.3] },
      },
    },
    hints: [
      { text: `כש-${ltr('E = 0')} שני שערי ה-NAND המקדימים מוציאים 1, וזה מצב ההחזקה של נעילת NAND.` },
      { text: 'בדקו את סוג השערים: כולם NAND, ואין כאן שעון עם משולש.' },
    ],
  },
  {
    id: 'sw-6-r9', title: 'איזה קצה? איזו רמה?',
    intro: 'בשרטוט בלוק אחד עם כניסת D וכניסת שעון, ויציאות Q ו-Q׳. הסימן בכניסת השעון, משולש או בועה, קובע מתי הרכיב דוגם את D.',
    puzzle: {
      type: 'identify',
      question: 'איזה רכיב זיכרון מתואר בשרטוט?',
      options: [
        'D Flip-Flop רגיש לקצה יורד',
        'D Flip-Flop רגיש לקצה עולה',
        'D Latch רגיש לרמה נמוכה',
        'D Latch רגיש לרמה גבוהה',
        'T Flip-Flop רגיש לקצה יורד',
        'JK Flip-Flop רגיש לקצה יורד',
      ],
      correct: 0,
      schematic: {
        parts: [
          { id: 'D', kind: 'in', label: 'D', at: [0, 0] },
          { id: 'C', kind: 'in', label: 'CLK', at: [0, 1] },
          { id: 'F', kind: 'ff', ff: 'D', clock: 'fall', at: [1.6, 0.5] },
          { id: 'Q', kind: 'out', label: 'Q', at: [3.2, 0.2] },
          { id: 'Qn', kind: 'out', label: "Q'", at: [3.2, 0.8] },
        ],
        wires: [{ from: 'D', to: 'F.D' }, { from: 'C', to: 'F.C' }, { from: 'F.Q', to: 'Q' }, { from: 'F.Qn', to: 'Qn' }],
      },
    },
    hints: [
      { text: 'משולש בכניסת השעון אומר "רגיש לקצה". בלי משולש הרכיב רגיש לרמה.' },
      { text: 'בועה ליד המשולש אומרת שהקצה הוא היורד, מ-1 ל-0.' },
    ],
  },
]
