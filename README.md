# มือใหม่ Muemai

Book hands-on workshops with Thai makers. _Muemai_ means "beginner", literally "new hands".

This is a full rebuild of EventHub, an earlier React and Firebase app. So far it has the Home, Login and Sign up screens in Thai and English, in light and dark. Booking and payments come next.

## Stack

| Part      | Choice                                            |
| --------- | ------------------------------------------------- |
| App       | Next.js 16, React 19, TypeScript                  |
| Styling   | Muemai design system (`mm-*` CSS), Tailwind CSS 4 |
| Database  | PostgreSQL 17, Drizzle ORM                        |
| Accounts  | Better Auth, with sessions stored in PostgreSQL   |
| Languages | next-intl: Thai at `/`, English at `/en`          |
| Forms     | React Hook Form, Zod                              |
| Tests     | Vitest, Testing Library, Playwright, axe          |

## Run it

You need Node 24, pnpm and Docker.

```sh
nvm use
pnpm install
cp .env.example .env.local   # then set BETTER_AUTH_SECRET: openssl rand -base64 32
pnpm db:up
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open http://localhost:3000.

## Commands

| Command                                 | What it does                                               |
| --------------------------------------- | ---------------------------------------------------------- |
| `pnpm test`                             | Unit and component tests                                   |
| `pnpm test:integration`                 | Tests against the `muemai_test` database, which they empty |
| `pnpm test:coverage`                    | Both of the above, with an 80% minimum                     |
| `pnpm test:e2e`                         | Builds the app, then runs browser tests                    |
| `pnpm exec playwright install chromium` | Needed once before the browser tests                       |
| `pnpm lint`                             | ESLint                                                     |
| `pnpm typecheck`                        | TypeScript                                                 |
| `pnpm db:generate`                      | Creates a migration after a change in `src/db/schema`      |

## Where things are

- `src/app` – routes only. Screens are assembled from `src/features`.
- `src/features` – auth, home and workshops, each with its own logic and components.
- `src/db` – schema, client and demo data.
- `src/styles` – copied unchanged from the design system. Replace these files to update it.
- `src/lib/planned-pages.ts` – screens that are designed but not built. They show a "coming soon" page.
- `messages` – all interface text. A test checks that both languages have the same keys.

## Decisions

- **Prices are whole satang**, so totals never have rounding errors.
- **Times are stored with a time zone** and always shown in Bangkok time.
- **The server repeats every form check**, because requests can skip the browser.
- **Login never says which part was wrong**, so it does not reveal who has an account. Sign up does say when an email is taken.
