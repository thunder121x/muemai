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

export const COOKING = buildSamples('cooking', [
  {
    houseSlug: 'baan-tao',
    slug: 'pad-thai',
    picture: 1,
    th: {
      title: 'ผัดไทยกระทะแรก',
      description: 'ทำซอสมะขามเอง แล้วผัดเส้นทีละกระทะ ครูยืนข้าง ๆ คอยบอกว่าตอนไหนต้องรีบ ตอนไหนรอได้',
      included: ['วัตถุดิบและเตา', 'ผ้ากันเปื้อน', 'ผัดไทยจานที่ผัดเอง'],
    },
    en: {
      title: 'Your first pan of pad thai',
      description:
        'Make the tamarind sauce, then fry the noodles one pan at a time. Your teacher stands beside you and says when to hurry and when to wait.',
      included: ['Ingredients and stove', 'Apron', 'The plate of pad thai you cook'],
    },
    priceBaht: 650,
    firstRound: { weekday: MONDAY, hour: 10, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-tao',
    slug: 'boat-noodles',
    picture: 2,
    th: {
      title: 'ก๋วยเตี๋ยวเรือหม้อเล็ก',
      description: 'คั่วเครื่องเทศ เคี่ยวน้ำซุป แล้วลวกเส้นชามของตัวเอง ระหว่างรอซุปได้ที่ มีเวลานั่งคุยริมน้ำ',
      included: ['วัตถุดิบและเครื่องเทศ', 'ก๋วยเตี๋ยวเรือสองชาม', 'สูตรน้ำซุปกลับบ้าน'],
    },
    en: {
      title: 'A small pot of boat noodles',
      description:
        'Toast the spices, simmer the broth, then blanch your own noodles. While the pot takes its time, there is time to talk by the river.',
      included: [
        'Ingredients and spices',
        'Two bowls of boat noodles',
        'The broth recipe, to take home',
      ],
    },
    priceBaht: 1100,
    firstRound: { weekday: WEDNESDAY, hour: 10, weeksAhead: 0, durationHours: 4 },
  },
  {
    houseSlug: 'baan-tao',
    slug: 'roti-sai-mai',
    picture: 3,
    th: {
      title: 'โรตีสายไหม',
      description: 'ละเลงแป้งเป็นแผ่นบาง แล้วลองดึงน้ำตาลให้เป็นเส้น ขาดบ้างพันกันบ้างก็ยังอร่อย',
      included: ['แป้ง น้ำตาล และอุปกรณ์', 'ผ้ากันเปื้อน', 'โรตีสายไหมที่ทำเองหนึ่งชุด'],
    },
    en: {
      title: 'Roti with spun sugar',
      description:
        'Smear the dough into thin sheets, then try pulling sugar into threads. They snap and tangle, and they still taste good.',
      included: ['Dough, sugar and tools', 'Apron', 'A set of roti you make'],
    },
    priceBaht: 550,
    firstRound: { weekday: FRIDAY, hour: 13, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-tao',
    slug: 'look-choup',
    picture: 4,
    th: {
      title: 'ปั้นลูกชุบเป็นผลไม้จิ๋ว',
      description: 'กวนถั่ว ปั้นเป็นผลไม้ ระบายสี แล้วชุบวุ้นให้เงา มะม่วงจะหน้าตาเหมือนมะเขือเทศก็ไม่มีใครว่า',
      included: ['ถั่วกวน วุ้น และสีผสมอาหาร', 'ไม้จิ้มและพู่กัน', 'ลูกชุบหนึ่งกล่องกลับบ้าน'],
    },
    en: {
      title: 'Tiny mung bean fruit, look choup',
      description:
        'Stir the mung bean paste, shape it into fruit, paint it, then dip it in jelly to shine. Nobody minds if your mango looks like a tomato.',
      included: [
        'Bean paste, jelly and food colors',
        'Sticks and brushes',
        'A box of look choup, to take home',
      ],
    },
    priceBaht: 600,
    firstRound: { weekday: SUNDAY, hour: 10, weeksAhead: 1, durationHours: 3 },
  },
  {
    houseSlug: 'baan-khao-hom',
    slug: 'som-tam',
    picture: 5,
    th: {
      title: 'ส้มตำครกของคุณเอง',
      description: 'สับมะละกอ ตำ ชิม แล้วปรุงจนถูกปาก เผ็ดน้อยเผ็ดมากเลือกเอง กินกับข้าวเหนียวร้อน ๆ',
      included: ['ครกและวัตถุดิบ', 'ข้าวเหนียวและผักสด'],
    },
    en: {
      title: 'Som tam from your own mortar',
      description:
        'Shred the papaya, pound, taste and season until it is right for you. Mild or fiery is up to you, with hot sticky rice on the side.',
      included: ['Mortar and ingredients', 'Sticky rice and fresh vegetables'],
    },
    priceBaht: 450,
    firstRound: { weekday: TUESDAY, hour: 11, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-khao-hom',
    slug: 'mango-sticky-rice',
    picture: 3,
    th: {
      title: 'ข้าวเหนียวมูนกับมะม่วง',
      description: 'นึ่งข้าวเหนียวด้วยหวด มูนกับกะทิ แล้วพักให้ได้ที่ ระหว่างรอ ครูสอนปอกมะม่วงให้ชิ้นสวย',
      included: ['ข้าวเหนียว กะทิ และมะม่วง', 'หวดนึ่งข้าวให้ยืม', 'ข้าวเหนียวมะม่วงหนึ่งกล่องกลับบ้าน'],
    },
    en: {
      title: 'Mango with sticky rice',
      description:
        'Steam the rice in a bamboo basket, fold in coconut cream and let it rest. While you wait, learn to slice a mango neatly.',
      included: [
        'Sticky rice, coconut cream and mango',
        'A steaming basket to use',
        'One box to take home',
      ],
    },
    priceBaht: 600,
    firstRound: { weekday: THURSDAY, hour: 13, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-khao-hom',
    slug: 'isan-family-lunch',
    picture: 1,
    th: {
      title: 'กับข้าวอีสานล้อมวง',
      description: 'ย่างไก่ ทำลาบ ตำแจ่ว แล้วปูเสื่อกินด้วยกัน งานเยอะเลยแบ่งกันทำ เหมาะกับคนที่เคยเข้าครัวมาบ้าง',
      included: ['วัตถุดิบทั้งหมด', 'เตาถ่านและอุปกรณ์', 'มื้อเที่ยงแบบล้อมวง'],
    },
    en: {
      title: 'An Isan lunch to share',
      description:
        'Grill the chicken, make laab, pound the dip, then eat together on the mat. There is a lot to share out, so it suits people who cook a little.',
      included: ['All ingredients', 'Charcoal grill and tools', 'Lunch together'],
    },
    priceBaht: 1200,
    isBeginnerFriendly: false,
    firstRound: { weekday: SATURDAY, hour: 9, weeksAhead: 1, durationHours: 5 },
  },
])
