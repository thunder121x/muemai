import { execFileSync } from 'node:child_process'

const run = (...args: string[]) => execFileSync('pnpm', args, { stdio: 'inherit' })

// `vercel.json` skips previews. Should one be built anyway, it must not change the real data.
if (process.env.VERCEL_ENV === 'production') {
  run('db:migrate')
  run('db:seed', '--if-empty')
}
run('build')
