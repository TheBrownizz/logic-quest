import type { Card } from '../types'
import { cardsFor, ltr } from './helpers'
import { syl } from './syllabus'
import { simulateMachine, FIVE, FOUR, MEALY01, SIX, classCount, minFlipFlops } from './stage7-rooms'
import { tableOf } from '../../ui/lab/seqLogic'
import { isMoore } from '../../logic/fsm'
import { PARITY } from './stage7-rooms'

const { claim, mcq } = cardsFor('sw-7-fsm')
const SEQ = syl(9)
const SIMPLIFY = syl(10)

type Six = [string, string, string, string, string, string]
/** The index of `value` among `options` (the right answer is computed, then looked up). */
const at = (options: Six, value: string | number): number => {
  const i = options.indexOf(String(value))
  if (i < 0) throw new Error(`answer ${value} is not among the options`)
  return i
}

const flipFlopsFor = (states: number) => Math.max(1, Math.ceil(Math.log2(states)))
const m1o: Six = ['2', '3', '4', '6', '8', '16']
const m2o: Six = ['6', '8', '12', '16', '24', '32']
const m3o: Six = ['1', '2', '3', '4', '5', '6']
const m7o: Six = ['0', '1', '2', '3', '4', '5']
const m5o: Six = ['00110', '01001', '01100', '10010', '11011', '00000']
const m6o: Six = ['1', '2', '3', '4', '5', '6']

/** Stage 7 cards. Every number is computed from src/logic; tests/content/stage7.test.ts re-derives them. */
export const stage7Cards: Card[] = [
  claim('sw-7-c1', {
    text: 'במכונת Moore היציאה תלויה רק במצב הנוכחי, ולא בכניסה באותו רגע.',
    isTrue: true,
    reasons: [
      'במכונת Moore לכל מצב יש ערך יציאה אחד, וכותבים אותו בתוך עיגול המצב',
      'במכונת Moore היציאה נכתבת על החצים, יחד עם הכניסה',
      'למכונת Moore אין כניסות בכלל, ולכן היציאה קבועה',
    ],
    correctReason: 0,
    examReason: 'ב-Moore היציאה היא פונקציה של המצב בלבד',
    knowledge: 'Moore: היציאה נקבעת מהמצב בלבד ונכתבת בעיגול. Mealy: היציאה תלויה גם בכניסה ונכתבת על החץ.',
    source: syl(9),
  }),
  claim('sw-7-c2', {
    text: 'במכונת Mealy היציאה נקבעת מהמצב הנוכחי בלבד, בדיוק כמו ב-Moore.',
    isTrue: false,
    reasons: [
      'ב-Mealy היציאה נכתבת על החץ, ולכן אותו מצב יכול לתת יציאות שונות בכניסות שונות',
      'ב-Mealy הכניסה משפיעה רק על המצב הבא, והיציאה נשארת קבועה בכל מצב',
      'ב-Mealy היציאה מחושבת רק אחרי שהמכונה כבר עברה למצב הבא',
    ],
    correctReason: 0,
    examReason: 'ב-Mealy היציאה תלויה במצב וגם בכניסה.',
    knowledge: 'טבלת Mealy יכולה להראות יציאות שונות בשתי שורות של אותו מצב. בטבלת Moore הן תמיד שוות.',
    source: SEQ,
  }),
  claim('sw-7-c3', {
    text: 'בטבלת מצבים של מכונת Moore, בשתי שורות של אותו מצב מופיעה אותה יציאה.',
    isTrue: true,
    reasons: [
      'היציאה היא פונקציה של המצב בלבד, והשורות של אותו מצב נבדלות רק בכניסה',
      'שתי השורות של אותו מצב מובילות תמיד לאותו מצב הבא',
      'ב-Moore הטבלה מכילה עמודת יציאה אחת לכל המצבים יחד',
    ],
    correctReason: 0,
    examReason: 'שורות של אותו מצב נבדלות רק בכניסה, והיציאה לא תלויה בה.',
    knowledge: 'כך בודקים אם טבלה היא Moore: לכל מצב, כל השורות שלו נותנות אותה יציאה.',
    source: SEQ,
  }),
  claim('sw-7-c4', {
    text: `בטבלת מצבים של מכונה עם 2 משתני מצב ושתי כניסות יש 8 שורות.`,
    isTrue: false,
    reasons: [
      `מספר השורות הוא ${ltr('2^(2+2) = 16')}: שורה לכל צירוף של משתני המצב והכניסות`,
      'מספר השורות שווה למספר המצבים, כלומר 4, ועוד שורה לכל כניסה',
      'לכל מצב יש שורה אחת, ושתי הכניסות מופיעות כעמודות בלבד',
    ],
    correctReason: 0,
    examReason: 'שני משתני מצב נותנים 4 מצבים, ושתי כניסות נותנות 4 צירופים: 16 שורות.',
    knowledge: `שורה לכל זוג של מצב וצירוף כניסות: ${ltr('2^(n+k)')}, כש-n משתני מצב ו-k כניסות.`,
    source: SEQ,
  }),
  claim('sw-7-c5', {
    text: `מכונה עם 5 מצבים שאין בה מצבים שקולים דורשת לפחות ${flipFlopsFor(5)} דלגלגים.`,
    isTrue: true,
    reasons: [
      `שני דלגלגים מקודדים עד 4 מצבים, ושלושה דלגלגים מקודדים עד 8`,
      'כל מצב דורש דלגלג משלו, ולכן 5 מצבים דורשים 5 דלגלגים',
      'מספר הדלגלגים שווה למספר הכניסות ועוד מספר היציאות',
    ],
    correctReason: 0,
    examReason: `${ltr('2^2 = 4 < 5 ≤ 2^3')}, ולכן שלושה דלגלגים.`,
    knowledge: `n דלגלגים שומרים עד ${ltr('2^n')} מצבים, ולכן צריך ${ltr('⌈log₂ N⌉')} דלגלגים ל-N מצבים.`,
    source: SIMPLIFY,
  }),
  claim('sw-7-c6', {
    text: 'אם לשני מצבים במכונה יש אותה יציאה, אפשר תמיד למזג אותם למצב אחד.',
    isTrue: false,
    reasons: [
      'מיזוג דורש גם שבכל כניסה שניהם יעברו למצבים שקולים, ולא רק שהיציאה תהיה שווה',
      'אפשר למזג רק מצבים שהמצב הבא שלהם זהה בכל הכניסות',
      'מיזוג אפשרי רק במכונת Mealy ולא ב-Moore',
    ],
    correctReason: 0,
    examReason: 'יציאה שווה היא תנאי הכרחי בלבד. צריך גם מעברים לקבוצות שקולות.',
    knowledge: 'שני מצבים שקולים אם יש להם אותה יציאה ובכל כניסה הם עוברים למצבים שקולים.',
    source: SIMPLIFY,
  }),
  claim('sw-7-c7', {
    text: 'בטבלת מצבים של הקורס משתנה המצב הראשון הוא ה-MSB של קוד המצב, והכניסה היא ה-LSB של מספר השורה.',
    isTrue: true,
    reasons: [
      'השורות מסודרות לפי קוד המצב ואחריו הכניסה, כמו מספר בינארי אחד',
      'הכניסה היא הביט הגבוה, ולכן שורות של אותה כניסה עוקבות',
      'הסדר נקבע לפי אורך השם של המשתנה',
    ],
    correctReason: 0,
    examReason: 'קוד המצב והכניסה יוצרים יחד אינדקס שורה, והכניסה בביט הנמוך.',
    knowledge: `לדוגמה, עם משתני מצב A ו-B וכניסה X: שורה ${ltr('ABX = 101')} היא שורה 5, מצב ${ltr('S2')} עם ${ltr('X = 1')}.`,
    source: SEQ,
  }),
  claim('sw-7-c8', {
    text: 'בדיאגרמת מצבים של Mealy כותבים את היציאה בתוך עיגול המצב.',
    isTrue: false,
    reasons: [
      'ב-Mealy היציאה תלויה בכניסה, ולכן היא נכתבת על החץ ליד הכניסה',
      'ב-Mealy העיגול מכיל רק את מספר הדלגלג',
      'ב-Mealy אין יציאות בדיאגרמה, ורק הטבלה מראה אותן',
    ],
    correctReason: 0,
    examReason: `יציאה שתלויה בכניסה נכתבת על החץ, בצורה ${ltr('x/z')}.`,
    knowledge: 'Moore: היציאה בעיגול. Mealy: על החץ, בפורמט כניסה/יציאה.',
    source: SEQ,
  }),
  claim('sw-7-c9', {
    text: `מכונה עם 4 מצבים מקודדים בשני ביטים דורשת תמיד שני דלגלגים, גם אחרי מיזוג מצבים שקולים.`,
    isTrue: false,
    reasons: [
      `אחרי מיזוג עשויים להישאר ${classCount(FOUR)} מצבים בלבד, ואז דלגלג אחד מספיק`,
      'מיזוג מצבים מקטין את מספר הכניסות אבל לא את מספר המצבים',
      'כל מצב מקודד בדלגלג משלו ולכן אי אפשר לחסוך',
    ],
    correctReason: 0,
    examReason: 'מכונה מצומצמת עם 2 מצבים נשמרת בדלגלג אחד.',
    knowledge: `מספר הדלגלגים נקבע לפי המכונה המצומצמת: ${ltr('⌈log₂ k⌉')} כש-k מספר המצבים אחרי מיזוג.`,
    source: SIMPLIFY,
  }),
  claim('sw-7-c10', {
    text: 'במכונת Mealy שינוי של הכניסה בלבד, בלי שהמצב השתנה, יכול לשנות את היציאה.',
    isTrue: true,
    reasons: [
      'היציאה היא פונקציה של המצב וגם של הכניסה, ולכן כניסה אחרת יכולה לתת יציאה אחרת באותו מצב',
      'שינוי הכניסה מעביר את המכונה למצב אחר, והיציאה נקבעת מהמצב החדש',
      'היציאה מתעדכנת רק בקצה העולה של השעון',
    ],
    correctReason: 0,
    examReason: 'ב-Mealy היציאה תלויה גם בכניסה, ולכן היא יכולה להשתנות עם הכניסה בלבד.',
    knowledge: `במכונה שמזהה 0 ואחריו 1: במצב S1 כניסה 0 נותנת ${ltr('Z = 0')} וכניסה 1 נותנת ${ltr('Z = 1')}.`,
    source: SEQ,
  }),
  claim('sw-7-c11', {
    text: `במכונה עם 2 משתני מצב, קוד המצב ${ltr('11')} חייב להיות מצב בשימוש.`,
    isTrue: false,
    reasons: [
      'כשיש רק שלושה מצבים, אחד מארבעת הקודים לא בשימוש, ואפשר לתת לו ערכי don’t care',
      'כל קוד בעל שני ביטים חייב להופיע בדיאגרמה',
      'קוד 11 שמור למצב ההתחלה',
    ],
    correctReason: 0,
    examReason: 'ארבעה קודים אפשריים, אבל המכונה יכולה להשתמש בפחות.',
    knowledge: 'קודי מצב שלא בשימוש משאירים בטבלה בלי מצב הבא ובלי יציאה. במשוואות הם משמשים כ-don’t care.',
    source: SEQ,
  }),

  mcq('sw-7-c12', {
    text: 'כמה שורות יש בטבלת המצבים של מכונה עם 2 משתני מצב וכניסה אחת?',
    options: m1o, correct: at(m1o, 2 ** (2 + 1)),
    knowledge: `שורה לכל צירוף של משתני המצב והכניסות: ${ltr('2^(2+1) = 8')}.`,
    source: SEQ,
  }),
  mcq('sw-7-c13', {
    text: 'כמה שורות יש בטבלת המצבים של מכונה עם 3 משתני מצב ושתי כניסות?',
    options: m2o, correct: at(m2o, 2 ** (3 + 2)),
    knowledge: `${ltr('2^(3+2) = 32')}: 8 מצבים כפול 4 צירופי כניסה.`,
    source: SEQ,
  }),
  mcq('sw-7-c14', {
    text: 'מכונה עם 6 מצבים שאין בה מצבים שקולים. כמה דלגלגים נדרשים לפחות?',
    options: m3o, correct: at(m3o, flipFlopsFor(6)),
    knowledge: `${ltr('2^2 = 4 < 6 ≤ 2^3 = 8')}, ולכן שלושה דלגלגים.`,
    source: SIMPLIFY,
  }),
  mcq('sw-7-c15', {
    text: `לאיזה סוג מכונה שייכת דיאגרמה שבה כל חץ נושא תווית מהצורה ${ltr('x/z')}, ומה היא אומרת?`,
    options: [
      'Mealy: הכניסה x והיציאה z באותו מעבר',
      'Moore: הכניסה x והיציאה z של המצב שאליו הולכים',
      'Moore: היציאה z והכניסה x של המצב שממנו יוצאים',
      'Mealy: היציאה x והכניסה z של המצב הבא',
      'מכונה א-סינכרונית: x הוא השעון',
      'אי אפשר לדעת בלי הטבלה',
    ],
    correct: 0,
    knowledge: 'ב-Mealy התווית על החץ היא כניסה/יציאה. ב-Moore על החץ רק הכניסה, והיציאה בתוך המצב.',
    source: SEQ,
  }),
  mcq('sw-7-c16', {
    text: `במכונת Mealy שבה ${ltr('Z = 1')} כשנקלט 1 מיד אחרי 0 (מצב S0 בהתחלה), מה רצף היציאות לכניסות ${ltr('0, 1, 1, 0, 1')}?`,
    options: m5o, correct: at(m5o, simulateMachine(MEALY01, [0, 1, 1, 0, 1], 'mealy').outs.join('')),
    knowledge: 'S1 הוא "הכניסה האחרונה הייתה 0". היציאה 1 מתקבלת רק במעבר מ-S1 עם כניסה 1.',
    source: SEQ,
  }),
  mcq('sw-7-c17', {
    text: 'במכונה עם 6 מצבים יש 3 זוגות של מצבים שקולים. כמה דלגלגים נדרשים לפחות למכונה המצומצמת?',
    options: m6o, correct: at(m6o, minFlipFlops(SIX)),
    knowledge: `אחרי מיזוג נשארים 3 מצבים, ו-${ltr('2^1 < 3 ≤ 2^2')}, ולכן שני דלגלגים.`,
    source: SIMPLIFY,
  }),
  mcq('sw-7-c18', {
    text: 'חמישה מצבים מקודדים בשלושה ביטים. כמה מקודי המצב נשארים בלי שימוש?',
    options: m7o, correct: at(m7o, 2 ** 3 - usedStateCount()),
    knowledge: `${ltr('2^3 = 8')} קודים, 5 בשימוש: 3 קודים פנויים, ועבורם משתמשים ב-don’t care.`,
    source: SEQ,
  }),
  mcq('sw-7-c19', {
    text: `בטבלת מצבים יש שני מצבים. בכל אחד מהם שתי השורות נותנות אותה יציאה: ${ltr('Z = 0')} בשתי שורות המצב S0, ו-${ltr('Z = 1')} בשתי שורות המצב S1. איזו מכונה זו?`,
    options: [
      'Moore, כי היציאה זהה בכל השורות של אותו מצב',
      'Mealy, כי לכל שורה יש יציאה',
      'Mealy, כי יש שני מצבים',
      'Moore, כי יש רק כניסה אחת',
      'אי אפשר לדעת בלי הדיאגרמה',
      'אף אחת, כי היציאה חייבת להשתנות עם הכניסה',
    ],
    correct: isMoore(tableOf(PARITY)) ? 0 : 1,
    knowledge: 'בודקים כל מצב: אם כל שורותיו נותנות אותה יציאה לכל המצבים, זו Moore. אחרת, יציאה שמשתנה עם הכניסה היא Mealy.',
    source: SEQ,
  }),
]

function usedStateCount(): number {
  return new Set(tableOf(FIVE).rows.filter(r => r.next !== null).map(r => r.state)).size
}
