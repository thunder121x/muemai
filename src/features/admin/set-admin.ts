import { config } from 'dotenv'

config({ path: '.env.local', quiet: true })

const CONFIRM = '--yes'

/** Admins decide what everyone can book, so this first shows whose account it is. */
async function run([email, confirmation]: readonly string[]) {
  if (!email) throw new Error(`Use: pnpm admin:add <email> [${CONFIRM}]`)
  // Loaded after the environment is ready, because the client reads it on import.
  const [{ env }, { closeDb }, { findTeacher }, { addAdmin }] = await Promise.all([
    import('@/env'),
    import('@/db/client'),
    import('@/features/teach/owner'),
    import('./admins'),
  ])

  try {
    console.log(`Database: ${new URL(env.DATABASE_URL).host}`)
    const { id, name, lastName, phone, createdAt } = await findTeacher(email)
    console.log(`Account: ${name} ${lastName}, ${phone}, signed up ${createdAt.toISOString()}`)
    if (confirmation !== CONFIRM) {
      console.log(`Nothing changed. To make this account an admin, add ${CONFIRM}.`)
      return
    }
    await addAdmin(id)
    console.log('Done. They can open /admin/classes.')
  } finally {
    await closeDb()
  }
}

run(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Something went wrong')
  process.exitCode = 1
})
