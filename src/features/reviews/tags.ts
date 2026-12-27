/** Things people can agree with in one press. */
export const REVIEW_TAGS = ['patient', 'beginner', 'solo', 'equipped'] as const
export type ReviewTag = (typeof REVIEW_TAGS)[number]

export const RATINGS = [5, 4, 3, 2, 1] as const
export const MAX_RATING = 5
export const MAX_BODY = 1000
