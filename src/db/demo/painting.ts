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

export const PAINTING = buildSamples('painting', [
  {
    houseSlug: 'baan-phukan',
    slug: 'watercolor-canal',
    picture: 1,
    th: {
      title: 'สีน้ำริมคลอง',
      description: 'เดินไปเลือกมุมริมคลอง แล้วกลับมาวาดด้วยกัน สีจะไหลไปทางไหนก็ปล่อยมันบ้าง',
      included: ['สี พู่กัน และกระดาษ', 'เครื่องดื่มหนึ่งแก้ว', 'ภาพที่วาดเองกลับบ้าน'],
    },
    en: {
      title: 'Watercolors by the canal',
      description:
        'Walk out to choose a view, then come back and paint it together. Sometimes you just let the color run.',
      included: ['Paint, brushes and paper', 'One drink', 'Your painting, to take home'],
    },
    priceBaht: 690,
    firstRound: { weekday: TUESDAY, hour: 14, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-phukan',
    slug: 'paint-your-pet',
    picture: 2,
    th: {
      title: 'วาดรูปสัตว์เลี้ยงของคุณ',
      description: 'เอารูปน้องที่บ้านมาหนึ่งรูป ครูช่วยร่างโครงให้ แล้วคุณลงสีอะคริลิกเอง หูเบี้ยวก็ยังน่ารัก',
      included: ['ผ้าใบหนึ่งผืน', 'สีและพู่กัน', 'ผ้ากันเปื้อน'],
    },
    en: {
      title: 'Paint your pet',
      description:
        'Bring one photo of your pet. Your teacher helps with the outline, and you paint it in acrylics. Wonky ears are still cute.',
      included: ['One canvas', 'Paint and brushes', 'Apron'],
    },
    priceBaht: 850,
    firstRound: { weekday: WEDNESDAY, hour: 18, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-phukan',
    slug: 'thai-pattern-basics',
    picture: 3,
    th: {
      title: 'ลายไทยเส้นแรก',
      description: 'หัดคัดเส้นโค้งทีละเส้น จนต่อกันเป็นลายกนก มือสั่นได้ กระดาษมีให้ซ้อมเหลือเฟือ',
      included: ['พู่กันและหมึก', 'กระดาษซ้อมและแบบลาย'],
    },
    en: {
      title: 'Your first Thai pattern',
      description:
        'Practise one curve at a time until they join into a kanok pattern. Shaky hands are fine, there is plenty of paper.',
      included: ['Brush and ink', 'Practice paper and patterns'],
    },
    priceBaht: 500,
    firstRound: { weekday: THURSDAY, hour: 18, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-phukan',
    slug: 'paint-a-tote',
    picture: 4,
    th: {
      title: 'เพนต์ถุงผ้ากับเพื่อน',
      description: 'ชวนเพื่อนมาเพนต์ถุงผ้าคนละใบ มีลายง่าย ๆ ให้ลอก หรือจะวาดหน้ากันเองก็สนุกดี',
      included: ['ถุงผ้าคนละหนึ่งใบ', 'สีเพนต์ผ้าและพู่กัน', 'ผ้ากันเปื้อน'],
    },
    en: {
      title: 'Paint totes with a friend',
      description:
        'Bring a friend and paint a cotton bag each. Copy an easy pattern, or paint each other’s portraits.',
      included: ['One tote each', 'Fabric paint and brushes', 'Apron'],
    },
    priceBaht: 490,
    isSoloFriendly: false,
    firstRound: { weekday: SATURDAY, hour: 14, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-phukan',
    slug: 'botanical-drawing',
    picture: 5,
    th: {
      title: 'วาดดอกไม้จากของจริง',
      description: 'เลือกดอกไม้หนึ่งดอก มองนาน ๆ แล้ววาดเท่าที่เห็น เริ่มจากดินสอก่อนค่อยลงสีน้ำ',
      included: ['ดอกไม้สด', 'ดินสอ สีน้ำ และกระดาษ', 'ภาพที่วาดเองกลับบ้าน'],
    },
    en: {
      title: 'Draw a real flower',
      description:
        'Choose one flower, look at it for a long while, and draw what you see. Pencil first, then watercolor.',
      included: ['Fresh flowers', 'Pencils, watercolors and paper', 'Your drawing, to take home'],
    },
    priceBaht: 650,
    firstRound: { weekday: SUNDAY, hour: 10, weeksAhead: 1, durationHours: 3 },
  },
  {
    houseSlug: 'baan-benjarong',
    slug: 'benjarong-cup',
    picture: 1,
    th: {
      title: 'ลงสีถ้วยเบญจรงค์',
      description: 'ลายเส้นมีให้แล้ว คุณเลือกสีและแต้มทีละช่อง ครูเผาให้แล้วส่งถึงบ้าน',
      included: ['ถ้วยเบญจรงค์หนึ่งใบ', 'สีและพู่กัน', 'ค่าเผาและค่าส่ง'],
    },
    en: {
      title: 'Color a benjarong cup',
      description:
        'The outline is already there. You choose the colors and fill it in one patch at a time. We fire it and send it to you.',
      included: ['One benjarong cup', 'Paint and brushes', 'Firing and delivery'],
    },
    priceBaht: 950,
    firstRound: { weekday: MONDAY, hour: 13, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-benjarong',
    slug: 'gold-lines',
    picture: 2,
    th: {
      title: 'ตัดเส้นทองบนกระเบื้อง',
      description: 'ลากเส้นน้ำทองเส้นเล็กบนลายที่ซ้อมมาแล้ว ต้องใช้สมาธิ เหมาะกับคนที่เคยลงสีมาก่อน',
      included: ['จานรองหนึ่งใบ', 'น้ำทองและพู่กันเส้นเล็ก', 'ค่าเผาและค่าส่ง'],
    },
    en: {
      title: 'Gold lines on porcelain',
      description:
        'Draw fine gold lines over a pattern you have practised. It asks for focus, so it suits people who have painted before.',
      included: ['One saucer', 'Gold paint and a fine brush', 'Firing and delivery'],
    },
    priceBaht: 1500,
    isBeginnerFriendly: false,
    firstRound: { weekday: THURSDAY, hour: 9, weeksAhead: 1, durationHours: 4 },
  },
  {
    houseSlug: 'baan-benjarong',
    slug: 'fabric-fan',
    picture: 3,
    th: {
      title: 'วาดพัดผ้าลายดอกไม้',
      description: 'ลงสีดอกไม้บนพัดผ้า กลีบใหญ่กลีบเล็กตามใจ แห้งแล้วพัดได้เลยตอนเดินกลับ',
      included: ['พัดผ้าหนึ่งเล่ม', 'สีและพู่กัน'],
    },
    en: {
      title: 'Paint a flower fan',
      description:
        'Paint flowers on a cloth fan, with petals as big or small as you like. Once dry, it keeps you cool on the way home.',
      included: ['One cloth fan', 'Paint and brushes'],
    },
    priceBaht: 450,
    firstRound: { weekday: FRIDAY, hour: 14, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-benjarong',
    slug: 'mini-mural',
    picture: 4,
    th: {
      title: 'จิตรกรรมฝาผนังแผ่นเล็ก',
      description: 'รองพื้น ร่างภาพ แล้วลงสีฝุ่นแบบงานวัด ย่อมาไว้บนแผ่นไม้ที่ถือกลับบ้านได้',
      included: ['แผ่นไม้รองพื้นแล้ว', 'สีฝุ่นและพู่กัน', 'มื้อเที่ยง'],
    },
    en: {
      title: 'A temple mural in miniature',
      description:
        'Prepare the ground, sketch, then paint with powder colors as in a temple mural, on a panel small enough to carry home.',
      included: ['One prepared wooden panel', 'Powder paint and brushes', 'Lunch'],
    },
    priceBaht: 1300,
    firstRound: { weekday: SATURDAY, hour: 9, weeksAhead: 1, durationHours: 5 },
  },
])
