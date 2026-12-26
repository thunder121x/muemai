import { createFakeStripe } from './server'

await createFakeStripe().listen(Number(process.env.PORT))
