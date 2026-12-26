const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000
const WEEKS_OF_ROUNDS = 8
const CAPACITY = 8

const SUNDAY = 0
const SATURDAY = 6

type FirstRound = { weekday: number; hour: number; weeksAhead: number; durationHours: number }

export const DEMO_HOUSES = [
  {
    slug: 'baan-kanom',
    nameTh: 'บ้านขนม',
    nameEn: 'Baan Kanom',
    districtTh: 'พระนคร',
    districtEn: 'Phra Nakhon',
    provinceTh: 'กรุงเทพฯ',
    provinceEn: 'Bangkok',
    teachesInEnglish: true,
  },
  {
    slug: 'baan-krua',
    nameTh: 'บ้านครัว',
    nameEn: 'Baan Krua',
    districtTh: 'เมือง',
    districtEn: 'Mueang',
    provinceTh: 'เชียงใหม่',
    provinceEn: 'Chiang Mai',
    teachesInEnglish: true,
  },
  {
    slug: 'baan-prik-kaeng',
    nameTh: 'บ้านพริกแกง',
    nameEn: 'Baan Prik Kaeng',
    districtTh: 'เมือง',
    districtEn: 'Mueang',
    provinceTh: 'ภูเก็ต',
    provinceEn: 'Phuket',
    teachesInEnglish: false,
  },
] as const

export const DEMO_WORKSHOPS = [
  {
    houseSlug: 'baan-kanom',
    slug: 'kanom-krok',
    craft: 'cooking',
    titleTh: 'ทำขนมครกเตาถ่าน',
    titleEn: 'Kanom krok on a charcoal stove',
    descriptionTh:
      'ก่อเตาถ่าน ผสมแป้ง หยอดหน้ากะทิ แล้วแคะขนมครกร้อน ๆ จากเตาด้วยตัวเอง ครูอยู่ข้าง ๆ ตลอด ไหม้บ้างไม่เป็นไร',
    descriptionEn:
      'Light the charcoal, mix the batter, pour in the coconut cream, then lift hot kanom krok off the stove yourself. Your teacher stays beside you, and a few burnt ones are fine.',
    includedTh: ['เตา ถ่าน แป้ง และกะทิ', 'ผ้ากันเปื้อน', 'ขนมครกที่ทำเองกลับบ้าน'],
    includedEn: [
      'Stove, charcoal, batter and coconut cream',
      'Apron',
      'The kanom krok you make, to take home',
    ],
    imagePath: '/brand/photos/kanom-krok.jpg',
    imageAltTh: 'สองคนกำลังหยอดขนมครกบนเตา',
    imageAltEn: 'Two people pouring kanom krok batter on the stove',
    priceSatang: 65_000,
    isBeginnerFriendly: true,
    isSoloFriendly: true,
    firstRound: { weekday: SATURDAY, hour: 10, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-krua',
    slug: 'thai-cooking-4-dishes',
    craft: 'cooking',
    titleTh: 'อาหารไทย 4 เมนูในเช้าเดียว',
    titleEn: 'Four Thai dishes in one morning',
    descriptionTh: 'เลือกวัตถุดิบ หั่น ตำ ผัด แล้วแกงจนครบสี่เมนู ครูทำให้ดูทีละขั้น จบแล้วนั่งกินด้วยกัน',
    descriptionEn:
      'Pick the ingredients, then chop, pound, stir-fry and simmer your way through four dishes. Your teacher shows each step, and everyone eats together at the end.',
    includedTh: ['วัตถุดิบครบทั้งสี่เมนู', 'เตา มีด และผ้ากันเปื้อน', 'มื้อเที่ยงจากฝีมือตัวเอง'],
    includedEn: [
      'Ingredients for all four dishes',
      'Stove, knife and apron',
      'A lunch you cooked yourself',
    ],
    imagePath: '/brand/photos/thai-cooking.jpg',
    imageAltTh: 'ครูสอนทำอาหารกับนักเรียนแปดคนรอบโต๊ะ',
    imageAltEn: 'A cooking teacher and eight students around a table',
    priceSatang: 120_000,
    isBeginnerFriendly: true,
    isSoloFriendly: true,
    firstRound: { weekday: SUNDAY, hour: 9, weeksAhead: 0, durationHours: 4 },
  },
  {
    houseSlug: 'baan-prik-kaeng',
    slug: 'curry-paste',
    craft: 'cooking',
    titleTh: 'ตำพริกแกงด้วยมือตัวเอง',
    titleEn: 'Pound your own curry paste',
    descriptionTh: 'รู้จักสมุนไพรทีละอย่าง แล้วลงมือตำจนพริกแกงเนียนหอม เผ็ดแค่ไหนเลือกเองได้',
    descriptionEn:
      'Meet each herb, then pound until the paste is smooth and fragrant. You decide how hot it gets.',
    includedTh: ['ครกหินและสมุนไพรสด', 'ผ้ากันเปื้อน', 'พริกแกงที่ตำเองกลับบ้าน'],
    includedEn: [
      'Stone mortar and fresh herbs',
      'Apron',
      'The curry paste you pound, to take home',
    ],
    imagePath: '/brand/photos/curry-paste.jpg',
    imageAltTh: 'นักเรียนใส่ผ้ากันเปื้อนกำลังตำพริกแกง',
    imageAltEn: 'Students in aprons pounding curry paste',
    priceSatang: 90_000,
    isBeginnerFriendly: true,
    isSoloFriendly: true,
    firstRound: { weekday: SATURDAY, hour: 13, weeksAhead: 1, durationHours: 3 },
  },
] as const

/** Weekly rounds counted from `now`, so the demo always has classes to show. */
export function getDemoRounds(first: FirstRound, now: Date) {
  // Thailand is UTC+7 all year. Shifting the clock lets the UTC methods read Bangkok time.
  const bangkokNow = new Date(now.getTime() + 7 * HOUR_MS)
  const daysUntil = (first.weekday - bangkokNow.getUTCDay() + 7) % 7 || 7
  const bangkokMidnight = Math.floor(bangkokNow.getTime() / DAY_MS) * DAY_MS
  const firstStart =
    bangkokMidnight + (daysUntil + first.weeksAhead * 7) * DAY_MS + (first.hour - 7) * HOUR_MS

  return Array.from({ length: WEEKS_OF_ROUNDS }, (_, week) => {
    const startsAt = firstStart + week * 7 * DAY_MS
    return {
      startsAt: new Date(startsAt),
      endsAt: new Date(startsAt + first.durationHours * HOUR_MS),
      capacity: CAPACITY,
    }
  })
}
