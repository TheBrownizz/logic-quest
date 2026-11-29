import type { Bit } from '../../../logic/boolean'
import { nextState } from '../../../logic/sequential'
import { simulateWave } from '../../../logic/waveform'
import type { Figures, Lesson } from '../../lessons/types'
import { widgetStep } from '../../lessons/widgetTypes'
import type { LatchToyState } from '../../../ui/lessons/widgets/latchToyLogic'
import { ltr } from '../helpers'
import { syl } from '../syllabus'

const STAGE = 'sw-6-latches'
const Qn = ltr("Q'")

/** A LatchToy example state: both outputs opposite unless `qn` says otherwise. */
const ex = (inputs: Record<string, Bit>, q: Bit, extra: Partial<LatchToyState> = {}): LatchToyState =>
  ({ inputs, q, qn: (q ^ 1) as Bit, changes: 1, sawForbidden: false, toggles: 0, ...extra })

// ---- ClockScope traces (all computed by src/logic/waveform.ts) ----
const CLK: Bit[] = [0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0]
const D: Bit[] = [0, 1, 1, 0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1]
const CLK2: Bit[] = [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1]
const D2: Bit[] = [0, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0]
const J: Bit[] = [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0]
const K: Bit[] = [0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0]
const guess = (v: readonly Bit[]): Bit[] => [...v]
const latchQ = simulateWave('latch-D', CLK, { D }, 0)
const ffQ = simulateWave('ff-D', CLK, { D }, 0)
const ffD2 = simulateWave('ff-D', CLK2, { D: D2 }, 0)
const ffJK = simulateWave('ff-JK', CLK2, { J, K }, 0)
/** The column where the latch and the flip-flop first disagree (the first column where Q of the latch and of the flip-flop disagree). */
const firstDiff = latchQ.findIndex((v, i) => v !== ffQ[i])

/** Q after n rising edges with T = 1 each time, from Q = 0. */
const afterToggles = (n: number): Bit => {
  let q: Bit = 0
  for (let i = 0; i < n; i++) q = nextState('T', q, [1])
  return q
}

const l1: Lesson = {
  id: 'sw-6-l1', stage: STAGE, order: 1,
  title: 'נעילה: זיכרון משני שערים', minutes: 12,
  blurb: 'איך שני שערים שמחוברים במשוב זוכרים ביט, ולמה יש צירוף כניסות אסור.',
  source: syl(13),
  steps: [
    {
      id: 'memory', kind: 'explain',
      text: `עד עכשיו כל מעגל היה צירופי: היציאה תלויה רק בכניסות של הרגע. נעילה ${ltr('(Latch)')} היא מעגל עם זיכרון: היא שומרת ביט אחד גם אחרי שהכניסות חזרו לשקט. בונים אותה משני שערים, כשהיציאה של כל אחד נכנסת לשני. החיבור הזה נקרא משוב.`,
    },
    {
      id: 'nor', kind: 'explain',
      text: `שער NOR נותן 1 רק כששתי כניסותיו 0. בנעילת SR משני שערי NOR יש כניסה S ${ltr('(Set)')} שמציבה 1 ב-Q, וכניסה R ${ltr('(Reset)')} שמאפסת ל-0. היציאה השנייה, ${Qn}, תמיד הפוכה ל-Q.`,
    },
    widgetStep({
      id: 'set', widget: 'LatchToy',
      prompt: `הדליקו את S. שימו לב איך Q עולה ל-1 ואיך ${ltr("Q'")} יורד: היציאות נוסעות במשוב אחת אל השנייה.`,
      config: { kind: 'SR-NOR' }, goal: { kind: 'q', value: 1 },
      example: ex({ S: 1, R: 0 }, 1),
    }),
    widgetStep({
      id: 'hold', widget: 'LatchToy',
      prompt: 'הציבו 1 בעזרת S, ואז כבו את S. מה קורה ל-Q כשאין כניסה פעילה? זה הזיכרון.',
      config: { kind: 'SR-NOR' }, goal: { kind: 'hold', value: 1 },
      example: ex({ S: 0, R: 0 }, 1),
    }),
    {
      id: 'check-hold', kind: 'check',
      prompt: `בנעילת NOR, ${ltr('S = 0')} ו-${ltr('R = 0')}. מה ערכו של Q?`,
      options: ['תמיד 0', 'תמיד 1', 'הערך שהיה לו קודם', 'הוא מתהפך בכל רגע'],
      correct: 2,
      feedback: [
        `אם Q היה תמיד 0, לא היה זיכרון: אי אפשר היה לשמור 1. כש-${ltr('S = R = 0')} שני השערים רק משקפים זה את זה, והערך הקיים מחזיק את עצמו.`,
        'גם 1 קבוע לא היה זיכרון. הנעילה שומרת מה שהיה, אפשר גם 0.',
        'זה ה-"זיכרון": שני השערים מחזיקים זה את זה במשוב, ולכן הערך האחרון נשמר.',
        'היפוך מתמיד היה נותן מתנד, לא זיכרון. כאן המשוב מייצב את הערך.',
      ],
    },
    {
      id: 'forbidden-explain', kind: 'explain',
      text: `מה קורה כש-${ltr('S = 1')} ו-${ltr('R = 1')} יחד? שני שערי NOR מוציאים 0, ולכן Q ו-${Qn} שווים, וזה סותר את ההגדרה ש-${Qn} הפוך ל-Q. הצירוף נקרא אסור. הבעיה האמיתית מגיעה אחר כך.`,
    },
    widgetStep({
      id: 'forbidden', widget: 'LatchToy',
      prompt: `הפעילו את S ו-R יחד. אחר כך לחצו על "שחררו את S ו-R יחד", שמכבה את שניהם באותו רגע. הנורות מציגות סימן שאלה: אי אפשר לדעת על מה הנעילה תתייצב. (אם תכבו רק אחד מהם קודם, הנעילה תציב או תאפס באופן מוגדר.)`,
      config: { kind: 'SR-NOR', q0: 1 }, goal: { kind: 'forbidden' },
      example: ex({ S: 1, R: 1 }, 0, { qn: 0, sawForbidden: true }),
    }),
    {
      id: 'check-indeterminate', kind: 'check',
      prompt: `בנעילת NOR עוברים מ-${ltr('S = R = 1')} ל-${ltr('S = R = 0')}. מה Q אחרי המעבר?`,
      options: ['0 בוודאות', '1 בוודאות', 'לא מוגדר: תלוי באיזה שער מהיר יותר', 'הערך שהיה לפני הצירוף האסור'],
      correct: 2,
      feedback: [
        'שני השערים השתחררו בו-זמנית, ואין סיבה ש-0 ינצח. התוצאה יכולה להיות כל אחת משתיהן.',
        'גם 1 אינו מובטח. אותו נימוק: שני השערים מתחרים, והנעילה מתייצבת לצד אקראי.',
        'בצירוף האסור שתי היציאות היו 0, והערך הקודם אבד. כשהצירוף משתחרר, ההבדלים הקטנים בין השערים מכריעים, ולכן לא ניתן לחזות.',
        'הערך הקודם נמחק ברגע שנכנסנו לצירוף האסור: שתי היציאות היו 0. אין מה לחזור אליו.',
      ],
    },
    {
      id: 'nand', kind: 'explain',
      text: `אפשר לבנות נעילה גם משני שערי NAND. NAND נותן 0 רק כששתי כניסותיו 1, ולכן הכניסות פעילות בנמוך: ${ltr("S' = 0")} מציב 1, ${ltr("R' = 0")} מאפס, ${ltr("S' = R' = 1")} מחזיק, ו-${ltr("S' = R' = 0")} אסור.`,
    },
    widgetStep({
      id: 'nand-reset', widget: 'LatchToy',
      prompt: `בנעילת NAND ה-Q מתחיל ב-1. אפסו אותו. המתגים מציגים את ${ltr("S'")} ו-${ltr("R'")}: הם מתחילים ב-1, כי זה מצב ההחזקה.`,
      config: { kind: 'SR-NAND', q0: 1 }, goal: { kind: 'q', value: 0 },
      example: ex({ S: 1, R: 0 }, 0),
    }),
    {
      id: 'check-nand', kind: 'check',
      prompt: `בנעילת NAND, ${ltr("S' = 1")} ו-${ltr("R' = 1")}. מה קורה?`,
      options: ['הנעילה מציבה 1', 'הנעילה מאפסת', 'הנעילה מחזיקה את הערך', 'זה הצירוף האסור'],
      correct: 2,
      feedback: [
        `הצבה דורשת ${ltr("S' = 0")}. כאן הכניסות פעילות בנמוך, ו-1 פירושו "לא פעיל".`,
        `איפוס דורש ${ltr("R' = 0")}. כשהוא 1 הכניסה לא פעילה.`,
        `נכון: בנעילת NAND ההחזקה היא ${ltr("S' = R' = 1")}, הפוך מנעילת NOR.`,
        `האסור הוא ${ltr("S' = R' = 0")}, שבו שני השערים מוציאים 1.`,
      ],
    },
    {
      id: 'recap', kind: 'recap',
      points: [
        'נעילה שומרת ביט בעזרת שני שערים שמחוברים במשוב.',
        `NOR: הכניסות פעילות בגבוה, ${ltr('S = R = 0')} מחזיק, ${ltr('S = R = 1')} אסור.`,
        `NAND: הכניסות פעילות בנמוך, ${ltr("S' = R' = 1")} מחזיק, ${ltr("S' = R' = 0")} אסור.`,
        'אחרי הצירוף האסור הערך שנשמר לא מוגדר.',
      ],
    },
  ],
  skipQuiz: [
    { id: 'q1', prompt: 'מה מייחד נעילה לעומת מעגל צירופי?', options: ['היא שומרת ערך גם כשהכניסות חזרו לשקט', 'היא מהירה יותר', 'היא בנויה משער אחד', 'יש לה כניסה אחת בלבד'], correct: 0 },
    { id: 'q2', prompt: `בנעילת NOR, ${ltr('S = 1')} ו-${ltr('R = 0')}. מה Q?`, options: ['0', '1', 'נשאר כמו שהיה', 'לא מוגדר'], correct: 1 },
    { id: 'q3', prompt: `בנעילת NOR, ${ltr('S = R = 1')}. מה היציאות?`, options: [`${ltr('Q = 1')} ו-${Qn} ${ltr('= 0')}`, `${ltr('Q = 0')} ו-${Qn} ${ltr('= 1')}`, `שתיהן 0`, 'שתיהן 1'], correct: 2 },
    { id: 'q4', prompt: 'מה ידוע על Q אחרי שחרור הצירוף האסור בנעילת NOR?', options: ['הוא 0', 'הוא 1', 'הוא הערך הקודם', 'הוא לא מוגדר'], correct: 3 },
    { id: 'q5', prompt: 'מה מצב ההחזקה בנעילת NAND?', options: [ltr("S' = R' = 0"), ltr("S' = R' = 1"), ltr("S' = 0, R' = 1"), ltr("S' = 1, R' = 0")], correct: 1 },
    { id: 'q6', prompt: 'כמה שערים יש בנעילת SR הבסיסית?', options: ['אחד', 'שניים', 'ארבעה', 'שמונה'], correct: 1 },
    { id: 'q7', prompt: 'באיזה קוטביות פעילות הכניסות של נעילת NAND?', options: ['בגבוה', 'בנמוך', 'בעלייה בלבד', 'בירידה בלבד'], correct: 1 },
  ],
}

const l2: Lesson = {
  id: 'sw-6-l2', stage: STAGE, order: 2,
  title: 'Enable, נעילת D ונעילת JK', minutes: 12,
  blurb: 'נעילה שנפתחת ונסגרת, איך D מוריד את המצב האסור, ולמה JK ברמה לא מתייצב.',
  source: syl(9),
  steps: [
    {
      id: 'gated', kind: 'explain',
      text: `נעילה פשוטה מגיבה לכל שינוי בכניסות. נעילה משוערת ${ltr('(Gated)')} מוסיפה כניסת Enable, E. כש-${ltr('E = 0')} הכניסות S ו-R נחסמות והערך נשמר. כש-${ltr('E = 1')} הנעילה עובדת כרגיל.`,
    },
    widgetStep({
      id: 'gated-hold', widget: 'LatchToy',
      prompt: 'נסו את S כש-E כבוי: שום דבר לא קורה. עכשיו פתחו את E, הציבו 1, וסגרו את E. הערך נשמר.',
      config: { kind: 'SR-NOR', enable: true }, goal: { kind: 'hold', value: 1 },
      example: ex({ S: 1, R: 0, E: 0 }, 1),
    }),
    {
      id: 'polarity', kind: 'explain',
      text: `שימו לב לקוטביות. נעילת NAND גולמית פעילה בנמוך. נעילה משוערת מ-NAND מוסיפה לפניה שני שערי NAND שהופכים את הקוטביות, ולכן S ו-R בה פעילות בגבוה, כש-${ltr('E = 1')}. הצירוף ${ltr('S = R = 1')} עם E פתוח עדיין אסור.`,
    },
    widgetStep({
      id: 'gated-nand', widget: 'LatchToy',
      prompt: 'זו נעילה משוערת מ-NAND: S ו-R פעילות בגבוה. פתחו את E והציבו 1.',
      config: { kind: 'SR-NAND', enable: true }, goal: { kind: 'q', value: 1 },
      example: ex({ S: 1, R: 0, E: 1 }, 1),
    }),
    {
      id: 'check-polarity', kind: 'check',
      prompt: `נעילה משוערת מ-NAND עם שני NAND מקדימים. ${ltr('E = 1')}, ${ltr('S = 1')}, ${ltr('R = 0')}. מה קורה?`,
      options: ['היא מציבה 1', 'היא מאפסת', 'היא מחזיקה', 'זה צירוף אסור'],
      correct: 0,
      feedback: [
        `המקדימים הופכים את S: ה-NAND של 1 ו-1 הוא 0, והנעילה מקבלת כניסה פעילה בנמוך. כך ${ltr('S = 1')} מציב.`,
        'איפוס דורש ש-R יהיה 1. כאן R הוא 0.',
        'החזקה הייתה כש-S ו-R שניהם 0, או כש-E כבוי.',
        'האסור הוא S ו-R שניהם 1. כאן R הוא 0.',
      ],
    },
    {
      id: 'dlatch', kind: 'explain',
      text: `כדי להיפטר מהמצב האסור מחברים את D ל-S, ואת ההפך של D ל-R. אז S ו-R תמיד שונים. זו נעילת D: כש-${ltr('E = 1')} הערך Q עוקב אחרי D, ונקראת שקופה. כש-${ltr('E = 0')} היא ננעלת על הערך האחרון.`,
    },
    widgetStep({
      id: 'dlatch-hold', widget: 'LatchToy',
      prompt: `פתחו את E, הציבו ${ltr('D = 1')}, וסגרו את E. עכשיו שנו את D: Q לא זז.`,
      config: { kind: 'D' }, goal: { kind: 'hold', value: 1 },
      example: ex({ D: 1, E: 0 }, 1),
    }),
    {
      id: 'check-transparent', kind: 'check',
      prompt: `בנעילת D, ${ltr('E = 1')}. אחרי כל שינוי של D במשך הזמן הזה, מה קורה ל-Q?`,
      options: ['Q עוקב אחרי D בכל שינוי', 'Q משתנה רק בשינוי הראשון', 'Q לא משתנה', 'Q משתנה רק כש-E יורד'],
      correct: 0,
      feedback: [
        'נכון: כל עוד E פתוח, הנעילה שקופה ו-Q שווה ל-D.',
        'אין "שינוי ראשון". הנעילה שקופה כל הזמן שבו E הוא 1.',
        'זה מה שקורה כש-E הוא 0. כש-E פתוח, Q עוקב.',
        'ברגע ש-E יורד הערך נשמר, אבל לפני כן Q כבר עקב אחרי D.',
      ],
    },
    {
      id: 'jk-explain', kind: 'explain',
      text: `נעילת JK היא נעילת NOR עם שני שערי AND בעלי שלוש כניסות. J מציב ו-K מאפס: ${ltr('J = 1, K = 0')} מציב 1, ${ltr('J = 0, K = 1')} מאפס, ו-00 מחזיק. Q חוזר אל השער של K, ו-${Qn} אל השער של J. ב-${ltr('J = K = 1')} אמור להיות היפוך, אבל כש-E פתוח כל היפוך חוזר במשוב ומפעיל היפוך נוסף: Q מתנדנד.`,
    },
    widgetStep({
      id: 'jk-latch', widget: 'LatchToy',
      prompt: `פתחו את E והציבו ${ltr('Q = 1')} עם ${ltr('J = 1')}. אחר כך הפעילו גם את K: הנורות הופכות ל-"?" כי Q לא מתייצב.`,
      config: { kind: 'JK' }, goal: { kind: 'q', value: 1 },
      example: ex({ J: 1, K: 0, E: 1 }, 1),
    }),
    {
      id: 'check-race', kind: 'check',
      prompt: `נעילת JK רגישת רמה. ${ltr('J = K = 1')} ו-${ltr('E = 1')} במשך זמן ארוך. מה Q?`,
      options: ['מתהפך פעם אחת ונשאר', 'מתנדנד ולא מוגדר', 'נשאר בלי שינוי', 'מתאפס ל-0'],
      correct: 1,
      feedback: [
        'ההיפוך הראשון חוזר במשוב ומפעיל היפוך שני, כל עוד E פתוח. אין סיבה שיעצור אחרי אחד.',
        'נכון: המשוב מחזיר כל היפוך אל הכניסות. זו הסיבה ש-JK אמיתי נבנה כדלגלג רגיש לקצה.',
        `${ltr('J = K = 1')} הוא צירוף היפוך, לא החזקה.`,
        `איפוס דורש ${ltr('K = 1')} ו-${ltr('J = 0')}. כאן שניהם 1.`,
      ],
    },
    {
      id: 'recap', kind: 'recap',
      points: [
        `נעילה משוערת מוסיפה E: כש-${ltr('E = 0')} הערך נשמר.`,
        `נעילה משוערת מ-NAND: S ו-R פעילות בגבוה, ו-${ltr('S = R = 1')} אסור.`,
        'נעילת D מחברת D ל-S ואת ההפך שלו ל-R, ולכן אין מצב אסור, והיא שקופה כש-E פתוח.',
        `נעילת JK רגישת רמה מתנדנדת ב-${ltr('J = K = 1')}, ולכן לא משתמשים בה כך.`,
      ],
    },
  ],
  skipQuiz: [
    { id: 'q1', prompt: `מה קורה בנעילה משוערת כש-${ltr('E = 0')}?`, options: ['הכניסות נחסמות והערך נשמר', 'הנעילה מתאפסת', 'הנעילה מציבה 1', 'הנעילה הופכת את Q'], correct: 0 },
    { id: 'q2', prompt: 'איך נעילת D נמנעת מהמצב האסור?', options: ['S ו-R תמיד שונים זה מזה', 'היא לא משתמשת בשערים', 'היא מתעלמת מ-E', 'היא מחברת את D גם ל-S וגם ל-R'], correct: 0 },
    { id: 'q3', prompt: `נעילת D, ${ltr('E = 1')} ו-${ltr('D = 0')}. מה Q?`, options: ['0', '1', 'לא מוגדר', 'הערך הקודם'], correct: 0 },
    { id: 'q4', prompt: `נעילת D, ${ltr('E = 0')}, ו-D משתנה. מה Q?`, options: ['שווה ל-D', 'הערך האחרון שנשמר', 'תמיד 0', 'תמיד 1'], correct: 1 },
    { id: 'q5', prompt: 'נעילה משוערת מארבעה NAND. באיזו קוטביות פעילות S ו-R?', options: ['בנמוך', 'בגבוה', 'בעלייה בלבד', 'אין קוטביות'], correct: 1 },
    { id: 'q6', prompt: `למה נעילת JK רגישת רמה לא מתייצבת כש-${ltr('J = K = 1')}?`, options: ['המשוב מחזיר כל היפוך ומפעיל היפוך נוסף', 'J ו-K מבטלים זה את זה', 'E חוסם את הכניסות', 'השערים איטיים מדי'], correct: 0 },
    { id: 'q7', prompt: 'מה המשמעות של נעילה "שקופה"?', options: ['Q עוקב אחרי הכניסה כל זמן שהשער פתוח', 'אין לה יציאות', 'היא לא צורכת חשמל', 'היא נעולה תמיד'], correct: 0 },
  ],
}

const l3: Lesson = {
  id: 'sw-6-l3', stage: STAGE, order: 3,
  title: 'רמה מול קצה: דלגלגים', minutes: 14,
  blurb: 'למה דלגלג דוגם רק בקצה, איך בונים אותו משתי נעילות, ואיך עובדים D, T ו-JK.',
  source: syl(9),
  steps: [
    {
      id: 'level-edge', kind: 'explain',
      text: `נעילה רגישה לרמה: כל זמן ש-${ltr('CLK = 1')}, Q עוקב אחרי הכניסות. דלגלג ${ltr('(Flip-Flop)')} רגיש לקצה: הוא דוגם את הכניסות רק ברגע שהשעון עולה מ-0 ל-1, ושומר את הערך עד הקצה הבא. בגרף, עמודה היא חצי מחזור או יותר.`,
    },
    widgetStep({
      id: 'scan', widget: 'ClockScope',
      prompt: 'עברו עמודה אחרי עמודה בעזרת החצים. השורה העליונה היא Latch D, והתחתונה Flip-Flop D על אותו שעון ואותו D. תראו איפה הן נפרדות.',
      config: { kind: 'latch-D', clk: CLK, inputs: { D }, q0: 0, showQ: true, compare: 'ff-D' },
      goal: { kind: 'scan' }, example: { cursor: CLK.length - 1, guess: CLK.map(() => null) },
    }),
    {
      id: 'check-differ', kind: 'check',
      prompt: `בעמודה ${firstDiff}, השעון 1 ו-${ltr('D = ' + D[firstDiff])}, והקצה העולה כבר עבר. מה Q בנעילה ומה בדלגלג?`,
      options: [
        `נעילה ${ltr(String(latchQ[firstDiff]))}, דלגלג ${ltr(String(ffQ[firstDiff]))}`,
        `נעילה ${ltr(String(ffQ[firstDiff]))}, דלגלג ${ltr(String(latchQ[firstDiff]))}`,
        `בשניהם ${ltr(String(latchQ[firstDiff]))}`,
        `בשניהם ${ltr(String(ffQ[firstDiff]))}`,
      ],
      correct: 0,
      feedback: [
        'הנעילה פתוחה, ולכן היא מציגה את D של העמודה. הדלגלג דגם את D רק בקצה, ושינוי מאוחר יותר לא משפיע עליו.',
        'ההפך: הנעילה היא שעוקבת אחרי D באמצע שלב השעון, והדלגלג מחכה לקצה הבא.',
        'הם נפרדים כאן בדיוק: הנעילה עוקבת אחרי D, והדלגלג שומר את מה שדגם בקצה.',
        'הדלגלג אכן שומר את הערך שדגם, אבל הנעילה שקופה, ולכן היא מציגה את D הנוכחי.',
      ],
    },
    {
      id: 'master-slave', kind: 'explain',
      text: `אפשר לבנות דלגלג מנעילת D אחת רגישת רמה ועוד אחת הפוכה: אדון ${ltr('(Master)')} ועבד ${ltr('(Slave)')}. כש-${ltr('CLK = 0')} האדון שקוף והעבד נעול. בעלייה האדון ננעל על D והעבד נפתח ומעביר אותו ל-Q. לכן Q משתנה רק בקצה.`,
    },
    widgetStep({
      id: 'predict-d', widget: 'ClockScope',
      prompt: 'זה דלגלג D רגיש לקצה עולה, ו-Q מתחיל ב-0. נחשו את Q בכל עמודה: לחצו על תא מתחת לגרף. הצבע ירוק כשצדקתם.',
      config: { kind: 'ff-D', clk: CLK2, inputs: { D: D2 }, q0: 0, showQ: false },
      goal: { kind: 'predict' }, example: { cursor: 0, guess: guess(ffD2) },
    }),
    {
      id: 'tjk', kind: 'explain',
      text: `דלגלג T: ${ltr('T = 0')} שומר, ${ltr('T = 1')} הופך את Q בקצה. דלגלג JK: 00 שומר, 10 מציב 1, 01 מאפס, 11 הופך. בניגוד לנעילה, כאן ההיפוך בטוח, כי הדלגלג דוגם רק ברגע הקצה ואין משוב באמצע.`,
    },
    widgetStep({
      id: 'predict-jk', widget: 'ClockScope',
      prompt: 'זה דלגלג JK רגיש לקצה עולה, ו-Q מתחיל ב-0. נחשו את Q בכל עמודה. בכל קצה עולה קראו את J ו-K שבעמודה שלפניו.',
      config: { kind: 'ff-JK', clk: CLK2, inputs: { J, K }, q0: 0, showQ: false },
      goal: { kind: 'predict' }, example: { cursor: 0, guess: guess(ffJK) },
    }),
    {
      id: 'toggles', kind: 'check-number',
      prompt: `דלגלג T רגיש לקצה עולה, ${ltr('Q = 0')}, ו-${ltr('T = 1')} בכל אחד מ-9 קצוות עולים רצופים. מה Q אחרי הקצה התשיעי?`,
      answer: '1', compute: () => String(afterToggles(9)),
      feedbackWrong: 'כל קצה הופך את Q: אחרי קצה אחד הוא 1, אחרי שניים 0, וחוזר חלילה. בדקו אם מספר הקצוות זוגי או אי-זוגי.',
    },
    {
      id: 'check-edge', kind: 'check',
      prompt: 'מה הסימן בכניסת השעון של דלגלג שרגיש לקצה עולה?',
      options: ['משולש בלי בועה', 'משולש עם בועה', 'בועה בלי משולש', 'אין סימן מיוחד'],
      correct: 0,
      feedback: [
        'המשולש מסמן רגישות לקצה, ובלי בועה הקצה הוא העולה.',
        'משולש עם בועה פירושו קצה יורד, מ-1 ל-0.',
        'בועה בלי משולש היא רגישות לרמה נמוכה, כלומר נעילה, לא דלגלג.',
        'יש סימן: המשולש הוא ההבדל בין דלגלג לנעילה.',
      ],
    },
    {
      id: 'recap', kind: 'recap',
      points: [
        'נעילה רגישה לרמה: כל זמן שהשעון 1 היא עוקבת. דלגלג רגיש לקצה: הוא דוגם רק בעלייה.',
        'אדון-עבד: שתי נעילות הפוכות, ו-Q משתנה רק בקצה.',
        `דלגלג T הופך כש-${ltr('T = 1')}. דלגלג JK: 00 שומר, 10 מציב, 01 מאפס, 11 הופך.`,
        'משולש בכניסת השעון אומר "קצה". בועה אומרת "יורד" (או "רמה נמוכה" בנעילה).',
      ],
    },
  ],
  skipQuiz: [
    { id: 'q1', prompt: 'מתי דלגלג רגיש לקצה עולה דוגם את הכניסות?', options: ['כל זמן שהשעון 1', 'כל זמן שהשעון 0', 'רק ברגע העלייה מ-0 ל-1', 'רק ברגע הירידה מ-1 ל-0'], correct: 2 },
    { id: 'q2', prompt: 'מה ההבדל בין נעילה לדלגלג?', options: ['נעילה רגישה לרמה, דלגלג לקצה', 'נעילה רגישה לקצה, דלגלג לרמה', 'אין הבדל', 'לנעילה אין יציאה'], correct: 0 },
    { id: 'q3', prompt: `דלגלג T, ${ltr('T = 1')} ו-${ltr('Q = 1')} לפני קצה עולה. מה Q אחריו?`, options: ['0', '1', 'לא מוגדר', 'תלוי ב-J'], correct: 0 },
    { id: 'q4', prompt: `דלגלג JK, ${ltr('J = 1')} ו-${ltr('K = 0')} לפני הקצה. מה Q אחריו?`, options: ['0', '1', 'הערך הקודם', 'הופך'], correct: 1 },
    { id: 'q5', prompt: `דלגלג JK, ${ltr('J = K = 0')}. מה קורה בקצה?`, options: ['Q מציב 1', 'Q מתאפס', 'Q נשאר', 'Q מתהפך'], correct: 2 },
    { id: 'q6', prompt: `באדון-עבד לקצה עולה, מי שקוף כש-${ltr('CLK = 0')}?`, options: ['האדון', 'העבד', 'שניהם', 'אף אחד'], correct: 0 },
    { id: 'q7', prompt: `למה היפוך ${ltr('J = K = 1')} בטוח בדלגלג רגיש לקצה?`, options: ['הוא דוגם רק ברגע הקצה, ואין משוב באמצע', 'כי אין בו משוב בכלל', 'כי השעון איטי', 'כי J ו-K מבוטלים'], correct: 0 },
  ],
}

export const lessons: Lesson[] = [l1, l2, l3]

export const figures: Figures = {}
