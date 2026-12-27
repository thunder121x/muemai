import { eq } from 'drizzle-orm'
import sharp from 'sharp'
import { afterAll, beforeEach, describe, expect, test } from 'vitest'
import { GET } from '@/app/photos/[name]/route'
import { closeDb, db } from '@/db/client'
import { classProposals, houses, photos, user, workshops } from '@/db/schema'
import { addAdmin, getIsAdmin } from '@/features/admin/admins'
import { decideClass, getSlug, getWaitingClasses } from '@/features/admin/review-class'
import { addPhoto, PHOTOS_PER_DAY } from '@/features/photos/add-photo'
import { EMPTY_CLASS, type ClassForm } from '@/features/teach/classes/class-form'
import { getOwnClass, getOwnClasses } from '@/features/teach/classes/queries'
import { saveClass } from '@/features/teach/classes/save-class'
import { getWorkshop } from '@/features/workshops/queries'

let houseId: string
let form: ClassForm

async function clear() {
  await db.delete(workshops)
  await db.delete(houses)
  await db.delete(photos)
  await db.delete(user)
}

const getProposal = async (id: string) =>
  (await db.select().from(classProposals).where(eq(classProposals.id, id)))[0]

const save = (change: Partial<ClassForm> = {}, id?: string, isSubmitted = true) =>
  saveClass({ userId: 'teacher', id, form: { ...form, ...change }, isSubmitted })

/** What an admin's page sends back. */
const see = async (id: string) => ({ id, revision: (await getProposal(id))!.revision })

/** Saves, then approves what was saved. */
async function open(change: Partial<ClassForm> = {}, id?: string) {
  const saved = (await save(change, id))!
  expect(await decideClass({ ...(await see(saved)), decision: 'approve' })).toBe(true)
  return saved
}

beforeEach(async () => {
  await clear()
  await db.insert(user).values(
    ['teacher', 'other', 'fah'].map((id) => ({
      id,
      name: id,
      lastName: 'Jaidee',
      email: `${id}@example.com`,
      phone: '0812345678',
      termsAcceptedAt: new Date(),
    })),
  )
  const place = { districtTh: 'เมือง', districtEn: 'Mueang', provinceTh: 'เลย', provinceEn: 'Loei' }
  const saved = await db
    .insert(houses)
    .values([
      { ...place, slug: 'baan', nameTh: 'บ้าน', nameEn: 'Baan', ownerId: 'teacher' },
      { ...place, slug: 'other', nameTh: 'อื่น', nameEn: 'Other', ownerId: 'other' },
    ])
    .returning({ id: houses.id })
  houseId = saved[0]!.id
  const [photo] = await db.insert(photos).values({ userId: 'teacher' }).returning()
  form = {
    ...EMPTY_CLASS,
    title: 'ทำขนมครก',
    titleEn: 'Kanom krok',
    description: 'ก่อเตาถ่าน',
    included: 'เตา',
    photo: `/photos/${photo!.id}.webp`,
    photoAlt: 'ขนมครก',
    craft: 'cooking',
    priceBaht: '650',
    groupSize: '8',
    hours: '3',
  }
})

afterAll(async () => {
  await clear()
  await closeDb()
})

describe('a new class', () => {
  test('is only open once an admin approves it', async () => {
    const id = (await save({}, undefined, false))!
    expect(await getWaitingClasses('en')).toEqual([])

    await save({}, id)
    expect(await db.$count(workshops)).toBe(0)
    const [waiting] = await getWaitingClasses('en')
    expect(waiting).toMatchObject({ id, house: 'Baan', openSlug: null })

    expect(await decideClass({ ...(await see(id)), decision: 'approve' })).toBe(true)
    const [saved] = await db.select().from(workshops)
    expect(saved).toMatchObject({ id, houseId, priceSatang: 65_000, durationMinutes: 180 })
    expect(saved!.slug).toMatch(/^kanom-krok-[0-9a-f]{6}$/)
    expect((await getWorkshop(saved!.slug, 'en'))?.title).toBe('Kanom krok')
    expect(await db.$count(classProposals)).toBe(0)
  })

  test('comes back with a reason, which stays until it is sent again', async () => {
    const id = (await save())!
    await decideClass({ ...(await see(id)), decision: 'return', reason: 'รูปมืดไป' })
    expect(await getOwnClasses(houseId, 'th')).toMatchObject([
      { id, status: 'returned', reason: 'รูปมืดไป', isOpen: false },
    ])

    await save({}, id, false)
    expect(await getOwnClass(houseId, id)).toMatchObject({ status: 'draft', reason: 'รูปมืดไป' })
    await save({}, id)
    expect(await getOwnClass(houseId, id)).toMatchObject({ status: 'waiting', reason: null })
  })

  test('an admin can’t approve something they have not seen', async () => {
    const id = (await save())!
    const seen = await see(id)
    await save({ priceBaht: '9000' }, id)
    expect(await decideClass({ ...seen, decision: 'approve' })).toBe(false)

    await save({}, id, false)
    expect(await decideClass({ ...(await see(id)), decision: 'approve' })).toBe(false)
    expect(await db.$count(workshops)).toBe(0)
  })

  test('nor use an old page once the class was approved and changed again', async () => {
    const id = (await save())!
    const seen = await see(id)
    await decideClass({ ...seen, decision: 'approve' })
    await save({ priceBaht: '9000' }, id)

    expect(await decideClass({ ...seen, decision: 'approve' })).toBe(false)
    expect((await db.select().from(workshops))[0]?.priceSatang).toBe(65_000)
  })

  test('two admins at once decide only once', async () => {
    const id = (await save())!
    const seen = await see(id)
    const decisions = await Promise.all([
      decideClass({ ...seen, decision: 'approve' }),
      decideClass({ ...seen, decision: 'return', reason: 'รูปมืดไป' }),
    ])
    expect(decisions.toSorted()).toEqual([false, true])
  })
})

describe('changing an open class', () => {
  test('learners see the old one, at the same address, until it is approved', async () => {
    const id = await open()
    const [before] = await db.select().from(workshops)

    await save({ priceBaht: '700', titleEn: 'New name' }, id)
    expect(await getWorkshop(before!.slug, 'en')).toMatchObject({
      title: 'Kanom krok',
      priceSatang: 65_000,
    })
    expect(await getOwnClasses(houseId, 'en')).toMatchObject([
      { id, title: 'New name', status: 'waiting', isOpen: true },
    ])
    expect((await getWaitingClasses('th'))[0]?.openSlug).toBe(before!.slug)

    await decideClass({ ...(await see(id)), decision: 'approve' })
    expect(await getWorkshop(before!.slug, 'en')).toMatchObject({
      title: 'New name',
      priceSatang: 70_000,
    })
    expect(await getOwnClass(houseId, id)).toMatchObject({ status: null, isOpen: true })
  })

  test('can’t change its craft', async () => {
    const id = await open()
    expect(await save({ craft: 'pottery' }, id)).toBeNull()
  })

  test('keeps a sample photo, but no other address', async () => {
    const id = await open()
    await db.update(workshops).set({ imagePath: '/brand/photos/kanom-krok.jpg' })

    expect(await save({ photo: 'https://example.com/a.jpg' }, id)).toBeNull()
    expect(await save({ photo: '/brand/photos/kanom-krok.jpg' }, id)).toBe(id)
  })
})

describe('someone else', () => {
  test('can’t read or change the class, or use the photo', async () => {
    const id = (await save())!
    const theirs = { userId: 'other', form, isSubmitted: false }
    expect(await saveClass({ ...theirs, id })).toBeNull()
    expect(await saveClass(theirs)).toBeNull()
    expect(await saveClass({ ...theirs, userId: 'fah' })).toBeNull()

    const [otherHouse] = await db.select().from(houses).where(eq(houses.slug, 'other'))
    expect(await getOwnClass(otherHouse!.id, id)).toBeNull()
    expect(await getOwnClasses(otherHouse!.id, 'th')).toEqual([])
  })

  test('is not an admin until they are added', async () => {
    expect(await getIsAdmin('fah')).toBe(false)
    await addAdmin('fah')
    await addAdmin('fah')
    expect(await getIsAdmin('fah')).toBe(true)
  })
})

test('a class without an English name still gets a readable address', () => {
  expect(getSlug({ titleEn: 'ทำขนมครก', craft: 'cooking' })).toMatch(/^cooking-[0-9a-f]{6}$/)
})

describe('photos', () => {
  const read = (name: string) =>
    GET(new Request('http://localhost'), { params: Promise.resolve({ name }) })

  test('are stored and can be opened again', async () => {
    const png = await sharp({
      create: { width: 40, height: 30, channels: 3, background: '#fba6c8' },
    })
      .png()
      .toBuffer()
    const added = await addPhoto('teacher', png)
    if (added.status !== 'added') throw new Error(added.status)

    const response = await read(added.path.replace('/photos/', ''))
    expect(response.headers.get('content-type')).toBe('image/webp')
    const { width } = await sharp(await response.arrayBuffer()).metadata()
    expect(width).toBe(40)
  })

  test('that don’t exist are not found', async () => {
    expect((await read(`${crypto.randomUUID()}.webp`)).status).toBe(404)
    expect((await read('../secret')).status).toBe(404)
  })

  test('stop at the daily limit, which failed tries use up too', async () => {
    const nonsense = new Uint8Array([1, 2, 3])
    expect(await addPhoto('teacher', nonsense)).toEqual({ status: 'unreadable' })
    await db
      .insert(photos)
      .values(Array.from({ length: PHOTOS_PER_DAY - 1 }, () => ({ userId: 'teacher' })))

    expect(await addPhoto('teacher', nonsense)).toEqual({ status: 'limit' })
    const tomorrow = new Date(Date.now() + 86_400_000 + 1000)
    expect(await addPhoto('teacher', nonsense, tomorrow)).toEqual({ status: 'unreadable' })
  })
})
