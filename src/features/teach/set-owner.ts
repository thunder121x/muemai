import { config } from 'dotenv'

config({ path: '.env.local', quiet: true })

const CONFIRM = '--yes'

/** Teachers see phone numbers, so this first shows whose account it is. */
async function run([houseSlug, email, confirmation]: readonly string[]) {
  if (!houseSlug || !email) throw new Error(`Use: pnpm houses:owner <house> <email> [${CONFIRM}]`)
  // Loaded after the environment is ready, because the client reads it on import.
  const [{ env }, { closeDb }, { findTeacher, setHouseOwner }] = await Promise.all([
    import('@/env'),
    import('@/db/client'),
    import('./owner'),
  ])

  try {
    console.log(`Database: ${new URL(env.DATABASE_URL).host}`)
    const { name, lastName, phone, createdAt } = await findTeacher(email)
    console.log(`Account: ${name} ${lastName}, ${phone}, signed up ${createdAt.toISOString()}`)
    if (confirmation !== CONFIRM) {
      console.log(
        `Nothing changed. Call the teacher to check that this is their account, then add ${CONFIRM}.`,
      )
      return
    }
    await setHouseOwner(houseSlug, email)
    console.log(`Done. They can open /teach and see the classes of ${houseSlug}.`)
  } finally {
    await closeDb()
  }
}

run(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Something went wrong')
  process.exitCode = 1
})
