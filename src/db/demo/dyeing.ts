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

export const DYEING = buildSamples('dyeing', [
  {
    houseSlug: 'baan-mo-hom',
    slug: 'mo-hom-shirt',
    picture: 1,
    th: {
      title: 'ย้อมเสื้อหม้อห้อม',
      description: 'จุ่มเสื้อฝ้ายลงหม้อย้อมทีละรอบ ยิ่งหลายรอบสียิ่งเข้ม หยุดตอนที่ได้สีของคุณ',
      included: ['เสื้อฝ้ายหนึ่งตัว', 'น้ำย้อมและอุปกรณ์', 'ถุงมือและผ้ากันเปื้อน'],
    },
    en: {
      title: 'Dye a mo hom shirt',
      description:
        'Dip a cotton shirt in the pot again and again. Each dip makes it darker, and you stop when it is your blue.',
      included: ['One cotton shirt', 'Dye and tools', 'Gloves and apron'],
    },
    priceBaht: 890,
    firstRound: { weekday: TUESDAY, hour: 9, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-mo-hom',
    slug: 'tie-dye-tote',
    picture: 2,
    th: {
      title: 'ถุงผ้ามัดย้อม',
      description: 'มัดหนังยาง พับ บิด แล้วย้อม แกะออกมาแล้วลุ้นว่าได้ลายอะไร ไม่มีใบไหนเหมือนกัน',
      included: ['ถุงผ้าหนึ่งใบ', 'สีย้อมและหนังยาง', 'ถุงมือและผ้ากันเปื้อน'],
    },
    en: {
      title: 'Tie-dye tote bag',
      description:
        'Band it, fold it, twist it and dye it. Then untie it and see what you got. No two bags match.',
      included: ['One cotton tote', 'Dye and rubber bands', 'Gloves and apron'],
    },
    priceBaht: 450,
    firstRound: { weekday: WEDNESDAY, hour: 14, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-mo-hom',
    slug: 'plant-colors',
    picture: 3,
    th: {
      title: 'ย้อมสีจากต้นไม้รอบบ้าน',
      description: 'ต้มเปลือกไม้ ใบไม้ และขมิ้น แล้วจุ่มผ้าดูว่าแต่ละอย่างให้สีอะไร บางสีเดาไม่ถูกเลย',
      included: ['ผ้าฝ้ายผืนเล็กสามผืน', 'วัตถุดิบให้สี', 'สมุดจดสีกลับบ้าน'],
    },
    en: {
      title: 'Colors from the garden',
      description:
        'Boil bark, leaves and turmeric, then dip cloth to see what each one gives. Some colors are impossible to guess.',
      included: [
        'Three small cotton cloths',
        'Plants for dyeing',
        'A color notebook, to take home',
      ],
    },
    priceBaht: 780,
    firstRound: { weekday: THURSDAY, hour: 9, weeksAhead: 1, durationHours: 4 },
  },
  {
    houseSlug: 'baan-mo-hom',
    slug: 'clamp-dye-napkins',
    picture: 4,
    th: {
      title: 'ผ้าเช็ดปากลายหนีบไม้',
      description: 'พับผ้าเป็นรูปสามเหลี่ยม หนีบด้วยไม้ แล้วย้อม คลี่ออกมาเป็นลายซ้ำทั้งผืน',
      included: ['ผ้าเช็ดปากสี่ผืน', 'ไม้หนีบและน้ำย้อม', 'ถุงมือและผ้ากันเปื้อน'],
    },
    en: {
      title: 'Clamp-dyed napkins',
      description:
        'Fold the cloth into triangles, clamp it between wood and dye it. It opens into a pattern that repeats all over.',
      included: ['Four napkins', 'Clamps and dye', 'Gloves and apron'],
    },
    priceBaht: 650,
    firstRound: { weekday: FRIDAY, hour: 13, weeksAhead: 1, durationHours: 3 },
  },
  {
    houseSlug: 'baan-mo-hom',
    slug: 'indigo-vat',
    picture: 5,
    th: {
      title: 'ก่อหม้อครามของตัวเอง',
      description: 'เรียนวิธีผสม เลี้ยง และดูแลหม้อครามให้พร้อมย้อม เหมาะกับคนที่เคยย้อมแล้วอยากทำต่อที่บ้าน',
      included: ['เนื้อครามและวัตถุดิบ', 'หม้อครามขนาดเล็กกลับบ้าน', 'มื้อเที่ยงที่บ้านครู'],
    },
    en: {
      title: 'Start your own indigo pot',
      description:
        'Learn to mix, feed and care for an indigo pot. For people who have dyed before and want to keep going at home.',
      included: [
        'Indigo paste and ingredients',
        'A small indigo pot, to take home',
        'Lunch at your teacher’s house',
      ],
    },
    priceBaht: 1800,
    isBeginnerFriendly: false,
    firstRound: { weekday: SUNDAY, hour: 9, weeksAhead: 1, durationHours: 6 },
  },
  {
    houseSlug: 'baan-batik',
    slug: 'batik-handkerchief',
    picture: 1,
    th: {
      title: 'ผ้าเช็ดหน้าบาติกผืนแรก',
      description: 'เขียนเทียนกั้นสี แล้วแต้มสีให้ไหลชนกัน เส้นขาดตรงไหน สีจะซึมออกไปเอง สวยไปอีกแบบ',
      included: ['ผ้าขึงกรอบหนึ่งผืน', 'เทียน จันติ้ง และสี', 'ผ้ากันเปื้อน'],
    },
    en: {
      title: 'Your first batik handkerchief',
      description:
        'Draw lines in wax, then let the colors run up to them. Where a line breaks, the color slips through, and that is lovely too.',
      included: ['One stretched cloth', 'Wax, wax pen and colors', 'Apron'],
    },
    priceBaht: 550,
    firstRound: { weekday: MONDAY, hour: 10, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-batik',
    slug: 'batik-sarong',
    picture: 2,
    th: {
      title: 'ผ้าปาเต๊ะลายทะเล',
      description: 'วางลายคลื่น ปลา หรือดอกไม้บนผ้าผืนใหญ่ เขียนเทียน ลงสี แล้วต้มเอาเทียนออก ใช้เวลาทั้งวัน',
      included: ['ผ้าผืนใหญ่หนึ่งผืน', 'เทียนและสี', 'มื้อเที่ยง'],
    },
    en: {
      title: 'A batik sarong of the sea',
      description:
        'Plan waves, fish or flowers on a large cloth, draw in wax, paint, then boil the wax away. It takes the whole day.',
      included: ['One large cloth', 'Wax and colors', 'Lunch'],
    },
    priceBaht: 1600,
    isBeginnerFriendly: false,
    firstRound: { weekday: WEDNESDAY, hour: 9, weeksAhead: 1, durationHours: 6 },
  },
  {
    houseSlug: 'baan-batik',
    slug: 'block-print-scarf',
    picture: 3,
    th: {
      title: 'ผ้าพันคอพิมพ์ลายบล็อกไม้',
      description: 'เลือกบล็อกไม้ จุ่มสี แล้วกดลงผ้าเป็นจังหวะ เบี้ยวนิดหน่อยจะดูออกว่าทำมือ',
      included: ['ผ้าพันคอหนึ่งผืน', 'บล็อกไม้และสี', 'ผ้ากันเปื้อน'],
    },
    en: {
      title: 'Block-printed scarf',
      description:
        'Choose the wooden blocks, dip them in color and press them down in rhythm. A little crooked shows it was made by hand.',
      included: ['One scarf', 'Wooden blocks and dye', 'Apron'],
    },
    priceBaht: 720,
    firstRound: { weekday: FRIDAY, hour: 10, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-batik',
    slug: 'sunset-ombre',
    picture: 4,
    th: {
      title: 'ย้อมไล่สีพระอาทิตย์ตก',
      description: 'ค่อย ๆ จุ่มผ้าจากเหลืองไปส้มไปชมพู แล้วเอาไปตากหน้าบ้าน รอดูสีจริงตอนผ้าแห้ง',
      included: ['ผ้าคลุมไหล่หนึ่งผืน', 'สีย้อมสามสี', 'ถุงมือและผ้ากันเปื้อน'],
    },
    en: {
      title: 'Sunset ombre shawl',
      description:
        'Lower the cloth slowly from yellow to orange to pink, then hang it outside and wait for the real colors as it dries.',
      included: ['One shawl', 'Three dye colors', 'Gloves and apron'],
    },
    priceBaht: 850,
    firstRound: { weekday: SATURDAY, hour: 15, weeksAhead: 0, durationHours: 3 },
  },
])
