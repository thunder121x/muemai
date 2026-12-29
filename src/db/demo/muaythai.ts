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

export const MUAYTHAI = buildSamples('muaythai', [
  {
    houseSlug: 'baan-nuam',
    slug: 'after-work-pads',
    picture: 1,
    th: {
      title: 'เตะเป้าหลังเลิกงาน',
      description: 'วอร์มเบา ๆ แล้วเตะเป้าเป็นยก สั้น ๆ พักบ่อย เอาเรื่องที่ทำงานมาทิ้งไว้ที่กระสอบได้เลย',
      included: ['นวมและผ้าพันมือ', 'น้ำดื่มและผ้าเย็น'],
    },
    en: {
      title: 'Kick pads after work',
      description:
        'A light warm-up, then short rounds on the pads with plenty of breaks. Leave your day at the punching bag.',
      included: ['Gloves and hand wraps', 'Water and a cold towel'],
    },
    priceBaht: 450,
    firstRound: { weekday: MONDAY, hour: 18, weeksAhead: 0, durationHours: 1 },
  },
  {
    houseSlug: 'baan-nuam',
    slug: 'morning-muay',
    picture: 2,
    th: {
      title: 'มวยเช้าก่อนไปทำงาน',
      description: 'ยืดเส้น กระโดดเชือก แล้วต่อยลม ตื่นเต็มตาก่อนแปดโมง มีห้องอาบน้ำให้ก่อนออกไปต่อ',
      included: ['นวมและผ้าพันมือ', 'น้ำดื่มและกล้วยหนึ่งลูก'],
    },
    en: {
      title: 'Muay Thai before work',
      description:
        'Stretch, skip rope and shadow-box. You are wide awake before eight, with a shower ready before you head off.',
      included: ['Gloves and hand wraps', 'Water and a banana'],
    },
    priceBaht: 400,
    firstRound: { weekday: WEDNESDAY, hour: 6, weeksAhead: 0, durationHours: 1 },
  },
  {
    houseSlug: 'baan-nuam',
    slug: 'women-first-class',
    picture: 3,
    th: {
      title: 'มวยไทยสำหรับผู้หญิงมือใหม่',
      description: 'คลาสเล็ก ครูผู้หญิงสอน เริ่มจากท่ายืนและการออกหมัด ถามได้ทุกเรื่อง ไม่มีใครมองว่าทำผิด',
      included: ['นวมและผ้าพันมือ', 'น้ำดื่มและผ้าเย็น'],
    },
    en: {
      title: 'Muay Thai for women, first class',
      description:
        'A small class with a woman teaching. Start with your stance and first punches, and ask anything. Nobody minds mistakes.',
      included: ['Gloves and hand wraps', 'Water and a cold towel'],
    },
    priceBaht: 500,
    firstRound: { weekday: THURSDAY, hour: 18, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-nuam',
    slug: 'parent-and-child',
    picture: 4,
    th: {
      title: 'มวยไทยพ่อแม่ลูก',
      description: 'ผลัดกันถือเป้า ผลัดกันเตะ มีเกมให้เล่นระหว่างพัก เด็กมากับผู้ใหญ่ได้ ไม่มีการชกกันจริง',
      included: ['นวมขนาดเด็กและผู้ใหญ่', 'น้ำดื่มและของว่าง'],
    },
    en: {
      title: 'Muay Thai for parent and child',
      description:
        'Take turns holding the pads and kicking them, with games in between. Children come with an adult, and nobody spars.',
      included: ['Gloves for children and adults', 'Water and a snack'],
    },
    priceBaht: 380,
    isSoloFriendly: false,
    firstRound: { weekday: SATURDAY, hour: 9, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-nuam',
    slug: 'combination-drills',
    picture: 5,
    th: {
      title: 'ต่อชุดหมัด เท้า เข่า ศอก',
      description: 'เอาท่าที่รู้แล้วมาต่อเป็นชุด ฝึกจังหวะเข้าออกกับเป้า เหมาะกับคนที่เรียนพื้นฐานมาแล้ว',
      included: ['นวมและสนับแข้ง', 'น้ำดื่มและผ้าเย็น'],
    },
    en: {
      title: 'Punch, kick, knee, elbow',
      description:
        'Link the moves you know into combinations and work on stepping in and out with the pads. For people who know the basics.',
      included: ['Gloves and shin guards', 'Water and a cold towel'],
    },
    priceBaht: 650,
    isBeginnerFriendly: false,
    firstRound: { weekday: SUNDAY, hour: 16, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-chaiya',
    slug: 'chaiya-guard',
    picture: 1,
    th: {
      title: 'ท่าตั้งรับแบบมวยไชยา',
      description: 'เรียนการป้องปัดและการวางเท้าแบบช้า ๆ ใช้แรงน้อย ใช้การสังเกตมาก',
      included: ['ผ้าพันมือ', 'น้ำดื่มและผลไม้'],
    },
    en: {
      title: 'The Chaiya guard',
      description:
        'Learn to block and place your feet, slowly. It takes little strength and a lot of watching.',
      included: ['Hand wraps', 'Water and fruit'],
    },
    priceBaht: 600,
    firstRound: { weekday: TUESDAY, hour: 16, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-chaiya',
    slug: 'wai-kru',
    picture: 2,
    th: {
      title: 'ไหว้ครูรำมวย',
      description: 'เรียนท่ารำก่อนขึ้นชกทีละท่า พร้อมความหมาย ได้เหยียดตัวและหายใจช้า ๆ ไปในตัว',
      included: ['มงคลและประเจียดให้ยืม', 'น้ำดื่ม'],
    },
    en: {
      title: 'Wai kru, the dance before the fight',
      description:
        'Learn the movements made before a match one by one, and what they mean. A good stretch and slow breathing come with it.',
      included: ['Headband and armbands to borrow', 'Water'],
    },
    priceBaht: 500,
    firstRound: { weekday: THURSDAY, hour: 16, weeksAhead: 1, durationHours: 2 },
  },
  {
    houseSlug: 'baan-chaiya',
    slug: 'rope-wrap',
    picture: 3,
    th: {
      title: 'คาดเชือกแบบโบราณ',
      description: 'ฝึกพันเชือกรอบมือทีละชั้น แล้วลองออกท่าช้า ๆ กับลม ไม่มีการชกกันจริง',
      included: ['เชือกฝ้ายหนึ่งคู่กลับบ้าน', 'น้ำดื่มและผลไม้'],
    },
    en: {
      title: 'Wrap your hands with rope',
      description:
        'Practise winding cotton rope around your hands the old way, then try slow moves in the air. No sparring.',
      included: ['A pair of cotton ropes, to take home', 'Water and fruit'],
    },
    priceBaht: 700,
    firstRound: { weekday: FRIDAY, hour: 16, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-chaiya',
    slug: 'muay-day-camp',
    picture: 4,
    th: {
      title: 'ค่ายมวยหนึ่งวัน',
      description: 'ซ้อมเช้า พักกินข้าวและนอนกลางวัน แล้วซ้อมเย็นอีกรอบ เหนื่อยจริง ควรเคยซ้อมมาบ้าง',
      included: ['อุปกรณ์ทั้งหมด', 'มื้อเช้าและมื้อเที่ยง', 'ที่นอนพักกลางวัน'],
    },
    en: {
      title: 'One day at a Muay Thai camp',
      description:
        'Train in the morning, eat and nap at noon, then train again. It is truly tiring, so have a few classes behind you.',
      included: ['All equipment', 'Breakfast and lunch', 'A place to nap'],
    },
    priceBaht: 1500,
    isBeginnerFriendly: false,
    firstRound: { weekday: SUNDAY, hour: 7, weeksAhead: 1, durationHours: 9 },
  },
])
