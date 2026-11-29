import type { ClassDef, ClassId, ClassPalette, ItemDef, SigSlot, SlotId } from './types'
import { CLASS_IDS } from './types'

/**
 * The fixed catalog (spec 5.4, 5.9.6): the 10 classes of the vision and their items. Ids never change once
 * shipped (tests/rpg/catalog.test.ts holds the list). The art tasks draw these items; they do not edit them.
 */

const palette = (id: ClassId): ClassPalette => ({
  primary: `var(--rpg-${id}-primary)`,
  secondary: `var(--rpg-${id}-secondary)`,
  accent: `var(--rpg-${id}-accent)`,
  glow: `var(--rpg-${id}-glow)`,
})

const cls = (c: Omit<ClassDef, 'palette'>): ClassDef => ({ ...c, palette: palette(c.id) })

export const CLASSES: Record<ClassId, ClassDef> = {
  vlsi: cls({ id: 'vlsi', name: 'מתכנן שבבים', nameEn: 'VLSI Architect', specialty: 'תכנון שבבים', tower: 'חדר נקי עם וייפרים', companion: 'רובוט־טרנזיסטור', emblem: '▦', blurb: 'מיליארדי טרנזיסטורים על סנטימטר אחד של סיליקון.' }),
  device: cls({ id: 'device', name: 'מהנדס התקני מוליכים למחצה', nameEn: 'Device Engineer', specialty: 'ננו־אלקטרוניקה', tower: 'מעבדת התקנים', companion: 'אלקטרון מקפץ', emblem: '⚛', blurb: 'מה קורה בתוך הטרנזיסטור, אלקטרון אחרי אלקטרון.' }),
  power: cls({ id: 'power', name: 'מהנדס מערכות הספק', nameEn: 'Power Engineer', specialty: 'זרם חזק', tower: 'תחנת כוח', companion: 'גולם מתכת', emblem: '⚡', blurb: 'רשתות, שנאים ומגה־וואטים.' }),
  rf: cls({ id: 'rf', name: 'מהנדס תקשורת ו-RF', nameEn: 'RF Engineer', specialty: 'תקשורת ואנטנות', tower: 'מגדל אנטנות', companion: 'עטלף משדר', emblem: '📡', blurb: 'גלים באוויר, אנטנות ותדרים.' }),
  dsp: cls({ id: 'dsp', name: 'מהנדס עיבוד אותות', nameEn: 'DSP Engineer', specialty: 'עיבוד אותות', tower: 'חדר הקלטות', companion: 'ינשוף עם אוזניות', emblem: '〰', blurb: 'מסננים, ספקטרום ו-FFT.' }),
  control: cls({ id: 'control', name: 'מהנדס בקרה ורובוטיקה', nameEn: 'Control Engineer', specialty: 'בקרה ורובוטיקה', tower: 'סדנת רובוטים', companion: 'כלב־רובוט', emblem: '⚙', blurb: 'משוב, יציבות ורובוטים שעומדים זקוף.' }),
  embedded: cls({ id: 'embedded', name: 'מהנדס מערכות משובצות', nameEn: 'Embedded Engineer', specialty: 'מערכות משובצות', tower: 'מעבדת חומרה', companion: 'חתול־מעבד', emblem: '⌗', blurb: 'קוד שרץ על הלוח, קרוב לפינים.' }),
  photonics: cls({ id: 'photonics', name: 'מהנדס אלקטרו־אופטיקה', nameEn: 'Photonics Engineer', specialty: 'אופטיקה ולייזרים', tower: 'מעבדת לייזרים', companion: 'פרפר אור', emblem: '✦', blurb: 'לייזרים, סיבים ואור שנושא מידע.' }),
  biomed: cls({ id: 'biomed', name: 'מהנדס ביו־רפואי', nameEn: 'Biomedical Engineer', specialty: 'ביו־רפואה', tower: 'מעבדת ביו־רפואה', companion: 'קיפוד־סנסור', emblem: '♥', blurb: 'חשמל שמודד, מרפא ומציל.' }),
  theorist: cls({ id: 'theorist', name: 'חוקר תאורטי', nameEn: 'Theorist', specialty: 'יסודות ומתמטיקה', tower: 'ספרייה עתיקה ומגדל תצפית', companion: 'ינשוף ספרן', emblem: '∑', rankTitle: 'חוקר', blurb: 'הוכחות, אלגברה בוליאנית וכוכבים מעל הספרייה.' }),
}

/** The class shown while none is chosen (spec 5.4). */
export const DEFAULT_CLASS: ClassId = 'theorist'

export const CLASS_LIST: ClassDef[] = CLASS_IDS.map(id => CLASSES[id])

/** The four shared furniture items (spec 5.5), 40–80 coins each, tinted by the current class's palette. */
export const SHARED_ITEMS: ItemDef[] = [
  { id: 'shared.desk', classId: 'shared', slot: 'desk', price: 80, name: 'שולחן עבודה', desc: 'שולחן עץ רחב עם מגירה, למחברת ולעט.' },
  { id: 'shared.shelf', classId: 'shared', slot: 'shelf', price: 60, name: 'מדף', desc: 'כוננית קיר עם שלושה מדפים.' },
  { id: 'shared.light', classId: 'shared', slot: 'light', price: 50, name: 'מנורה תלויה', desc: 'מנורה שתלויה מהתקרה ומאירה את החדר.' },
  { id: 'shared.rug', classId: 'shared', slot: 'rug', price: 40, name: 'שטיח', desc: 'שטיח ארוג במרכז החדר.' },
]

type Sig = [slug: string, name: string, price: number, desc: string]
/**
 * Six signature items per class, in slot order sig1–sig6. sig1 hangs on the left wall and sig2 on the right wall
 * (flat pictures); sig3–sig6 stand on the floor (see SLOT_PLACEMENT in art/iso.ts). Every class totals 1300
 * coins, so a full tower (with the 230 of shared furniture) costs 1530.
 */
const SIGNATURE: Record<ClassId, [Sig, Sig, Sig, Sig, Sig, Sig]> = {
  theorist: [
    ['chalkboard', 'לוח גיר עם משוואות', 200, 'לוח שחור עם חוקי דה־מורגן וטבלת אמת בגיר.'],
    ['astrolabe', 'אסטרולב', 260, 'מכשיר פליז עתיק למדידת גובה הכוכבים, תלוי על הקיר.'],
    ['books', 'ערימת ספרים', 120, 'כרכים עבים של בול, שאנון וטיורינג.'],
    ['globe', 'גלובוס', 180, 'גלובוס עתיק על מעמד עץ.'],
    ['candle', 'פמוט ונר', 160, 'פמוט פליז גבוה ונר שדולק בלילות כתיבה.'],
    ['telescope', 'טלסקופ', 380, 'טלסקופ פליז על חצובה, מכוון אל חלון התצפית.'],
  ],
  vlsi: [
    ['layout-screen', 'מסך Layout', 200, 'מסך שמציג שכבות מתכת ופוליסיליקון של תא תקני.'],
    ['die-shot', 'תצלום Die ממוסגר', 160, 'תצלום מיקרוסקופ צבעוני של שבב שלם.'],
    ['wafer-rack', 'מתקן וייפרים', 180, 'קסטה שקופה עם וייפרים מבריקים.'],
    ['stepper', 'מכונת ליתוגרפיה (Stepper)', 380, 'מכונה שמקרינה את המסכה על הוייפר באור UV.'],
    ['probe-station', 'תחנת Probe', 260, 'מיקרוסקופ עם מחטים שבודקות שבב על הוייפר.'],
    ['eda-server', 'שרת EDA', 120, 'ארון שרתים שמריץ סינתזה ו-Place & Route.'],
  ],
  device: [
    ['band-diagram', 'דיאגרמת פסי אנרגיה', 160, 'פוסטר של צומת p–n עם פס הולכה ופס ערכיות.'],
    ['iv-curve', 'צג עקומות I–V', 200, 'צג שמשרטט את עקומות האופייניות של טרנזיסטור.'],
    ['furnace', 'תנור דיפוזיה', 260, 'תנור צינור לוהט לסימום וחמצון של סיליקון.'],
    ['sem', 'מיקרוסקופ אלקטרונים (SEM)', 380, 'עמודת SEM שרואה מבנים של ננומטרים.'],
    ['ingot', 'גביש סיליקון (Ingot)', 120, 'גליל סיליקון חד־גבישי על מעמד.'],
    ['cryostat', 'קריוסטט', 180, 'מיכל קירור שמוריד דגימות קרוב לאפס המוחלט.'],
  ],
  power: [
    ['grid-panel', 'לוח בקרת רשת', 200, 'מפת רשת החשמל עם קווי מתח ונורות מצב.'],
    ['breaker-panel', 'לוח מפסקים', 160, 'ארון מפסקים עם ידיות ומדי זרם.'],
    ['transformer', 'שנאי', 260, 'שנאי עם ליבת ברזל וסלילים.'],
    ['tesla-coil', 'סליל טסלה', 380, 'סליל טסלה עם טורוס וברקים.'],
    ['generator', 'גנרטור', 180, 'גנרטור סינכרוני עם רוטור מסתובב.'],
    ['wind-turbine', 'דגם טורבינת רוח', 120, 'דגם של טורבינת רוח עם שלושה להבים.'],
  ],
  rf: [
    ['smith-chart', "דיאגרמת סמית'", 160, 'פוסטר של דיאגרמת סמית\' להתאמת עכבות.'],
    ['spectrum-analyzer', 'מנתח ספקטרום', 200, 'צג עם קו ספקטרום ושיא ליד הנושא.'],
    ['dish', 'צלחת לוויין', 380, 'צלחת פרבולית שמכוונת אל השמיים.'],
    ['yagi', 'אנטנת Yagi', 180, 'אנטנה כיוונית עם שורת מכוונים.'],
    ['radio', 'מקלט רדיו', 120, 'מקלט עם חוגת כוונון ורמקול.'],
    ['horn', 'אנטנת צופר (Horn)', 260, 'אנטנת צופר על מעמד, לגלי מיקרו.'],
  ],
  dsp: [
    ['spectrogram', 'ספקטרוגרמה', 200, 'צג שמציג תדר מול זמן בצבעים.'],
    ['acoustic-panel', 'לוחות בידוד אקוסטי', 120, 'לוחות ספוג משוננים שבולעים הדים.'],
    ['mixer', 'שולחן מיקס', 380, 'שולחן מיקס עם פיידרים ומדי עוצמה.'],
    ['monitor-speaker', 'רמקול מוניטור', 180, 'רמקול אולפן עם וופר וטוויטר.'],
    ['microphone', 'מיקרופון אולפן', 160, 'מיקרופון קונדנסר על זרוע עם מסנן פופ.'],
    ['synth', 'סינתיסייזר', 260, 'סינתיסייזר מודולרי עם כבלים וכפתורים.'],
  ],
  control: [
    ['bode-plot', 'דיאגרמת Bode', 160, 'פוסטר של הגבר ופאזה מול תדר.'],
    ['block-diagram', 'לוח דיאגרמת בלוקים', 200, 'לוח מחיק עם חוג משוב סגור.'],
    ['robot-arm', 'זרוע רובוטית', 380, 'זרוע עם שלושה מפרקים ותפסנית.'],
    ['pendulum', 'מטוטלת הפוכה', 260, 'עגלה שמאזנת מוט זקוף.'],
    ['drone', 'רחפן', 180, 'רחפן עם ארבעה מדחפים על משטח נחיתה.'],
    ['conveyor', 'מסוע', 120, 'מסוע קטן עם ארגזים וחיישן.'],
  ],
  embedded: [
    ['pinout-poster', 'פוסטר Pinout', 120, 'פוסטר של מיקרו־בקר עם מספרי הפינים.'],
    ['logic-analyzer', 'צג Logic Analyzer', 200, 'צג עם ערוצים דיגיטליים ופענוח של SPI.'],
    ['oscilloscope', 'אוסצילוסקופ', 380, 'אוסצילוסקופ שולחני עם גל על המסך.'],
    ['solder-station', 'תחנת הלחמה', 160, 'מלחם על מעמד, ספוג ובדיל.'],
    ['dev-board', 'לוח פיתוח', 180, 'לוח פיתוח עם נוריות, כפתורים וכבל USB.'],
    ['3d-printer', 'מדפסת תלת־ממד', 260, 'מדפסת שבונה מארז שכבה אחרי שכבה.'],
  ],
  photonics: [
    ['spectrum-poster', 'פוסטר הספקטרום האלקטרומגנטי', 120, 'מגלי רדיו ועד קרני גמא, עם האור הנראה באמצע.'],
    ['interference', 'תבנית התאבכות', 200, 'מסך שמציג פסי התאבכות משני סדקים.'],
    ['laser', 'לייזר', 380, 'ראש לייזר על מעמד עם קרן חדה.'],
    ['prism', 'מנסרה', 160, 'מנסרת זכוכית שמפרקת אור לבן לקשת.'],
    ['fiber-spool', 'סליל סיב אופטי', 180, 'סליל סיב שהאור זורם בו.'],
    ['optical-table', 'שולחן אופטי', 260, 'שולחן עם מראות, עדשות ומפצל קרן.'],
  ],
  biomed: [
    ['ecg-monitor', 'צג ECG', 200, 'צג שמציג את גל ה-QRS של הלב.'],
    ['mri-scan', 'סריקת MRI', 120, 'לוח אור עם פרוסות של סריקת מוח.'],
    ['microscope', 'מיקרוסקופ', 180, 'מיקרוסקופ אור עם תאים בשקופית.'],
    ['dna-model', 'דגם DNA', 160, 'סליל כפול על מעמד.'],
    ['prosthetic', 'יד תותבת', 380, 'יד רובוטית שנשלטת מאותות שריר (EMG).'],
    ['centrifuge', 'צנטריפוגה', 260, 'צנטריפוגה עם מבחנות שמסתובבות.'],
  ],
}

const SIG_ORDER: SigSlot[] = ['sig1', 'sig2', 'sig3', 'sig4', 'sig5', 'sig6']

export const SIGNATURE_ITEMS: ItemDef[] = CLASS_IDS.flatMap(classId =>
  SIGNATURE[classId].map(([slug, name, price, desc], i): ItemDef => ({ id: `${classId}.${slug}`, classId, slot: SIG_ORDER[i], price, name, desc })))

export const ITEMS: ItemDef[] = [...SIGNATURE_ITEMS, ...SHARED_ITEMS]
const BY_ID = new Map(ITEMS.map(i => [i.id, i]))

/** The item with this id; undefined for an id that is not in the catalog (it is then never shown or charged). */
export const findItem = (id: string): ItemDef | undefined => BY_ID.get(id)

/** The items the tower and the shop offer for `classId`: its six signature items, then the shared furniture. */
export const itemsForClass = (classId: ClassId): ItemDef[] => [...SIGNATURE_ITEMS.filter(i => i.classId === classId), ...SHARED_ITEMS]

/** Whether `item` may be equipped while `classId` is the current class. */
export const usableBy = (item: ItemDef, classId: ClassId): boolean => item.classId === 'shared' || item.classId === classId

export const slotOf = (id: string): SlotId | undefined => findItem(id)?.slot

/** Selling refunds half the price, rounded down (spec 5.2). */
export const refundOf = (item: Pick<ItemDef, 'price'>): number => Math.floor(item.price / 2)

/** The price of the whole tower of a class (its signature items and the shared furniture). */
export const towerPrice = (classId: ClassId): number => itemsForClass(classId).reduce((s, i) => s + i.price, 0)
