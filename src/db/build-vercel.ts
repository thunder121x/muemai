import { execFileSync } from 'node:child_process'

const run = (...args: string[]) => execFileSync('pnpm', args, { stdio: 'inherit' })

// Without it, the tables would silently stay out of date.
if (!process.env.VERCEL_ENV) {
  throw new Error(
    'VERCEL_ENV is missing. In Vercel, open Environment Variables and turn on access to System Environment Variables.',
  )
}

// `vercel.json` skips previews. Should one be built anyway, it must not change the real data.
if (process.env.VERCEL_ENV === 'production') {
  run('db:migrate')
  run('db:seed', '--if-empty')
}
run('build')
