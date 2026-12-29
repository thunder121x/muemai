import { buildSamples, FRIDAY, MONDAY, SATURDAY, SUNDAY, TUESDAY, WEDNESDAY } from './build'

/** Things to make or learn that belong to none of the other crafts. */
export const OTHER = buildSamples('other', [
  {
    houseSlug: 'baan-dok-mai',
    slug: 'flower-garland',
    picture: 1,
    th: {
      title: 'ร้อยมาลัยพวงแรก',
      description: 'ร้อยมะลิกับกุหลาบทีละดอก เข็มยาวหน่อยแต่ไม่ยาก กลิ่นหอมติดมือไปทั้งวัน',
      included: ['ดอกไม้สดและเข็มร้อย', 'มาลัยหนึ่งพวงกลับบ้าน'],
    },
    en: {
      title: 'Your first flower garland',
      description:
        'Thread jasmine and roses one by one. The needle is long but not hard to use, and the scent stays on your hands all day.',
      included: ['Fresh flowers and a garland needle', 'One garland, to take home'],
    },
    priceBaht: 450,
    firstRound: { weekday: MONDAY, hour: 9, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-dok-mai',
    slug: 'banana-leaf-folding',
    picture: 2,
    th: {
      title: 'พับใบตองเป็นกระทง',
      description: 'ฉีก พับ เย็บ แล้วจัดดอกไม้ใส่ ใบตองขาดก็หยิบใบใหม่ มีทั้งต้นอยู่หลังบ้าน',
      included: ['ใบตองและดอกไม้', 'เข็มและไม้กลัด', 'กระทงหนึ่งใบกลับบ้าน'],
    },
    en: {
      title: 'Fold a banana leaf krathong',
      description:
        'Tear, fold and pin the leaves, then add flowers. If one splits, take another. There is a whole tree behind the house.',
      included: ['Banana leaves and flowers', 'Needles and pins', 'One krathong, to take home'],
    },
    priceBaht: 420,
    firstRound: { weekday: WEDNESDAY, hour: 13, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-dok-mai',
    slug: 'fruit-carving',
    picture: 3,
    th: {
      title: 'แกะสลักผลไม้',
      description: 'เริ่มจากแตงกวาเป็นใบไม้ แล้วค่อยขยับไปแตงโม ชิ้นไหนพลาดก็กินได้เลย',
      included: ['ผักและผลไม้', 'มีดแกะสลักให้ยืม', 'ผลงานกลับบ้าน'],
    },
    en: {
      title: 'Fruit carving',
      description:
        'Begin with a cucumber leaf and work up to a watermelon. If a piece goes wrong, you eat it.',
      included: ['Fruit and vegetables', 'A carving knife to use', 'What you carve, to take home'],
    },
    priceBaht: 650,
    firstRound: { weekday: FRIDAY, hour: 10, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-dok-mai',
    slug: 'thai-dance',
    picture: 4,
    th: {
      title: 'รำไทยเพลงแรก',
      description: 'ดัดนิ้ว ตั้งวง แล้วรำให้จบหนึ่งเพลงด้วยกัน จำท่าไม่ได้ก็ดูครู ไม่มีใครถ่ายคลิปถ้าคุณไม่อยาก',
      included: ['ผ้านุ่งโจงให้ยืม', 'น้ำดื่ม'],
    },
    en: {
      title: 'Your first Thai dance',
      description:
        'Stretch your fingers, find the hand shapes, and dance one song through together. Forget a step? Follow your teacher. Nobody films unless you want it.',
      included: ['A traditional wrap to borrow', 'Water'],
    },
    priceBaht: 500,
    firstRound: { weekday: SATURDAY, hour: 13, weeksAhead: 1, durationHours: 2 },
  },
  {
    houseSlug: 'baan-dok-mai',
    slug: 'leather-card-holder',
    picture: 5,
    th: {
      title: 'ซองใส่บัตรหนังเย็บมือ',
      description: 'ตัดหนัง ตอกรู แล้วเย็บด้วยเข็มสองเล่ม ปั๊มชื่อของคุณไว้ข้างในได้ด้วย',
      included: ['หนังและด้าย', 'เครื่องมือให้ยืม', 'ซองใส่บัตรหนึ่งใบกลับบ้าน'],
    },
    en: {
      title: 'Hand-stitched card holder',
      description:
        'Cut the leather, punch the holes and sew with two needles. You can stamp your name inside.',
      included: ['Leather and thread', 'Tools to use', 'One card holder, to take home'],
    },
    priceBaht: 890,
    firstRound: { weekday: SUNDAY, hour: 13, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-hom',
    slug: 'herbal-soap',
    picture: 3,
    th: {
      title: 'กวนสบู่สมุนไพร',
      description: 'เลือกขมิ้น มะขาม หรือตะไคร้ ผสมลงเนื้อสบู่ เทพิมพ์ แล้วรอให้แข็ง ใช้ได้เลยวันรุ่งขึ้น',
      included: ['เนื้อสบู่และสมุนไพร', 'พิมพ์และผ้ากันเปื้อน', 'สบู่สามก้อนกลับบ้าน'],
    },
    en: {
      title: 'Herbal soap',
      description:
        'Choose turmeric, tamarind or lemongrass, stir it into the soap base, pour it and let it set. It is ready the next day.',
      included: ['Soap base and herbs', 'Moulds and apron', 'Three bars, to take home'],
    },
    priceBaht: 520,
    firstRound: { weekday: TUESDAY, hour: 13, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-hom',
    slug: 'soy-candle',
    picture: 1,
    th: {
      title: 'เทียนหอมกลิ่นของคุณ',
      description: 'ลองดมทีละขวด ผสมจนได้กลิ่นที่ชอบ แล้วเทเทียนลงถ้วย ตั้งชื่อกลิ่นเองได้ด้วย',
      included: ['ไขถั่วเหลืองและน้ำหอม', 'ถ้วยและไส้เทียน', 'เทียนหนึ่งถ้วยกลับบ้าน'],
    },
    en: {
      title: 'A candle that smells like you',
      description:
        'Smell the bottles one by one, blend until you like it, then pour your candle. You name the scent.',
      included: ['Soy wax and scents', 'Cup and wick', 'One candle, to take home'],
    },
    priceBaht: 590,
    firstRound: { weekday: WEDNESDAY, hour: 17, weeksAhead: 0, durationHours: 2 },
  },
  {
    houseSlug: 'baan-hom',
    slug: 'herbal-compress',
    picture: 2,
    th: {
      title: 'ห่อลูกประคบสมุนไพร',
      description: 'หั่น ตำ แล้วห่อไพลกับตะไคร้เป็นลูกประคบ นึ่งให้อุ่น แล้วลองวางบนไหล่ตัวเอง',
      included: ['สมุนไพรและผ้าห่อ', 'ชาสมุนไพรหนึ่งแก้ว', 'ลูกประคบสองลูกกลับบ้าน'],
    },
    en: {
      title: 'Wrap a herbal compress',
      description:
        'Chop, pound and wrap plai and lemongrass in cloth. Steam it warm, then try it on your own shoulders.',
      included: ['Herbs and cloth', 'A cup of herbal tea', 'Two compresses, to take home'],
    },
    priceBaht: 480,
    firstRound: { weekday: FRIDAY, hour: 14, weeksAhead: 1, durationHours: 2 },
  },
  {
    houseSlug: 'baan-hom',
    slug: 'bamboo-kite',
    picture: 4,
    th: {
      title: 'เหลาไม้ไผ่ทำว่าว',
      description: 'เหลาโครง ติดกระดาษ ผูกสายซุง แล้วพากันไปลองที่ทุ่ง ถ้าไม่ขึ้นก็ช่วยกันแก้ตรงนั้น',
      included: ['ไม้ไผ่ กระดาษ และเชือก', 'น้ำและของว่าง', 'ว่าวหนึ่งตัวกลับบ้าน'],
    },
    en: {
      title: 'Build a bamboo kite',
      description:
        'Shape the frame, paste the paper, tie the string, then try it in the field. If it won’t fly, we fix it there together.',
      included: ['Bamboo, paper and string', 'Water and a snack', 'One kite, to take home'],
    },
    priceBaht: 550,
    isSoloFriendly: false,
    firstRound: { weekday: SATURDAY, hour: 15, weeksAhead: 0, durationHours: 3 },
  },
  {
    houseSlug: 'baan-hom',
    slug: 'silver-ring',
    picture: 5,
    th: {
      title: 'แหวนเงินทุบมือ',
      description: 'วัดนิ้ว ตัดเงิน เชื่อม แล้วทุบให้เกิดลาย มีงานไฟและเครื่องมือหนัก เหมาะกับคนที่เคยทำงานช่างมาบ้าง',
      included: ['เงินสำหรับแหวนหนึ่งวง', 'เครื่องมือและแว่นนิรภัย', 'แหวนที่ทำเองกลับบ้าน'],
    },
    en: {
      title: 'Hammered silver ring',
      description:
        'Measure your finger, cut the silver, solder it and hammer in a texture. It uses fire and heavy tools, so some experience helps.',
      included: [
        'Silver for one ring',
        'Tools and safety glasses',
        'The ring you make, to take home',
      ],
    },
    priceBaht: 1600,
    isBeginnerFriendly: false,
    firstRound: { weekday: SUNDAY, hour: 10, weeksAhead: 1, durationHours: 4 },
  },
])
