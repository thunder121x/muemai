type DatabaseCause = { message?: string; code?: string }

/** A failed query's message ends with the values it was given, such as an email or phone number. */
export const hideQueryValues = (text: string) =>
  text.replace(/\nparams:[\s\S]*$/, '\nparams: [hidden]')

/** What is safe to log about a failure: never the personal data that was being saved. */
export function describeError(error: unknown) {
  if (!(error instanceof Error)) return { name: typeof error }

  // Postgres also repeats the whole row in `detail`, so only these two fields are kept.
  const cause = error.cause as DatabaseCause | undefined
  return {
    name: error.name,
    message: hideQueryValues(error.message),
    cause: cause?.message,
    code: cause?.code,
  }
}
