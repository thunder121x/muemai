import { afterAll, beforeEach, expect, test } from 'vitest'
import { closeDb, db } from '@/db/client'
import { user } from '@/db/schema'
import { getProfile, saveProfile } from '@/features/account/profile'

const clear = () => db.delete(user)

beforeEach(async () => {
  await clear()
  await db.insert(user).values(
    ['fah', 'nok'].map((id) => ({
      id,
      name: id,
      lastName: 'Jaidee',
      email: `${id}@example.com`,
      phone: '0812345678',
      termsAcceptedAt: new Date(),
    })),
  )
})

afterAll(async () => {
  await clear()
  await closeDb()
})

test('changes one person’s details and nobody else’s', async () => {
  await saveProfile('fah', { firstName: 'Fahsai', lastName: 'Dee', phone: '0899999999' })

  expect(await getProfile('fah')).toEqual({
    firstName: 'Fahsai',
    lastName: 'Dee',
    phone: '0899999999',
    email: 'fah@example.com',
  })
  expect(await getProfile('nok')).toMatchObject({ firstName: 'nok', phone: '0812345678' })
})
