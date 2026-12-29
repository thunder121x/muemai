/** What can be added at once, in satang: ฿150 to ฿3,000. */
export const TOP_UP_AMOUNTS = [15_000, 30_000, 75_000, 150_000, 300_000] as const
export type TopUpAmount = (typeof TOP_UP_AMOUNTS)[number]

/** The amounts that cover what is missing. None if that is more than one top-up can add. */
export const getAmountsFor = (missingSatang: number) =>
  TOP_UP_AMOUNTS.filter((amount) => amount >= missingSatang)
