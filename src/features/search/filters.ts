import { z } from 'zod'
import { CRAFTS } from '@/features/workshops/crafts'

export const PERIODS = ['weekend', 'week', 'month'] as const
export type Period = (typeof PERIODS)[number]

/** Each is one button that is on or off. */
export const SWITCHES = ['beginner', 'weekends', 'budget', 'english'] as const
export type Switch = (typeof SWITCHES)[number]

/** What "budget" means: ฿1,000 or less. */
export const BUDGET_SATANG = 100_000

const MAX_PROVINCE_LENGTH = 100
const isOn = z.literal('1').transform(() => true)

/**
 * The web address holds the whole search, so it can be shared and the Back button works.
 * Anything it can't read is left out instead of failing: people edit and shorten links.
 */
const filtersSchema = z.object({
  craft: z.enum(CRAFTS).optional().catch(undefined),
  /** The English name, in both languages, so a link means the same in each. */
  province: z.string().trim().min(1).max(MAX_PROVINCE_LENGTH).optional().catch(undefined),
  when: z.enum(PERIODS).optional().catch(undefined),
  beginner: isOn.optional().catch(undefined),
  weekends: isOn.optional().catch(undefined),
  budget: isOn.optional().catch(undefined),
  english: isOn.optional().catch(undefined),
})

export type Filters = z.output<typeof filtersSchema>

export const readFilters = (searchParams: Record<string, unknown>): Filters =>
  filtersSchema.parse(searchParams)

/** The link for a search, always in the same order and without empty parts. */
export function getSearchPath(filters: Filters): string {
  const query = new URLSearchParams()
  for (const key of ['craft', 'province', 'when', ...SWITCHES] as const) {
    const value = filters[key]
    if (value) query.set(key, value === true ? '1' : value)
  }
  return query.size > 0 ? `/workshops?${query}` : '/workshops'
}
