import { execFileSync } from 'node:child_process'

const run = (...args: string[]) => execFileSync('pnpm', args, { stdio: 'inherit' })

// Without it, the tables would silently stay out of date.
if (!process.env.VERCEL_ENV) {
  throw new Error(
    'VERCEL_ENV is missing. In Vercel, open Environment Variables and turn on access to System Environment Variables.',
  )
}

// `vercel.json` skips previews. Should one be built anyway, it must not change the real data.
const isLive = process.env.VERCEL_ENV === 'production'
if (isLive) run('db:migrate')
run('build')
// Last, so a build that fails leaves no classes that the site still online can't show.
if (isLive) run('db:seed', '--add-missing')
