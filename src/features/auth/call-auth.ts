type AuthError = { status: number; code?: string }

/** Not an HTTP status: the request never got an answer. */
export const NO_ANSWER = 0

/** The auth client throws when the server can't be reached. This reports it like any other error. */
export async function callAuth(
  request: () => Promise<{ error: AuthError | null }>,
): Promise<AuthError | null> {
  try {
    return (await request()).error
  } catch (error) {
    console.error('Could not reach the server', error)
    return { status: NO_ANSWER }
  }
}

const TOO_MANY_REQUESTS = 429

/** The key under `errors` in messages/*.json for a failure that no single field caused. */
export function getFormErrorKey<Fallback extends string>(error: AuthError, fallback: Fallback) {
  if (error.status === NO_ANSWER) return 'connectionLost'
  if (error.status === TOO_MANY_REQUESTS) return 'tooManyAttempts'
  return fallback
}
