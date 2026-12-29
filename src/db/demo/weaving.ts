import {
  buildSamples,
  FRIDAY,
  MONDAY,
  SATURDAY,
  SUNDAY,
  THURSDAY,
  TUESDAY,
  WEDNESDAY,
} from './build'

export const WEAVING = buildSamples('weaving', [
  {
    houseSlug: 'baan-phrae-wa',
    slug: 'cotton-coaster',
    picture: 1,
    th: {
      title: 'ที่รองแก้วทอมือ',
      description: 'เริ่มจากกี่เล็กบนโต๊ะ สอดด้ายขึ้นลงทีละเส้น สองชั่วโมงก็ได้ที่รองแก้วของตัวเอง',
      included: ['กี่ตั้งโต๊ะให้ยืม', 'ด้ายฝ้ายเลือกสีได้', 'ที่รองแก้วสองแผ่นกลับบ้าน'],
    },
    en: {
      title: 'Hand-woven coasters',
      description:
        'Start on a small table loom, passing the thread over and under. Two hours later you have your own coasters.',
      included: [
        'A table loom to use',
        'Cotton thread in your colors',
        'Two coasters, to take home',
      ],
    },
    priceBaht: 480,
    firstRound: { weekday: TUESDAY, hour: 10, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-phrae-wa',
    slug: 'phrae-wa-pattern',
    picture: 2,
    th: {
      title: 'เก็บลายแพรวาด้วยนิ้ว',
      description: 'ใช้นิ้วก้อยเกาะเส้นไหมสอดสีทีละจุด เป็นงานละเอียด ควรเคยทอผ้ามาก่อน',
      included: ['เส้นไหมหลายสี', 'มื้อเที่ยงที่บ้านครู', 'ผ้าชิ้นเล็กที่ทอเองกลับบ้าน'],
    },
    en: {
      title: 'Phrae wa patterns by finger',
      description:
        'Pick up silk threads with your little finger and add color one point at a time. Fine work, best if you have woven before.',
      included: [
        'Silk in many colors',
        'Lunch at your teacher’s house',
        'The small piece you weave, to take home',
      ],
    },
    priceBaht: 1900,
    isBeginnerFriendly: false,
    firstRound: { weekday: THURSDAY, hour: 9, weeksAhead: 0, durationHours: 6 },
  },
  {
    houseSlug: 'baan-phrae-wa',
    slug: 'silk-from-cocoon',
    picture: 3,
    th: {
      title: 'สาวไหมจากรัง',
      description: 'ดูตัวไหม ต้มรัง แล้วสาวออกมาเป็นเส้นยาว เส้นบางจนแทบมองไม่เห็น แต่เหนียวกว่าที่คิด',
      included: ['รังไหมและอุปกรณ์', 'น้ำและของว่าง', 'เส้นไหมหนึ่งไจเล็กกลับบ้าน'],
    },
    en: {
      title: 'Silk from the cocoon',
      description:
        'Meet the silkworms, simmer the cocoons and reel out the long thread. You can hardly see it, yet it is stronger than you expect.',
      included: ['Cocoons and tools', 'Water and a snack', 'A small skein of silk, to take home'],
    },
    priceBaht: 700,
    firstRound: { weekday: SATURDAY, hour: 9, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-phrae-wa',
    slug: 'woven-bracelet',
    picture: 4,
    th: {
      title: 'ข้อมือด้ายทอคู่',
      description: 'ทอเส้นเล็ก ๆ ไว้ใส่เองหนึ่งเส้น แลกกับเพื่อนอีกหนึ่งเส้น ทำไปคุยไปได้สบาย',
      included: ['ด้ายเลือกสีได้', 'สายข้อมือสองเส้นกลับบ้าน'],
    },
    en: {
      title: 'A pair of woven bracelets',
      description:
        'Weave one narrow band for yourself and one to swap with a friend. Easy enough to chat all the way through.',
      included: ['Thread in your colors', 'Two bracelets, to take home'],
    },
    priceBaht: 390,
    isSoloFriendly: false,
    firstRound: { weekday: SUNDAY, hour: 14, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-lai-nam',
    slug: 'flowing-water-cloth',
    picture: 5,
    th: {
      title: 'ลายน้ำไหลเมืองน่าน',
      description: 'ทอลายขั้นบันไดที่มองแล้วเหมือนสายน้ำ ต้องคุมด้ายหลายสีพร้อมกัน เหมาะกับคนที่เคยนั่งกี่มาแล้ว',
      included: ['ด้ายฝ้ายและกี่ไม้', 'มื้อเที่ยง', 'ผ้าที่ทอเองกลับบ้าน'],
    },
    en: {
      title: 'Nan’s flowing-water pattern',
      description:
        'Weave the stepped pattern that looks like a stream. You handle several colors at once, so it suits people who have used a loom.',
      included: ['Cotton thread and a wooden loom', 'Lunch', 'The cloth you weave, to take home'],
    },
    priceBaht: 1700,
    isBeginnerFriendly: false,
    firstRound: { weekday: MONDAY, hour: 9, weeksAhead: 1, durationHours: 6 },
  },
  {
    houseSlug: 'baan-lai-nam',
    slug: 'first-loom',
    picture: 1,
    th: {
      title: 'นั่งกี่ครั้งแรก',
      description: 'ครูขึ้นเส้นยืนไว้ให้แล้ว คุณแค่เหยียบ พุ่งกระสวย แล้วกระทบ พอจับจังหวะได้จะเพลินจนลืมเวลา',
      included: ['กี่ไม้และด้ายฝ้าย', 'ผ้าผืนเล็กที่ทอเองกลับบ้าน'],
    },
    en: {
      title: 'Your first time at a loom',
      description:
        'The loom is ready for you. Just step, pass the shuttle and beat. Once you find the rhythm, you forget the time.',
      included: ['Wooden loom and cotton thread', 'The small cloth you weave, to take home'],
    },
    priceBaht: 750,
    firstRound: { weekday: WEDNESDAY, hour: 9, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-lai-nam',
    slug: 'wall-hanging',
    picture: 2,
    th: {
      title: 'ผ้าแขวนผนังด้ายหนา',
      description: 'ใช้ด้ายหนาบ้างบางบ้าง ใส่พู่ ใส่ปม เว้นช่องตามใจ ไม่มีแบบให้ทำตาม มีแต่ครูคอยช่วย',
      included: ['กรอบทอและด้ายหลายแบบ', 'ไม้แขวน', 'งานที่ทอเองกลับบ้าน'],
    },
    en: {
      title: 'Chunky wall hanging',
      description:
        'Mix thick and thin yarn, add tassels and knots, leave gaps where you like. There is no pattern to follow, only a teacher to help.',
      included: [
        'Weaving frame and many yarns',
        'A rod to hang it on',
        'The piece you weave, to take home',
      ],
    },
    priceBaht: 890,
    firstRound: { weekday: FRIDAY, hour: 13, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-lai-nam',
    slug: 'spin-cotton',
    picture: 3,
    th: {
      title: 'ปั่นฝ้ายเป็นเส้นด้าย',
      description: 'หีบฝ้าย ดีดให้ฟู แล้วปั่นเป็นเส้น เส้นแรกจะหนาบ้างบางบ้าง เก็บไว้ดูเล่นก็ดี',
      included: ['ฝ้ายและเครื่องปั่น', 'น้ำและของว่าง', 'ด้ายที่ปั่นเองกลับบ้าน'],
    },
    en: {
      title: 'Spin cotton into thread',
      description:
        'Clean the cotton, fluff it up and spin it. Your first thread will be thick here and thin there, and worth keeping.',
      included: [
        'Cotton and a spinning wheel',
        'Water and a snack',
        'The thread you spin, to take home',
      ],
    },
    priceBaht: 550,
    firstRound: { weekday: SATURDAY, hour: 13, weeksAhead: 1, durationHours: 2 },
  },
  {
    houseSlug: 'baan-lai-nam',
    slug: 'cotton-scarf',
    picture: 4,
    th: {
      title: 'ผ้าพันคอฝ้ายวันอาทิตย์',
      description: 'เลือกสีสองสี แล้วทอสลับเป็นลายทาง ครูอยู่ข้างกี่ตลอดวัน มีเวลาพักกินข้าวกลางวันกันก่อน',
      included: ['ด้ายฝ้ายและกี่ไม้', 'มื้อเที่ยง', 'ผ้าพันคอที่ทอเองกลับบ้าน'],
    },
    en: {
      title: 'A Sunday cotton scarf',
      description:
        'Choose two colors and weave them into stripes. Your teacher stays by the loom all day, with a break for lunch together.',
      included: ['Cotton thread and a wooden loom', 'Lunch', 'The scarf you weave, to take home'],
    },
    priceBaht: 1350,
    firstRound: { weekday: SUNDAY, hour: 9, weeksAhead: 1, durationHours: 6 },
  },
])
