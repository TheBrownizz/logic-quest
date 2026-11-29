import type { Card } from '../types'
import { designFunctions, tableOf } from '../../ui/lab/seqLogic'
import { reduceStates } from '../../logic/fsm'
import { excitation } from '../../logic/sequential'
import { formatSOP, minimizeSOP } from '../../logic/qm'
import { cardsFor, ltr } from './helpers'
import { syl } from './syllabus'
import { CNT4, CNT4X, DET101, SIX3, ffCount } from './stage8-rooms'

const { claim, mcq } = cardsFor('sw-8-design')
const FF = syl(9)
const DESIGN = syl(10)

type Six = [string, string, string, string, string, string]
/** Six options with the correct one at `at`, the five distractors filling the rest in order. */
function six(correct: string, at: number, wrong: [string, string, string, string, string]): { options: Six; correct: number } {
  const o = [...wrong]
  o.splice(at, 0, correct)
  return { options: o as Six, correct: at }
}

/** Minimal SOP of function `i` (by designFunctions order) of a machine, over (state vars, input). */
function minimal(spec: typeof DET101, ff: 'D' | 'T', i: number, vars: string[]): string {
  const f = designFunctions(tableOf(spec), ff)[i]
  return formatSOP(minimizeSOP(vars.length, f.minterms, f.dontCares), vars)
}
const DB_101 = minimal(DET101, 'D', 1, ['A', 'B', 'X'])
const Z_101 = minimal(DET101, 'D', 2, ['A', 'B', 'X'])
const TA_CNT = minimal(CNT4, 'T', 0, ['A', 'B', 'X'])
const Z_XOR = minimal(CNT4X, 'T', 2, ['A', 'B', 'X'])

/** The Z outputs of the 101 detector for an input string, stepped through its state table. */
function runDet101(bits: string): string {
  const t = tableOf(DET101)
  let s = 0
  let out = ''
  for (const ch of bits) {
    const row = t.rows[(s << 1) | Number(ch)]
    out += row.out
    s = row.next!
  }
  return out
}
/** Same detector without overlap: after a detection the machine restarts from S0. */
function runDet101NoOverlap(bits: string): string {
  const t = tableOf(DET101)
  let s = 0
  let out = ''
  for (const ch of bits) {
    const row = t.rows[(s << 1) | Number(ch)]
    out += row.out
    s = row.out === 1 ? 0 : row.next!
  }
  return out
}
const SEQ = '1101011'
const OUT_SEQ = runDet101(SEQ)
const OUT_NOOV = runDet101NoOverlap(SEQ)
const pair = (v: 'x' | 0 | 1) => String(v)
const jk = (q: 0 | 1, qn: 0 | 1) => { const [j, k] = excitation('JK', q, qn); return ltr(`J = ${pair(j)}, K = ${pair(k)}`) }

const SPEC_101 = `גלאי הרצף 101 עם חפיפה: S0 אין התקדמות, S1 נקלט 1, S2 נקלט 10. הכניסה 1 מובילה תמיד ל-S1, והכניסה 0 מובילה את S0 ל-S0, את S1 ל-S2 ואת S2 ל-S0. היציאה Z שווה 1 רק במצב S2 עם כניסה 1. הקידוד: ${ltr('S0 = 00')}, ${ltr('S1 = 01')}, ${ltr('S2 = 10')}, והקוד 11 לא בשימוש.`

/** Stage 8 cards: design with D, T and JK flip-flops, and state reduction. Every number and equation is computed. */
export const stage8Cards: Card[] = [
  claim('sw-8-c1', {
    text: 'צמצום מצבים יכול להקטין את מספר הדלגלגים שהמימוש צריך.',
    isTrue: true,
    reasons: [
      'מספר הדלגלגים תלוי במספר המצבים: אחרי מיזוג ייתכן שמספיקים פחות ביטים לקידוד',
      'צמצום מצבים מוחק את משתני הכניסה שלא משפיעים על היציאה, וכל כניסה שנמחקת חוסכת דלגלג אחד',
      'מספר הדלגלגים תלוי רק במספר הכניסות של המכונה',
    ],
    correctReason: 0,
    examReason: 'פחות מצבים יכולים להסתפק בפחות ביטי קידוד, כלומר בפחות דלגלגים',
    knowledge: 'n מצבים דורשים לפחות log2 של n ביטים, מעוגל למעלה. מכונה של 5 מצבים שמצטמצמת ל-4 יורדת מ-3 דלגלגים ל-2.',
    source: syl(10),
  }),
  claim('sw-8-c2', {
    text: 'בדלגלג D, הערך שיהיה ב-Q אחרי קצה השעון שווה לערך שהיה בכניסה D לפני הקצה.',
    isTrue: true,
    reasons: [
      'הדלגלג D עוקב אחרי הכניסה כל עוד השעון גבוה, ולכן הערך נקבע לפי רמת השעון ולא לפי הקצה',
      `משוואת הדלגלג היא ${ltr('Q+ = D')}: בקצה השעון הכניסה נדגמת ונשמרת, בלי תלות ב-Q הקודם`,
      `הערך החדש הוא ה-XOR של D עם Q הקודם, ולכן הוא תלוי בשניהם`,
    ],
    correctReason: 1,
    examReason: `${ltr('Q+ = D')}: בקצה השעון הכניסה נדגמת ונשמרת.`,
    knowledge: `בדלגלג D הכניסה היא ממש המצב הבא. לכן בתכנון עם D כותבים ${ltr('DA = A+')}, כלומר את עמודת A במצב הבא.`,
    source: FF,
  }),
  claim('sw-8-c3', {
    text: `בדלגלג T, כדי ש-Q יישאר ללא שינוי בקצה השעון צריך ${ltr('T = 1')}.`,
    isTrue: false,
    reasons: [
      `בדלגלג T הערך החדש תמיד שווה ל-T, ולכן שמירה דורשת ש-T יהיה שווה ל-Q`,
      `כש-${ltr('T = 1')} הדלגלג מחליף את ערכו; כדי לשמור את הערך צריך ${ltr('T = 0')}`,
      'דלגלג T שומר את ערכו תמיד, והכניסה T רק קובעת מתי הוא נקרא',
    ],
    correctReason: 1,
    examReason: `${ltr('T = 1')} מחליף את הערך, ורק ${ltr('T = 0')} שומר אותו.`,
    knowledge: `${ltr('Q+ = T ⊕ Q')}: עבור ${ltr('T = 0')} מתקבל Q ללא שינוי, ועבור ${ltr('T = 1')} מתקבל Q ההפוך.`,
    source: FF,
  }),
  claim('sw-8-c4', {
    text: `במכונה עם שלושה מצבים ושני משתני מצב, את השורות של הקוד שאינו בשימוש מותר לנצל כ-Don't Care במפות של משוואות ה-D.`,
    isTrue: true,
    reasons: [
      'הקוד שלא בשימוש מוביל תמיד למצב 00 בהדלקה, ולכן כל השורות שלו נחשבות 0 ואפשר לצרף אותן לכל קבוצה',
      `המכונה לעולם לא נמצאת בקוד הזה, ולכן המצב הבא שנכתב בשורות שלו לא משנה את ההתנהגות`,
      `מותר לנצל Don't Care רק בפונקציות היציאה, כי הן לא מוזנות חזרה למכונה`,
    ],
    correctReason: 1,
    examReason: 'המכונה אף פעם לא מגיעה לקוד הזה, ולכן כל ערך בשורות שלו מתאים.',
    knowledge: `ארבעה קודים בשני ביטים, שלושה בשימוש. בשש השורות של שלושת המצבים (עם שתי כניסות כל אחד) יש ערכים, ובשורות הקוד הרביעי יש ${ltr('x')} בכל פונקציה.`,
    source: DESIGN,
  }),
  claim('sw-8-c5', {
    text: `Don't Care של קוד מצב שלא בשימוש מותר רק במפת היציאה, ולא במפות של משוואות ה-D.`,
    isTrue: false,
    reasons: [
      'משוואות ה-D קובעות את המצב הבא, ולכן הן חייבות להיות מוגדרות בכל שורה',
      'במפות ה-D מותר לנצל Don\'t Care רק בשורות שבהן גם הכניסה וגם המצב לא בשימוש, ולכן קוד חופשי לבדו אינו מספיק לכך',
      'בשורות של קוד שלא בשימוש גם המצב הבא וגם היציאה לא משפיעים על ההתנהגות, ולכן הן Don\'t Care בכל הפונקציות',
    ],
    correctReason: 2,
    examReason: 'המכונה לא נמצאת בקוד הזה, ולכן הן Don\'t Care בכל הפונקציות.',
    knowledge: 'בשורות של קוד שלא בשימוש כל הפונקציות חופשיות: גם משוואות ה-D וגם משוואות היציאה. ניצול נכון נותן קבוצות גדולות יותר ופחות ליטרלים.',
    source: DESIGN,
  }),
  claim('sw-8-c6', {
    text: 'למכונה של 5 מצבים נדרשים לפחות 5 דלגלגים.',
    isTrue: false,
    reasons: [
      'כל מצב צריך דלגלג משלו שדולק רק כשהמכונה בו, אבל אפשר לוותר על המצב ההתחלתי, ולכן 4 דלגלגים מספיקים',
      `דלגלג אחד לכל מצב הוא הקידוד היחיד שהשעון מאפשר`,
      `כל דלגלג מחזיק ביט, ו-n ביטים מקודדים עד ${ltr('2^n')} מצבים, כך ש-${ffCount(5)} ביטים מספיקים ל-5 מצבים`,
    ],
    correctReason: 2,
    examReason: `${ffCount(5)} ביטים מקודדים עד ${ltr(`${2 ** ffCount(5)}`)} מצבים, ולכן הם מספיקים ל-5.`,
    knowledge: `מספר הדלגלגים הוא ${ltr('⌈log2 n⌉')} עבור n מצבים. עבור 5 מצבים זה ${ffCount(5)}, ולא 5.`,
    source: DESIGN,
  }),
  claim('sw-8-c7', {
    text: 'שני מצבים שקולים נותנים אותה יציאה בכל כניסה אפשרית.',
    isTrue: true,
    reasons: [
      'אילו היציאה הייתה שונה בכניסה כלשהי, אפשר היה להבחין בין המצבים מבחוץ, ואז אי אפשר למזג אותם',
      'מצבים שקולים הם מצבים שיש להם אותו מצב הבא בכל כניסה',
      'התנאי הזה נדרש רק במכונת Mealy, ובמכונת Moore אפשר למזג מצבים עם יציאות שונות',
    ],
    correctReason: 0,
    examReason: 'אם יציאה כלשהי שונה, אפשר להבחין בין המצבים, ולכן הם לא שקולים.',
    knowledge: 'הצעד הראשון בצמצום הוא לחלק את המצבים לפי וקטור היציאות שלהם. רק מצבים באותה קבוצה יכולים להיות שקולים.',
    source: DESIGN,
  }),
  claim('sw-8-c8', {
    text: 'שני מצבים שנותנים אותה יציאה בכל כניסה הם תמיד שקולים.',
    isTrue: false,
    reasons: [
      'שקילות נבדקת רק על כניסה אחת, ולכן אותה יציאה אינה מספיקה',
      'שקילות דורשת גם שלשני המצבים יהיה בדיוק אותו מצב הבא בכל כניסה, ולא מספיק שהמצבים הבאים יהיו שקולים',
      'צריך גם שהמצבים הבאים שלהם יהיו שקולים: אם הם מובילים לקבוצות שונות, אפשר להבחין ביניהם בהמשך הרצף',
    ],
    correctReason: 2,
    examReason: 'המצבים הבאים חייבים להיות שקולים גם הם, אחרת היציאות יתפצלו בהמשך.',
    knowledge: 'אחרי החלוקה לפי יציאות מפצלים קבוצה כשחבריה עוברים לקבוצות שונות באותה כניסה. חוזרים על זה עד שהחלוקה יציבה.',
    source: DESIGN,
  }),
  claim('sw-8-c9', {
    text: 'צמצום מצבים משנה את רצף היציאות שהמכונה מפיקה עבור אותו רצף כניסות.',
    isTrue: false,
    reasons: [
      'המכונה המצומצמת מחשבת פונקציה אחרת, ולכן מקבלים יציאות שונות אחרי המיזוג',
      'המיזוג מקצר את זמן המחזור, ולכן היציאות מופיעות מוקדם יותר',
      'מיזוג של מצבים שקולים משמר את ההתנהגות החיצונית: אותן כניסות נותנות אותן יציאות',
    ],
    correctReason: 2,
    examReason: 'מצבים שקולים לא ניתנים להבחנה מבחוץ, ולכן המיזוג לא משנה אף יציאה.',
    knowledge: 'צמצום משנה את המבנה הפנימי, כלומר את מספר המצבים והדלגלגים, ולא את ההתנהגות הנצפית.',
    source: DESIGN,
  }),
  claim('sw-8-c10', {
    text: 'מכונה שמצטמצמת לשני מצבים אפשר לממש בדלגלג אחד.',
    isTrue: true,
    reasons: [
      'דלגלג אחד מחזיק שני מצבים לכל סוג מכונה, אך רק כשאין לה יציאה',
      'שני מצבים מקודדים בביט אחד, ודלגלג אחד מחזיק בדיוק ביט אחד',
      'למכונה המצומצמת אין זיכרון, ולכן היא אינה זקוקה לדלגלגים כלל',
    ],
    correctReason: 1,
    examReason: 'שני מצבים מקודדים בביט אחד, ודלגלג אחד מחזיק ביט אחד.',
    knowledge: 'מכונה של ארבעה מצבים שכל מצב בה שקול לאחר, כמו מונה זוגיות עם מצבים כפולים, מצטמצמת לשניים ומתממשת בדלגלג אחד.',
    source: DESIGN,
  }),
  claim('sw-8-c11', {
    text: `בדלגלג JK, כדי לעבור מ-0 ל-1 חייבים ${ltr('J = 1')} ו-${ltr('K = 0')}.`,
    isTrue: false,
    reasons: [
      `כדי לעבור מ-0 ל-1 דרוש ${ltr('K = 1')} ו-J חופשי`,
      `גם ${ltr('J = 1')} עם ${ltr('K = 1')} מביא ל-1, כי אז הדלגלג מחליף ערך, ולכן K חופשי במעבר הזה`,
      `כש-${ltr('J = 1')} ו-${ltr('K = 1')} הדלגלג נשאר במקומו, ולכן המעבר מ-0 ל-1 אפשרי רק כש-K הוא 0 בקצה`,
    ],
    correctReason: 1,
    examReason: `במעבר מ-0 ל-1 דרוש ${ltr('J = 1')}, ו-K חופשי: גם ${ltr('K = 1')} מחליף ל-1.`,
    knowledge: `טבלת העירור של JK: מ-0 ל-1 דורש ${jk(0, 1)}, ומ-1 ל-0 דורש ${jk(1, 0)}. ה-x הוא Don't Care ועוזר לצמצם.`,
    source: FF,
  }),
  claim('sw-8-c12', {
    text: 'בגלאי של הרצף 101 עם חפיפה, הרצף 10101 מפעיל את היציאה פעמיים.',
    isTrue: runDet101('10101').split('1').length - 1 === 2,
    reasons: [
      'ה-1 האמצעי הוא גם סוף של 101 ראשון וגם תחילת 101 שני, והמכונה ממשיכה משם בלי לחזור להתחלה',
      'המכונה מזהה 101 בביטים 1–3, ואחר כך 3–5 יוצרים שוב 101 בלי קשר לחפיפה',
      'המכונה מאפסת את עצמה אחרי כל זיהוי, ולכן צריך רצף חדש ושלם כדי לזהות שוב',
    ],
    correctReason: 0,
    examReason: 'ה-1 האמצעי משמש את שני הזיהויים, ולכן מתקבלות שתי הפעלות.',
    knowledge: `בחפיפה, אחרי זיהוי המכונה עוברת ל-S1 ולא ל-S0. לכן ל-10101 היציאה היא ${ltr(runDet101('10101'))}.`,
    source: DESIGN,
  }),
  mcq('sw-8-c13', {
    text: 'כמה דלגלגים נדרשים לפחות כדי לקודד 9 מצבים?',
    ...six(String(ffCount(9)), 2, ['2', '3', '5', '8', '9']),
    knowledge: `${ltr('2^3 = 8')} קטן מ-9, ו-${ltr('2^4 = 16')} מספיק. דלגלג אחד לכל ביט של הקידוד: ${ltr(`⌈log2 9⌉ = ${ffCount(9)}`)}.`,
    source: DESIGN,
  }),
  mcq('sw-8-c14', {
    text: `${SPEC_101} מהי משוואת ${ltr('DB')} המינימלית, כלומר המצב הבא של B?`,
    ...six(ltr(DB_101), 0, [ltr("X'"), ltr('AX'), ltr('BX'), ltr('A + X'), ltr('B + X')]),
    knowledge: `B שווה 1 במצב S1 בלבד. הכניסה 1 מובילה תמיד ל-S1, ולכן ${ltr('B+ = X')}; הכניסה 0 מובילה ל-S0 או ל-S2, ושם B הוא 0.`,
    source: DESIGN,
  }),
  mcq('sw-8-c15', {
    text: `מונה מודולו 4 עם הפעלה X: הוא עולה ב-1 כש-${ltr('X = 1')} ונשאר במקומו כש-${ltr('X = 0')}. הקידוד הוא ${ltr('S0 = 00')} עד ${ltr('S3 = 11')}, בדלגלגי T. מהי משוואת ${ltr('TA')} המינימלית?`,
    ...six(ltr(TA_CNT), 3, [ltr('X'), ltr('AX'), ltr('B + X'), ltr('AB'), ltr("A'X")]),
    knowledge: `A מחליף ערך כשהמונה עובר ממצב S1 ל-S2 או ממצב S3 ל-S0: אז B שווה 1 וגם X שווה 1. לכן ${ltr('TA = BX')}.`,
    source: FF,
  }),
  mcq('sw-8-c16', {
    text: 'בטבלת העירור של דלגלג JK, איזה זוג כניסות נדרש כדי ש-Q יעבור מ-1 ל-0? הסימן x הוא Don\'t Care.',
    ...six(jk(1, 0), 4, [jk(0, 1), jk(1, 1), jk(0, 0), ltr('J = 1, K = 0'), ltr('J = 0, K = 0')]),
    knowledge: `במעבר 1 ל-0 ${ltr('K = 1')} מאפס, ו-J חופשי: גם ${ltr('J = 1')} עם ${ltr('K = 1')} מחליף ל-0.`,
    source: FF,
  }),
  mcq('sw-8-c17', {
    text: `בגלאי הרצף 101 עם חפיפה (יציאה 1 ברגע שנקלט ה-1 האחרון של 101), מזינים ברצף את ${ltr(SEQ)}. מהו רצף היציאות Z?`,
    ...six(ltr(OUT_SEQ), 2, [ltr(OUT_NOOV), ltr('0000101'), ltr('0001011'), ltr('0101010'), ltr('0000010')]),
    knowledge: `אחרי הזיהוי הראשון המכונה עוברת ל-S1, ולכן ה-1 האחרון משתתף גם בזיהוי השני: ${ltr(SEQ)} נותן ${ltr(OUT_SEQ)}. בלי חפיפה היה מתקבל ${ltr(OUT_NOOV)}.`,
    source: DESIGN,
  }),
  mcq('sw-8-c18', {
    text: 'למכונה 6 מצבים. אחרי בדיקת שקילות נשארו 3 קבוצות של מצבים שקולים. כמה דלגלגים מספיקים אחרי הצמצום?',
    ...six(String(ffCount(reduceStates(tableOf(SIX3)).length)), 1, ['1', '3', '4', '5', '6']),
    knowledge: `3 מצבים מקודדים בשני ביטים, ו-6 מצבים היו דורשים שלושה: ${ltr(`⌈log2 6⌉ = ${ffCount(6)}`)} לפני, ${ltr(`⌈log2 3⌉ = ${ffCount(3)}`)} אחרי.`,
    source: DESIGN,
  }),
  mcq('sw-8-c19', {
    text: `${SPEC_101} מהי משוואת היציאה Z המינימלית, כשמנצלים את ה-Don't Care של הקוד 11?`,
    ...six(ltr(Z_101), 5, [ltr("AB'X"), ltr('BX'), ltr('A'), ltr('X'), ltr("A + X")]),
    knowledge: `Z שווה 1 רק בשורה 101. השורות 110 ו-111 הן Don't Care, והצמד 101 ו-111 מתכווץ ל-${ltr('AX')}. בלי ה-Don't Care היה צריך ${ltr("AB'X")}.`,
    source: DESIGN,
  }),
  mcq('sw-8-c20', {
    text: `מונה מודולו 4 עם הפעלה ${ltr('X')}, וליציאתו מחובר רכיב צירופי: ${ltr('Z = 1')} כשהספירה היא 1 או 2, כלומר ${ltr('AB = 01')} או ${ltr('AB = 10')}. מהי משוואת Z המינימלית?`,
    ...six(ltr(Z_XOR), 3, [ltr('A + B'), ltr('AB'), ltr("A'B'"), ltr("A'B + AB"), ltr("A + B'")]),
    knowledge: `Z תלויה בשני הדלגלגים ולא בכניסה X: ${ltr("Z = A'B + AB'")}, כלומר ${ltr('A ⊕ B')}. הרכיב הצירופי לא משנה את המצב הבא, רק את היציאה.`,
    source: DESIGN,
  }),
]
