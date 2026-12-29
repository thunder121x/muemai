import { addDemoRounds } from '@/db/demo-rounds'
import { retryRefunds } from '@/features/payment/unfinished'
import { settleAllTopUps } from '@/features/wallet/settle-top-up'
import { describeError } from '@/lib/describe-error'
import { stripe } from '@/lib/stripe'

/** Each job may run twice or miss a day: all of them only do what is still open. */
const JOBS: Readonly<Record<string, () => Promise<{ failed: number }>>> = {
  demoRounds: async () => {
    await addDemoRounds()
    return { failed: 0 }
  },
  refunds: () => retryRefunds(),
  // Last, because it can take the longest.
  topUps: async () => (stripe ? settleAllTopUps() : { failed: 0 }),
}

/** Returns the names of the jobs that are not finished. One that fails doesn't stop the others. */
export async function runDaily(): Promise<string[]> {
  const unfinished: string[] = []
  for (const [name, run] of Object.entries(JOBS)) {
    try {
      const { failed } = await run()
      if (failed > 0) unfinished.push(name)
    } catch (error) {
      console.error(`The daily job "${name}" failed`, describeError(error))
      unfinished.push(name)
    }
  }
  return unfinished
}
