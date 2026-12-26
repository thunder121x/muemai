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
  },
  {
    slug: 'baan-krua',
    nameTh: 'บ้านครัว',
    nameEn: 'Baan Krua',
    districtTh: 'เมือง',
    districtEn: 'Mueang',
    provinceTh: 'เชียงใหม่',
    provinceEn: 'Chiang Mai',
  },
  {
    slug: 'baan-prik-kaeng',
    nameTh: 'บ้านพริกแกง',
    nameEn: 'Baan Prik Kaeng',
    districtTh: 'เมือง',
    districtEn: 'Mueang',
    provinceTh: 'ภูเก็ต',
    provinceEn: 'Phuket',
  },
] as const

export const DEMO_WORKSHOPS = [
  {
    houseSlug: 'baan-kanom',
    slug: 'kanom-krok',
    craft: 'cooking',
    titleTh: 'ทำขนมครกเตาถ่าน',
    titleEn: 'Kanom krok on a charcoal stove',
    imagePath: '/brand/photos/kanom-krok.jpg',
    imageAltTh: 'สองคนกำลังหยอดขนมครกบนเตา',
    imageAltEn: 'Two people pouring kanom krok batter on the stove',
    priceSatang: 65_000,
    isBeginnerFriendly: true,
    firstRound: { weekday: SATURDAY, hour: 10, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-krua',
    slug: 'thai-cooking-4-dishes',
    craft: 'cooking',
    titleTh: 'อาหารไทย 4 เมนูในเช้าเดียว',
    titleEn: 'Four Thai dishes in one morning',
    imagePath: '/brand/photos/thai-cooking.jpg',
    imageAltTh: 'ครูสอนทำอาหารกับนักเรียนแปดคนรอบโต๊ะ',
    imageAltEn: 'A cooking teacher and eight students around a table',
    priceSatang: 120_000,
    isBeginnerFriendly: true,
    firstRound: { weekday: SUNDAY, hour: 9, weeksAhead: 0, durationHours: 4 },
  },
  {
    houseSlug: 'baan-prik-kaeng',
    slug: 'curry-paste',
    craft: 'cooking',
    titleTh: 'ตำพริกแกงด้วยมือตัวเอง',
    titleEn: 'Pound your own curry paste',
    imagePath: '/brand/photos/curry-paste.jpg',
    imageAltTh: 'นักเรียนใส่ผ้ากันเปื้อนกำลังตำพริกแกง',
    imageAltEn: 'Students in aprons pounding curry paste',
    priceSatang: 90_000,
    isBeginnerFriendly: true,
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
