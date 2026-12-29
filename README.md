# มือใหม่ Muemai

Book hands-on workshops with Thai makers. _Muemai_ means "beginner", literally "new hands".

This is a full rebuild of EventHub, an earlier React and Firebase app. So far you can sign up, pick a workshop, hold seats, pay in Stripe's test mode, and see, cancel or send on your tickets, in Thai and English, in light and dark.

## Stack

| Part      | Choice                                            |
| --------- | ------------------------------------------------- |
| App       | Next.js 16, React 19, TypeScript                  |
| Styling   | Muemai design system (`mm-*` CSS), Tailwind CSS 4 |
| Database  | PostgreSQL 17, Drizzle ORM                        |
| Accounts  | Better Auth, with sessions stored in PostgreSQL   |
| Languages | next-intl: Thai at `/`, English at `/en`          |
| Forms     | React Hook Form, Zod                              |
| Payments  | Stripe Checkout: cards and PromptPay, test mode   |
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

### Try a payment

Everything else works without this step.

1. In a Stripe account with test mode on, copy the secret key (`sk_test_…`) into `STRIPE_SECRET_KEY` in `.env.local`. Live keys are refused.
2. Turn on PromptPay in the payment method settings of the Stripe Dashboard.
3. Install the [Stripe CLI](https://docs.stripe.com/stripe-cli), run `stripe login`, then keep this running. It prints the `whsec_…` value for `STRIPE_WEBHOOK_SECRET`:

   ```sh
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```

4. Restart `pnpm dev`, book a class and pay with the card `4242 4242 4242 4242`, any future date and any CVC.

### Try teaching and reviews

Sign up two accounts in the app, then:

```sh
pnpm demo:attend teacher@example.com student@example.com
```

The first now teaches at บ้านขนม, and the second has a paid class there that just ended. As the teacher, open `/teach`, check them in, then finish the class to give out the color. If a teacher forgets, it comes by itself 24 hours after the class. As the student, open `/hand` to see the new stain drip onto a finger, then write a review. This only works on a local database.

Teachers make classes at `/teach/classes`. A new class, or a change to an open one, waits until an admin approves it at `/admin/classes`. To make an account an admin, use `pnpm admin:add <email>`, which also changes nothing until you add `--yes`.

Teachers open and cancel dates at `/teach/rounds`. Cancelling a date gives everyone all their money back. If a refund can't be sent right away, `pnpm payments:retry-refunds` or the person's next visit to their tickets sends it.

At `/teach/house`, teachers answer reviews, once each. People who write a review can add up to three photos, each with a few words for people who can't see it. Until the class starts, whoever holds the ticket can leave the teacher a note on the ticket page.

A paid booking can move to another date of the same class once, until 7 days before it starts, at `/tickets/[id]/move`. On the search page, “Near me” sorts classes by distance in the browser, so the visitor's location is never sent. Houses only have a location at district level.

Every account has a wallet at `/account/wallet`. Money is added through Stripe, ฿150 to ฿3,000 at a time, and pays for bookings. The balance is the sum of `wallet_entries`, a list that is only ever added to, where the database allows each top-up, payment and refund once. Refunds of wallet payments go back to the wallet, and someone who paid by card can choose either. There are no withdrawals. Before using real money, check Thai e-money rules, and handle card payments that the bank reverses after a top-up: today that money stays in the wallet.

The QR code on a ticket opens that booking on the teacher's check-in list, so any phone camera can scan it. The link only works for the teacher of that class. `/teach/income` adds up the classes that are over, minus a 15% service fee. The fee is saved with each booking. There are no payouts yet.

Photos go to any S3-compatible storage. `pnpm db:up` starts one on your computer, and `.env.example` has its settings. Without them everything works except adding photos.

To make someone the teacher of a house for real, use `pnpm houses:owner <house> <email>`. It shows whose account it is, and changes nothing until you add `--yes`. Check with the teacher first: emails are not verified yet, and teachers see their students' phone numbers.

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
- `src/features` – auth, account, home, search, workshops, houses, hand, teach, admin, photos, reviews, booking, payment and tickets, each with its own logic and components.
- `src/db` – schema, client and demo data.
- `src/styles` – copied unchanged from the design system. Replace these files to update it.
- `src/lib/planned-pages.ts` – screens that are designed but not built. They show a "coming soon" page.
- `messages` – all interface text. A test checks that both languages have the same keys.

## Decisions

- **Prices are whole satang**, so totals never have rounding errors.
- **Times are stored with a time zone** and always shown in Bangkok time.
- **The server repeats every form check**, because requests can skip the browser.
- **Seats can't be oversold.** Holding seats and confirming a payment lock the class first, and a test has 12 people race for 8 seats.
- **A payment is confirmed by asking Stripe**, from both the webhook and the page after paying. Doing it twice changes nothing.
- **Paying too late never loses money.** If the seats are gone, the payment is refunded automatically. `pnpm payments:retry-refunds` repeats refunds that failed and adds wallet money that Stripe's webhook missed. It should run on a schedule once deployed.
- **Booking closes two hours before a class** (`src/features/booking/cutoff.ts`).
- **Cancelling refunds what the page showed**, or nothing is cancelled. Before each refund the app asks Stripe what was already sent, so half is never sent twice.
- **A ticket is sent with a secret link** that works once. Only its hash is saved, and refunds still go to the person who paid.
- **Tests never reach Stripe.** The real Stripe library talks to a small stand-in server (`tests/fake-stripe`).
- **Login never says which part was wrong**, so it does not reveal who has an account. Sign up does say when an email is taken.
- **Unapproved classes are kept in their own table**, so they can't be found or booked by mistake.
- **A cancelled date closes first, then each booking is refunded on its own**, so stopping halfway loses nothing and nobody is refunded twice.
- **Added photos are made again from scratch**, which removes the place where a phone took them.
- **Changing the password logs out every other device**, in case someone else knew the old one.
