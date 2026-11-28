import type { Card } from '../types'
import type { Bit } from '../../logic/boolean'
import { nextState } from '../../logic/sequential'
import { simulateWave } from '../../logic/waveform'
import { cardsFor, ltr } from './helpers'
import { syl } from './syllabus'

const { claim, mcq } = cardsFor('sw-6-latches')
const SEQ = syl(9)
const ASYNC = syl(13)
const Qn = ltr("Q'")

/** A bit string as a left-to-right token, e.g. 0011. */
const bits = (v: readonly Bit[]): string => ltr(v.join(''))

// Waveform of the two "which sequence is Q" cards: computed by src/logic/waveform.ts, never typed.
const CLK: Bit[] = [0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0]
const D: Bit[] = [0, 1, 1, 0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1]
const T: Bit[] = [0, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0]
const ffD = simulateWave('ff-D', CLK, { D }, 0)
const latchD = simulateWave('latch-D', CLK, { D }, 0)
const ffT = simulateWave('ff-T', CLK, { T }, 0)
const inv = (v: readonly Bit[]): Bit[] => v.map(b => (b ^ 1) as Bit)
const shift = (v: readonly Bit[]): Bit[] => [0, ...v.slice(0, -1)] as Bit[]
const tNoEdge = simulateWave('ff-T', CLK, { T: T.map(() => 1 as Bit) }, 0)

/** Six distinct option strings, the correct one placed at index `at`. */
function sixBits(correct: readonly Bit[], wrong: ReadonlyArray<readonly Bit[]>, at: number): [string, string, string, string, string, string] {
  const o = wrong.map(bits)
  o.splice(at, 0, bits(correct))
  return o as [string, string, string, string, string, string]
}

const jkToggles = nextState('JK', 0, [1, 1]) !== 0

export const stage6Cards: Card[] = [
  claim('sw-6-c1', {
    text: `בדלגלג JK, כאשר ${ltr('J = K = 1')} בקצה השעון, היציאה Q נשארת בלי שינוי.`,
    isTrue: !jkToggles,
    reasons: [
      `בקצה השעון עם ${ltr('J = K = 1')} היציאה מתהפכת לערך ההפוך שלה`,
      `הצירוף ${ltr('J = K = 1')} אסור, בדיוק כמו ${ltr('S = R = 1')} בדלגלג SR`,
      `הצירוף ${ltr('J = K = 1')} מאפס את הדלגלג בכל קצה`,
    ],
    correctReason: 0,
    examReason: 'כש-J ו-K שניהם 1 הדלגלג מתהפך בכל קצה שעון',
    knowledge: `ב-JK הצירוף ${ltr('J = K = 1')} הוא מצב היפוך: בכל קצה פעיל Q מתחלף. זה ההבדל העיקרי מדלגלג SR.`,
    source: SEQ,
  }),
  claim('sw-6-c2', {
    text: `בנעילת SR משני שערי NOR, כשהכניסות הן ${ltr('S = 0')} ו-${ltr('R = 0')}, היציאה Q נשארת כמו שהייתה.`,
    isTrue: true,
    reasons: [
      'כל שער NOR מקבל 0 מבחוץ, ולכן הוא רק מהפך את הערך שמגיע אליו מהשער השני, והמצב הקיים מחזיק את עצמו',
      `כניסות 0 ו-0 מכניסות 1 לשני השערים, ולכן ${ltr('Q = 1')}`,
      'כניסות 0 מנתקות את המשוב, ולכן הנעילה חוזרת תמיד ל-0',
    ],
    correctReason: 0,
    examReason: 'שני השערים רק משקפים זה את זה דרך המשוב, ולכן הערך נשמר.',
    knowledge: `בנעילת NOR: ${ltr('S = 1')} מציב, ${ltr('R = 1')} מאפס, ${ltr('S = R = 0')} מחזיק. ההחזקה היא הזיכרון.`,
    source: ASYNC,
  }),
  claim('sw-6-c3', {
    text: `בנעילת SR משני שערי NOR, כשעוברים מ-${ltr('S = R = 1')} ל-${ltr('S = R = 0')}, Q חוזר לערך שהיה לו לפני הצירוף האסור.`,
    isTrue: false,
    reasons: [
      'בצירוף האסור שתי היציאות היו 0, והערך הקודם אבד, ולכן אחרי השחרור הנעילה מתייצבת על 0 או 1 באופן לא צפוי',
      `השער שמקבל את R מנצח תמיד, ולכן Q מתייצב על 0`,
      `הצירוף ${ltr('S = R = 0')} מחזיק את הערך האחרון של Q שנראה בגרף, כלומר 0`,
    ],
    correctReason: 0,
    examReason: 'אחרי הצירוף האסור הערך הקודם אבד, והתוצאה לא מוגדרת.',
    knowledge: `לכן ${ltr('S = R = 1')} אסור בנעילת NOR: בו ${ltr("Q = Q' = 0")}, ובחזרה להחזקה שני השערים "מתחרים" והתוצאה אקראית.`,
    source: ASYNC,
  }),
  claim('sw-6-c4', {
    text: `בנעילת SR משני שערי NAND, בלי שעון, הצירוף האסור הוא ${ltr("S' = R' = 0")}.`,
    isTrue: true,
    reasons: [
      'שער NAND עם כניסה 0 מוציא 1, ולכן שתי היציאות נעשות 1 ושוות זו לזו',
      `שער NAND מוציא 0 כשכניסה אחת היא 0, ולכן שתי היציאות נעשות 0 ושוות`,
      `הצירוף ${ltr("S' = R' = 1")} הוא האסור, כי שני השערים מקבלים 1`,
    ],
    correctReason: 0,
    examReason: `ב-NAND הכניסות פעילות בנמוך, ו-0 בשתיהן מעלה גם את Q וגם את ${Qn} ל-1.`,
    knowledge: `נעילת NAND: ${ltr("S' = 0")} מציב ${ltr('Q = 1')}, ${ltr("R' = 0")} מאפס, ${ltr("S' = R' = 1")} מחזיק, ו-${ltr("S' = R' = 0")} אסור.`,
    source: ASYNC,
  }),
  claim('sw-6-c5', {
    text: `בנעילת SR משני שערי NAND, בלי שעון, הצירוף ${ltr("S' = 1")} ו-${ltr("R' = 1")} מציב ${ltr('Q = 1')}.`,
    isTrue: false,
    reasons: [
      'כשהכניסות הפעילות בנמוך שתיהן 1, אף אחת מהן לא פעילה, ולכן הנעילה מחזיקה את הערך הקודם',
      'שער NAND עם שתי כניסות 1 מוציא 1, ולכן Q עולה ל-1',
      `שער NAND עם כניסה 1 מעביר את הכניסה השנייה כמו שהיא, ולכן Q שווה ל-${ltr("S'")}`,
    ],
    correctReason: 0,
    examReason: 'הכניסות פעילות בנמוך, ולכן 1 ו-1 הם מצב ההחזקה.',
    knowledge: `לכן אפשר לזכור: ב-NOR הכניסות פעילות בגבוה, ו-00 מחזיק; ב-NAND הכניסות פעילות בנמוך, ו-11 מחזיק.`,
    source: ASYNC,
  }),
  claim('sw-6-c6', {
    text: `בנעילת D, אם ${ltr('E = 1')} ו-${ltr('D = 1')}, אפשר להגיע למצב האסור של נעילת SR.`,
    isTrue: false,
    reasons: [
      'D מחובר ל-S, וההפך שלו מחובר ל-R, ולכן S ו-R אף פעם אינם שניהם 1',
      'D מחובר גם ל-S וגם ל-R, ולכן שניהם 1 כש-D הוא 1',
      'כש-E פתוח הנעילה מתעלמת מ-D ומחזיקה, ולכן אין מצב אסור',
    ],
    correctReason: 0,
    examReason: 'S ו-R מופקים מ-D והפכו, ולכן הם תמיד שונים זה מזה.',
    knowledge: `נעילת D נבנית מנעילת SR עם ${ltr("S = D · E")} ו-${ltr("R = D' · E")}. אין צירוף אסור, והמחיר הוא שאין מצב החזקה בלי לסגור את E.`,
    source: SEQ,
  }),
  claim('sw-6-c7', {
    text: `בנעילת D, כש-${ltr('E = 0')}, שינוי של D לא משנה את Q.`,
    isTrue: true,
    reasons: [
      'שערי ה-AND שלפני הנעילה מוציאים 0 כש-E הוא 0, ולכן הנעילה בהחזקה',
      'D מאוחסן בנעילה בדיוק ברגע שבו E יורד, ולכן שינוי מאוחר יותר מתעדכן ב-Q',
      'הנעילה מתעלמת מ-E ורק D קובע, ולכן Q שווה ל-D',
    ],
    correctReason: 0,
    examReason: 'כש-E הוא 0 הנעילה לא רואה את D ושומרת את הערך.',
    knowledge: `נעילה היא רגישת רמה: כש-${ltr('E = 1')} היא שקופה ו-Q עוקב אחרי D; כש-${ltr('E = 0')} היא ננעלת על הערך האחרון.`,
    source: SEQ,
  }),
  claim('sw-6-c8', {
    text: `דלגלג D הרגיש לקצה עולה מעדכן את Q בכל פעם ש-D משתנה בזמן ש-${ltr('CLK = 1')}.`,
    isTrue: false,
    reasons: [
      'הוא דוגם את D רק ברגע העלייה של השעון, ובין שני קצוות Q נשאר קבוע',
      'הוא מעדכן את Q רק כש-D משתנה ו-CLK יורד',
      'הוא מעדכן את Q בכל קצה, אבל רק אם D היה 0 לפניו',
    ],
    correctReason: 0,
    examReason: 'דלגלג דוגם רק בקצה, ובין קצוות Q לא משתנה.',
    knowledge: `זה ההבדל בין נעילה לדלגלג: נעילה ${ltr('(Latch)')} רגישה לרמה ועוקבת כל זמן שהשעון 1; דלגלג ${ltr('(Flip-Flop)')} רגיש לקצה ומעדכן פעם אחת.`,
    source: SEQ,
  }),
  claim('sw-6-c9', {
    text: `בדלגלג T, כש-${ltr('T = 1')} בקצה עולה, Q מתהפך.`,
    isTrue: nextState('T', 0, [1]) === 1 && nextState('T', 1, [1]) === 0,
    reasons: [
      `הערך הבא הוא ${ltr('Q ⊕ T')}, ו-${ltr('T = 1')} הופך את Q`,
      'T קובע ישירות את הערך הבא של Q, כמו D',
      'T מציב 1 ב-Q בכל קצה',
    ],
    correctReason: 0,
    examReason: `${ltr('Q+ = Q ⊕ T')}: עם ${ltr('T = 1')} הערך מתחלף.`,
    knowledge: `דלגלג T: ${ltr('T = 0')} שומר, ${ltr('T = 1')} הופך. הוא שימושי לספירה, כי כל הפיכה מחלקת את תדר השעון ב-2.`,
    source: SEQ,
  }),
  claim('sw-6-c10', {
    text: `בדלגלג JK, הכניסות ${ltr('J = 0')} ו-${ltr('K = 1')} בקצה עולה מאפסות את Q.`,
    isTrue: nextState('JK', 1, [0, 1]) === 0 && nextState('JK', 0, [0, 1]) === 0,
    reasons: [
      'K הוא כניסת האיפוס, ובלי J שמציב, Q הופך ל-0 בכל מצב קודם',
      `${ltr('J = 0')} ו-${ltr('K = 1')} הופכים את Q לערך ההפוך`,
      'הצירוף משאיר את Q כמו שהיה, כי J הוא 0',
    ],
    correctReason: 0,
    examReason: 'J מציב, K מאפס, ו-JK בלי J פירושו איפוס.',
    knowledge: `טבלת JK: 00 שומר, 10 מציב 1, 01 מאפס, 11 הופך.`,
    source: SEQ,
  }),
  claim('sw-6-c11', {
    text: `בנעילת JK רגישת רמה, כש-${ltr('J = K = 1')} והשעון 1 לאורך זמן, Q מתהפך פעם אחת ונשאר יציב.`,
    isTrue: false,
    reasons: [
      'היציאה החדשה חוזרת במשוב אל הכניסות ומפעילה היפוך נוסף, ולכן Q מתנדנד כל עוד השעון 1',
      `הצירוף ${ltr('J = K = 1')} אסור, ולכן שתי היציאות שוות`,
      'שער ה-AND חוסם את המשוב אחרי ההיפוך הראשון, ולכן Q מתייצב',
    ],
    correctReason: 0,
    examReason: 'ברמה פתוחה המשוב מחזיר את היפוך הראשון ומחולל היפוך שני, וחוזר חלילה.',
    knowledge: `לכן JK מימשו כדלגלג רגיש לקצה, כמו Master-Slave: הקצה הקצר מאפשר רק היפוך אחד.`,
    source: SEQ,
  }),
  claim('sw-6-c12', {
    text: 'דלגלג Master-Slave מורכב משתי נעילות שפתוחות בשלבי שעון מנוגדים, ולכן Q משתנה רק בקצה אחד של השעון.',
    isTrue: true,
    reasons: [
      'כשהאדון פתוח העבד סגור, וכשהעבד נפתח האדון כבר נעול על הערך, ולכן הערך עובר ליציאה רק בקצה',
      'שתי הנעילות פתוחות באותו שלב, ולכן הערך זורם דרכן ישר ליציאה',
      'העבד מחזיק את הערך כל הזמן, והאדון משנה אותו בכל עמודה',
    ],
    correctReason: 0,
    examReason: 'שתי הנעילות לעולם אינן פתוחות יחד, ולכן הערך זז בקצה.',
    knowledge: `באדון-עבד לקצה עולה: האדון שקוף כש-${ltr('CLK = 0')}, והעבד שקוף כש-${ltr('CLK = 1')}.`,
    source: SEQ,
  }),
  claim('sw-6-c13', {
    text: `בנעילת SR משוערת, כש-${ltr('E = 0')} ו-${ltr('S = 1')}, Q מתעדכן ל-1.`,
    isTrue: false,
    reasons: [
      'כש-E הוא 0 הכניסות נחסמות לפני הנעילה, ולכן היא מחזיקה את הערך הקודם',
      'S פעיל בגבוה, ולכן בכל פעם שהוא 1 הנעילה מציבה 1',
      'כש-E הוא 0 הנעילה מתאפסת ל-0',
    ],
    correctReason: 0,
    examReason: 'E סוגר את הכניסות, ולכן S לא מגיע לנעילה.',
    knowledge: `נעילה משוערת היא נעילה פשוטה עם שער לפני כל כניסה, שפתוח רק כש-${ltr('E = 1')}.`,
    source: SEQ,
  }),
  claim('sw-6-c14', {
    text: `בנעילה משוערת מארבעה שערי NAND, הכניסות S ו-R פעילות בגבוה, ו-${ltr('S = R = 1')} עם ${ltr('E = 1')} הוא הצירוף האסור.`,
    isTrue: true,
    reasons: [
      'שני ה-NAND המקדימים מוציאים 0 לשתי כניסות הנעילה, והיא מעלה את שתי היציאות ל-1',
      'שני ה-NAND המקדימים מוציאים 1, והנעילה מחזיקה, ולכן אין בעיה',
      'ה-NAND המקדים מהפך את S ו-R, ולכן הכניסות פעילות בנמוך כמו בנעילה גולמית',
    ],
    correctReason: 0,
    examReason: 'המקדימים הופכים את הקוטביות: בגבוה פעילים, ו-11 עם E פתוח עדיין אסור.',
    knowledge: `ללא E הנעילה פעילה בנמוך. עם שני NAND מקדימים הכניסות S ו-R פעילות בגבוה, כמו בנעילת NOR משוערת.`,
    source: ASYNC,
  }),

  mcq('sw-6-c15', {
    text: 'כמה שערי NAND יש בנעילת SR משוערת סטנדרטית, כולל שני השערים המקדימים?',
    options: ['2', '3', '4', '5', '6', '8'],
    correct: 2,
    knowledge: 'שני NAND מקדימים, שמקבלים S ו-E ו-R ו-E, ועוד שני NAND בנעילה עצמה: בסך הכול 4.',
    source: ASYNC,
  }),
  mcq('sw-6-c16', {
    text: `דלגלג D רגיש לקצה עולה, ${ltr('Q = 0')} לפני העמודה הראשונה. מהי הסדרה של Q ב-16 העמודות, כשהשעון ו-D מוגדרים לפי הסדרות ${bits(CLK)} ו-${bits(D)}?`,
    options: sixBits(ffD, [latchD, D, inv(ffD), shift(ffD), tNoEdge], 3),
    correct: 3,
    knowledge: 'דלגלג דוגם את D ברגע העלייה, ומציג את הערך בעמודה שבה עלה השעון. הנעילה, לעומתו, עוקבת אחרי D בכל עמודה שבה השעון 1.',
    source: SEQ,
  }),
  mcq('sw-6-c17', {
    text: `דלגלג T רגיש לקצה עולה, ${ltr('Q = 0')} בהתחלה. השעון ${bits(CLK)} והכניסה T ${bits(T)}. מהי הסדרה של Q?`,
    options: sixBits(ffT, [tNoEdge, T, inv(ffT), shift(ffT), CLK], 1),
    correct: 1,
    knowledge: `בכל קצה עולה בודקים את T של העמודה שלפניו: ${ltr('T = 1')} הופך, ${ltr('T = 0')} שומר.`,
    source: SEQ,
  }),
  mcq('sw-6-c18', {
    text: 'מה ההבדל המרכזי בין נעילה לדלגלג?',
    options: [
      'נעילה רגישה לרמה של השעון, ודלגלג רגיש לקצה שלו',
      'נעילה רגישה לקצה של השעון, ודלגלג רגיש לרמה שלו',
      'לנעילה יש שתי יציאות, ולדלגלג יש יציאה אחת',
      'נעילה בנויה משערי NOR, ודלגלג בנוי תמיד משערי NAND',
      'נעילה מחזיקה ביט אחד, ודלגלג מחזיק שני ביטים',
      'אין הבדל: שניהם מגיבים לאותם רגעים בשעון',
    ],
    correct: 0,
    knowledge: 'בנעילה היציאה עוקבת אחרי הכניסות כל זמן שהשעון פתוח. בדלגלג היא מתעדכנת רק בקצה אחד.',
    source: SEQ,
  }),
  mcq('sw-6-c19', {
    text: 'איזה צירוף כניסות אסור בנעילת SR משני שערי NOR?',
    options: [ltr('S = 0, R = 0'), ltr('S = 1, R = 0'), ltr('S = 0, R = 1'), ltr('S = 1, R = 1'), `${ltr('S = 1, R = 1')} רק כש-Q הוא 1`, 'אין צירוף אסור'],
    correct: 3,
    knowledge: `ב-NOR הצירוף ${ltr('S = R = 1')} מוריד את שתי היציאות ל-0. ב-NAND האסור הוא ${ltr("S' = R' = 0")}.`,
    source: ASYNC,
  }),
  mcq('sw-6-c20', {
    text: `דלגלג JK רגיש לקצה עולה, ${ltr('Q = 0')}, ו-${ltr('J = K = 1')} לפני קצה עולה. מה Q אחרי הקצה?`,
    options: [
      ltr(`Q = ${nextState('JK', 0, [1, 1])}`), ltr(`Q = ${nextState('JK', 0, [1, 1]) ^ 1}`),
      'מתנדנד ולא מוגדר', 'אסור, כי J ו-K שניהם 1', 'תלוי בכניסה D', 'משתנה רק בקצה היורד',
    ],
    correct: 0,
    knowledge: `דלגלג רגיש לקצה מטפל ב-${ltr('J = K = 1')} כהיפוך אחד, כי הוא דוגם רק ברגע הקצה.`,
    source: SEQ,
  }),
  mcq('sw-6-c21', {
    text: `בדלגלג Master-Slave לקצה עולה, מה המצב כש-${ltr('CLK = 0')}?`,
    options: [
      'האדון שקוף והעבד נעול',
      'האדון נעול והעבד שקוף',
      'שניהם שקופים',
      'שניהם נעולים',
      'האדון מאופס והעבד מציב',
      'המצב תלוי ב-J ו-K',
    ],
    correct: 0,
    knowledge: `כש-${ltr('CLK = 0')} האדון קולט את D והעבד מחזיק את Q. בעלייה האדון ננעל והעבד נפתח.`,
    source: SEQ,
  }),
]
