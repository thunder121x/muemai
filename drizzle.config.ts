import { config } from 'dotenv'
import { defineConfig } from 'drizzle-kit'

config({ path: '.env.local', quiet: true })

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is missing. Copy .env.example to .env.local.')

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  dbCredentials: { url },
  strict: true,
})
