const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000
const WEEKS_OF_ROUNDS = 8
const CAPACITY = 8

const SUNDAY = 0
const TUESDAY = 2
const WEDNESDAY = 3
const FRIDAY = 5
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
  {
    slug: 'baan-din',
    nameTh: 'บ้านดิน',
    nameEn: 'Baan Din',
    districtTh: 'ปากเกร็ด',
    districtEn: 'Pak Kret',
    provinceTh: 'นนทบุรี',
    provinceEn: 'Nonthaburi',
    teachesInEnglish: true,
  },
  {
    slug: 'baan-khram',
    nameTh: 'บ้านคราม',
    nameEn: 'Baan Khram',
    districtTh: 'เมือง',
    districtEn: 'Mueang',
    provinceTh: 'สกลนคร',
    provinceEn: 'Sakon Nakhon',
    teachesInEnglish: false,
  },
  {
    slug: 'baan-rom',
    nameTh: 'บ้านร่ม',
    nameEn: 'Baan Rom',
    districtTh: 'สันกำแพง',
    districtEn: 'San Kamphaeng',
    provinceTh: 'เชียงใหม่',
    provinceEn: 'Chiang Mai',
    teachesInEnglish: true,
  },
  {
    slug: 'baan-mai',
    nameTh: 'บ้านไหม',
    nameEn: 'Baan Mai',
    districtTh: 'ปักธงชัย',
    districtEn: 'Pak Thong Chai',
    provinceTh: 'นครราชสีมา',
    provinceEn: 'Nakhon Ratchasima',
    teachesInEnglish: false,
  },
  {
    slug: 'baan-muay',
    nameTh: 'บ้านมวย',
    nameEn: 'Baan Muay',
    districtTh: 'หัวหิน',
    districtEn: 'Hua Hin',
    provinceTh: 'ประจวบคีรีขันธ์',
    provinceEn: 'Prachuap Khiri Khan',
    teachesInEnglish: true,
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
  {
    houseSlug: 'baan-din',
    slug: 'first-pot',
    craft: 'pottery',
    titleTh: 'ปั้นหม้อดินใบแรก',
    titleEn: 'Throw your first clay pot',
    descriptionTh: 'นวดดิน ตั้งศูนย์บนแป้นหมุน แล้วค่อย ๆ ดึงดินขึ้นเป็นหม้อ เบี้ยวก็เก็บไว้ได้ ครูเผาให้แล้วส่งถึงบ้าน',
    descriptionEn:
      'Knead the clay, centre it on the wheel, then slowly pull it up into a pot. Wonky ones count too. Your teacher fires it and sends it to your home.',
    includedTh: ['ดิน แป้นหมุน และเครื่องมือ', 'ผ้ากันเปื้อน', 'ค่าเผาและค่าส่งหม้อหนึ่งใบ'],
    includedEn: ['Clay, wheel and tools', 'Apron', 'Firing and delivery of one pot'],
    imagePath: '/brand/photos/art-pottery.jpg',
    imageAltTh: 'ภาพสามมิติของหม้อดินเผาบนจานสีขาว',
    imageAltEn: '3D picture of a clay pot on a white plate',
    priceSatang: 85_000,
    isBeginnerFriendly: true,
    isSoloFriendly: true,
    firstRound: { weekday: SUNDAY, hour: 13, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-khram',
    slug: 'indigo-scarf',
    craft: 'dyeing',
    titleTh: 'ย้อมครามผ้าพันคอ',
    titleEn: 'Dye a scarf in indigo',
    descriptionTh: 'มัด พับ หนีบผ้าเป็นลายของตัวเอง แล้วจุ่มลงหม้อคราม ดูผ้าเปลี่ยนจากเขียวเป็นน้ำเงินตอนโดนลม',
    descriptionEn:
      'Tie, fold and clamp your own pattern, then dip it in the indigo pot. Watch the cloth turn from green to blue as it meets the air.',
    includedTh: ['ผ้าพันคอฝ้ายหนึ่งผืน', 'น้ำครามและอุปกรณ์มัดย้อม', 'ถุงมือและผ้ากันเปื้อน'],
    includedEn: ['One cotton scarf', 'Indigo and tie-dye tools', 'Gloves and apron'],
    imagePath: '/brand/photos/art-dyeing.jpg',
    imageAltTh: 'ภาพสามมิติของหยดสีครามเหนือชามน้ำย้อม',
    imageAltEn: '3D picture of an indigo drop above a bowl of dye',
    priceSatang: 95_000,
    isBeginnerFriendly: true,
    isSoloFriendly: true,
    firstRound: { weekday: SATURDAY, hour: 14, weeksAhead: 1, durationHours: 3 },
  },
  {
    houseSlug: 'baan-rom',
    slug: 'paper-umbrella',
    craft: 'painting',
    titleTh: 'วาดลายร่มกระดาษสา',
    titleEn: 'Paint a paper umbrella',
    descriptionTh: 'ร่างลายบนร่มกระดาษสา แล้วลงสีทีละกลีบ ไม่เคยจับพู่กันก็ได้ ครูมีลายง่าย ๆ ให้เริ่ม',
    descriptionEn:
      'Sketch on a mulberry paper umbrella, then paint it one petal at a time. Never held a brush? Your teacher has easy patterns to start with.',
    includedTh: ['ร่มกระดาษสาหนึ่งคัน', 'สีและพู่กัน', 'ร่มที่วาดเองกลับบ้าน'],
    includedEn: [
      'One mulberry paper umbrella',
      'Paint and brushes',
      'The umbrella you paint, to take home',
    ],
    imagePath: '/brand/photos/art-painting.jpg',
    imageAltTh: 'ภาพสามมิติของจานสีกับพู่กัน',
    imageAltEn: '3D picture of a paint palette and a brush',
    priceSatang: 55_000,
    isBeginnerFriendly: true,
    isSoloFriendly: true,
    firstRound: { weekday: WEDNESDAY, hour: 10, weeksAhead: 1, durationHours: 3 },
  },
  {
    houseSlug: 'baan-mai',
    slug: 'silk-weaving',
    craft: 'weaving',
    titleTh: 'ทอผ้าไหมบนกี่ไม้',
    titleEn: 'Weave silk on a wooden loom',
    descriptionTh: 'คลาสเต็มวันสำหรับคนที่เคยทอมาบ้าง ขึ้นเส้นยืน คุมจังหวะเท้ากับมือ แล้วทอลายจนได้ผ้าหนึ่งผืน',
    descriptionEn:
      'A full day for people who have woven a little before. Set up the warp, find the rhythm between feet and hands, and weave a patterned piece of your own.',
    includedTh: ['เส้นไหมและกี่ไม้', 'มื้อเที่ยงที่บ้านครู', 'ผ้าที่ทอเองกลับบ้าน'],
    includedEn: [
      'Silk thread and a wooden loom',
      'Lunch at your teacher’s house',
      'The cloth you weave, to take home',
    ],
    imagePath: '/brand/photos/art-weaving.jpg',
    imageAltTh: 'ภาพสามมิติของหลอดด้ายสีเขียว',
    imageAltEn: '3D picture of a spool of green thread',
    priceSatang: 180_000,
    isBeginnerFriendly: false,
    isSoloFriendly: true,
    firstRound: { weekday: FRIDAY, hour: 9, weeksAhead: 0, durationHours: 6 },
  },
  {
    houseSlug: 'baan-muay',
    slug: 'muay-thai-basics',
    craft: 'muaythai',
    titleTh: 'มวยไทยยกแรก',
    titleEn: 'Your first round of Muay Thai',
    descriptionTh: 'พันมือ ยืนให้มั่น แล้วลองหมัด เท้า เข่า ศอกกับเป้า ไม่มีการชกกันจริง เหนื่อยเมื่อไหร่พักได้',
    descriptionEn:
      'Wrap your hands, find your stance, then try punches, kicks, knees and elbows on the pads. No sparring, and you can rest whenever you like.',
    includedTh: ['นวมและผ้าพันมือ', 'น้ำดื่มและผ้าเย็น'],
    includedEn: ['Gloves and hand wraps', 'Water and a cold towel'],
    imagePath: '/brand/photos/art-muaythai.jpg',
    imageAltTh: 'ภาพสามมิติของนวมมวยสีฟ้า',
    imageAltEn: '3D picture of a blue boxing glove',
    priceSatang: 70_000,
    isBeginnerFriendly: true,
    isSoloFriendly: true,
    firstRound: { weekday: TUESDAY, hour: 17, weeksAhead: 1, durationHours: 2 },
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
