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

export const POTTERY = buildSamples('pottery', [
  {
    houseSlug: 'baan-dan-kwian',
    slug: 'pinch-cup',
    picture: 1,
    th: {
      title: 'แก้วบีบมือใบเล็ก',
      description: 'ไม่ใช้แป้นหมุน มีแค่ดินหนึ่งก้อนกับนิ้วโป้ง ค่อย ๆ บีบจนเป็นแก้ว รอยนิ้วคือลายของคุณ',
      included: ['ดินและเครื่องมือ', 'ค่าเผาแก้วหนึ่งใบ', 'ค่าส่งถึงบ้าน'],
    },
    en: {
      title: 'A small pinch cup',
      description:
        'No wheel, just a ball of clay and your thumbs. Pinch it slowly into a cup, and let your fingerprints be the pattern.',
      included: ['Clay and tools', 'Firing of one cup', 'Delivery to your home'],
    },
    priceBaht: 590,
    firstRound: { weekday: MONDAY, hour: 13, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-dan-kwian',
    slug: 'clay-wind-chime',
    picture: 2,
    th: {
      title: 'โมบายดินเผา',
      description: 'รีดดิน ตัดเป็นรูปที่ชอบ เจาะรู แล้วร้อยเป็นพวง ครูเผาให้ก่อนส่ง แขวนแล้วมีเสียงกรุ๊งกริ๊ง',
      included: ['ดินและพิมพ์ตัด', 'ค่าเผาและค่าส่ง', 'เชือกและห่วงแขวน'],
    },
    en: {
      title: 'Clay wind chime',
      description:
        'Roll the clay, cut the shapes you like, make the holes and string them together. We fire the pieces before sending them, ready to ring.',
      included: ['Clay and cutters', 'Firing and delivery', 'String and a hanging ring'],
    },
    priceBaht: 650,
    firstRound: { weekday: TUESDAY, hour: 10, weeksAhead: 1, durationHours: 3 },
  },
  {
    houseSlug: 'baan-dan-kwian',
    slug: 'plant-pot',
    picture: 3,
    th: {
      title: 'กระถางต้นไม้ขดดิน',
      description: 'คลึงดินเป็นเส้นแล้วขดขึ้นทีละชั้น จะเกลี่ยให้เรียบหรือโชว์รอยขดก็ได้ ต้นไม้ไม่ถือ',
      included: ['ดินและเครื่องมือ', 'ค่าเผากระถางหนึ่งใบ', 'ค่าส่งถึงบ้าน'],
    },
    en: {
      title: 'Coiled plant pot',
      description:
        'Roll the clay into ropes and coil them up layer by layer. Smooth them or let them show. Your plant won’t mind.',
      included: ['Clay and tools', 'Firing of one pot', 'Delivery to your home'],
    },
    priceBaht: 790,
    firstRound: { weekday: THURSDAY, hour: 13, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-dan-kwian',
    slug: 'noodle-bowls',
    picture: 4,
    th: {
      title: 'ชามก๋วยเตี๋ยวคู่',
      description: 'ขึ้นรูปสองใบบนแป้นหมุน ให้ขนาดใกล้กันที่สุดเท่าที่ทำได้ เหมาะกับคนที่เคยลองแป้นหมุนมาแล้ว',
      included: ['ดินและแป้นหมุน', 'ค่าเคลือบและค่าเผาสองใบ', 'ค่าส่งถึงบ้าน'],
    },
    en: {
      title: 'A pair of noodle bowls',
      description:
        'Throw two bowls on the wheel and get them as close in size as you can. Best if you have tried the wheel before.',
      included: ['Clay and wheel', 'Glazing and firing of two bowls', 'Delivery to your home'],
    },
    priceBaht: 1400,
    isBeginnerFriendly: false,
    firstRound: { weekday: SATURDAY, hour: 9, weeksAhead: 1, durationHours: 4 },
  },
  {
    houseSlug: 'baan-dan-kwian',
    slug: 'family-clay-day',
    picture: 5,
    th: {
      title: 'ปั้นสัตว์ดินทั้งบ้าน',
      description: 'ช้าง ไก่ หรือแมวที่บ้าน ปั้นตัวไหนก็ได้ โต๊ะเดียวกันทั้งครอบครัว เด็กมากับผู้ใหญ่ได้',
      included: ['ดินและเครื่องมือ', 'ค่าเผาคนละหนึ่งตัว', 'น้ำและของว่าง'],
    },
    en: {
      title: 'Clay animals for the family',
      description:
        'An elephant, a hen or your own cat: make any animal, all at one table. Children are welcome with an adult.',
      included: ['Clay and tools', 'Firing of one animal each', 'Water and a snack'],
    },
    priceBaht: 490,
    isSoloFriendly: false,
    firstRound: { weekday: SUNDAY, hour: 10, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-sangkhalok',
    slug: 'fish-plate',
    picture: 1,
    th: {
      title: 'เขียนลายปลาบนจาน',
      description: 'ซ้อมบนจานแตกก่อน แล้วค่อยเขียนปลาของตัวเองลงจานจริง ครูเคลือบและเผาให้',
      included: ['จานหนึ่งใบ', 'สีและพู่กัน', 'ค่าเคลือบ ค่าเผา และค่าส่ง'],
    },
    en: {
      title: 'Paint a fish on a plate',
      description:
        'Practise on a broken plate first, then paint your own fish on the real one. We glaze and fire it for you.',
      included: ['One plate', 'Paint and brushes', 'Glazing, firing and delivery'],
    },
    priceBaht: 750,
    firstRound: { weekday: WEDNESDAY, hour: 13, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-sangkhalok',
    slug: 'celadon-glaze',
    picture: 2,
    th: {
      title: 'เคลือบถ้วยสีเขียวไข่กา',
      description: 'ผสมน้ำเคลือบ จุ่มถ้วย แล้วดูตัวอย่างว่าสีเปลี่ยนไปแค่ไหนหลังเผา ถ้วยของคุณส่งตามไปทีหลัง',
      included: ['ถ้วยดินเผาสองใบ', 'น้ำเคลือบ', 'ค่าเผาและค่าส่ง'],
    },
    en: {
      title: 'Glaze cups in celadon green',
      description:
        'Mix the glaze, dip your cups, and see from samples how much the fire changes the color. Yours follow by post.',
      included: ['Two clay cups', 'Glaze', 'Firing and delivery'],
    },
    priceBaht: 890,
    firstRound: { weekday: FRIDAY, hour: 10, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-sangkhalok',
    slug: 'teapot-weekend',
    picture: 3,
    th: {
      title: 'กาน้ำชาใบแรก',
      description: 'ปั้นตัวกา พวย ฝา และหู แล้วประกอบให้เข้ากัน งานละเอียดหน่อย ควรเคยปั้นมาก่อนสักครั้ง',
      included: ['ดินและแป้นหมุน', 'มื้อเที่ยงที่บ้านครู', 'ค่าเคลือบ ค่าเผา และค่าส่ง'],
    },
    en: {
      title: 'Your first teapot',
      description:
        'Make the body, spout, lid and handle, then fit them together. It is careful work, so try a pottery class once before.',
      included: ['Clay and wheel', 'Lunch at your teacher’s house', 'Glazing, firing and delivery'],
    },
    priceBaht: 1900,
    isBeginnerFriendly: false,
    firstRound: { weekday: SATURDAY, hour: 9, weeksAhead: 0, durationHours: 6 },
  },
  {
    houseSlug: 'baan-sangkhalok',
    slug: 'clay-tiles',
    picture: 4,
    th: {
      title: 'กระเบื้องดินพิมพ์ลายใบไม้',
      description: 'เก็บใบไม้รอบบ้าน กดลงบนแผ่นดิน แล้วเลือกสีเคลือบ เอาไปรองแก้วหรือแขวนผนังก็ได้',
      included: ['ดินสำหรับกระเบื้องสี่แผ่น', 'น้ำเคลือบ', 'ค่าเผาและค่าส่ง'],
    },
    en: {
      title: 'Leaf-print clay tiles',
      description:
        'Pick leaves around the house, press them into the clay and choose a glaze. Use the tiles as coasters or hang them up.',
      included: ['Clay for four tiles', 'Glaze', 'Firing and delivery'],
    },
    priceBaht: 690,
    firstRound: { weekday: SUNDAY, hour: 13, weeksAhead: 1, durationHours: 2 },
  },
])
