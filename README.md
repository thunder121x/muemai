# มือใหม่ Muemai

Book hands-on workshops with Thai makers. _Muemai_ means "beginner", literally "new hands".

**[See it live: muemai.alwaysbethunder.com](https://muemai.alwaysbethunder.com/en)**

![The home page: “Everyone was a beginner once”, a search bar and seven crafts](docs/screenshots/home.jpg)

This is a demo, with sample classes and Stripe in test mode, so no real money is taken. A made-up name, phone and email are fine for signing up. Pay with the card `4242 4242 4242 4242`, any future date and any CVC.

It is a full rebuild of EventHub, an earlier React and Firebase app, in Thai and English, in light and dark.

- **Learners** find a class, hold seats, pay by card, PromptPay or wallet, and can move, cancel or send on their tickets.
- **Teachers** create classes, open dates, check people in with a QR code, and see their income.
- **Admins** approve classes before anyone can book them.

Each craft you try leaves its color on your hand.

| Pick a class                                                                              | Your hand after five crafts                                                           |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| ![A class page with its price, dates and number of people](docs/screenshots/workshop.jpg) | ![A hand with five colors on it, and two crafts to try](docs/screenshots/hand.jpg)    |
| **Search 70 sample classes**                                                              | **The teacher checks people in**                                                      |
| ![Search results with filters for craft, province and day](docs/screenshots/search.jpg)   | ![A list of people in a class, one of them checked in](docs/screenshots/check-in.jpg) |

| Home, in Thai                                                | Class, in dark mode                                                               | Ticket                                                                   | My hand                                                |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------ |
| ![The home page on a phone](docs/screenshots/phone-home.jpg) | ![A class page on a phone in dark mode](docs/screenshots/phone-workshop-dark.jpg) | ![A ticket with a QR code on a phone](docs/screenshots/phone-ticket.jpg) | ![My hand on a phone](docs/screenshots/phone-hand.jpg) |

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

## Put it online

The app runs on Vercel, with the database at Neon and photos in Cloudflare R2. Each push to `main` updates the site. The build first updates the database tables. At the end it adds the sample classes that are missing, without changing the ones that are there.

1. **R2:** create a private bucket, then an API token with Object Read & Write for only that bucket.
2. **Stripe:** in test mode, add a webhook to `https://<site>/api/stripe/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `refund.failed`. Choose the **Snapshot** payload style, not Thin.
3. **Vercel:** import the GitHub repository and add the settings below, for Production only. Also turn on **Enable access to System Environment Variables** there: the build needs it to know that it is the real site. This first build fails, because there is no database yet.

   | Name                                          | Value                                                |
   | --------------------------------------------- | ---------------------------------------------------- |
   | `ENABLE_EXPERIMENTAL_COREPACK`                | `1`, so Vercel uses the pnpm version of this project |
   | `BETTER_AUTH_URL`                             | The address of the site, such as `https://…`         |
   | `BETTER_AUTH_SECRET`                          | A new one: `openssl rand -base64 32`                 |
   | `CRON_SECRET`                                 | Another one: `openssl rand -hex 32`                  |
   | `STRIPE_SECRET_KEY`                           | The test key, `sk_test_…`                            |
   | `STRIPE_WEBHOOK_SECRET`                       | `whsec_…` from step 2                                |
   | `S3_ENDPOINT`                                 | `https://<account id>.r2.cloudflarestorage.com`      |
   | `S3_BUCKET`                                   | The name of the bucket                               |
   | `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` | From the API token                                   |

4. **Neon:** add it from the project's Storage tab, in Singapore (`ap-southeast-1`), for Production only. It sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
5. **Domain:** add it to the Vercel project, then create the DNS record that Vercel shows. In Cloudflare, set the record to **DNS only**. Behind Cloudflare's proxy every visitor seems to have the same address, so a few wrong passwords would lock everyone out.
6. Deploy again. Then sign up your own account right away, because emails are not verified yet.

Only `main` is built. Other branches are skipped, because they have no database of their own.

Once a day Vercel calls `/api/cron/daily`. It repeats refunds that failed, looks for top-ups that the webhook missed, and adds new dates to the sample classes that have no teacher.

To make an admin or a teacher online, put the online `DATABASE_URL` alone in a file named `.env.online`, which git ignores, then run the command below. It shows the database and the account, and changes nothing until you add `--yes`. For a teacher, use `src/features/teach/set-owner.ts <house> <email>`. Delete the file afterwards. Don't use `vercel env pull` without a file name: it replaces `.env.local`, so your own computer would then change the real data.

```sh
pnpm exec tsx --env-file=.env.online src/features/admin/set-admin.ts you@example.com
```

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
- `src/features` – auth, account, home, search, workshops, houses, hand, teach, admin, photos, reviews, booking, payment, wallet, tickets and the demo notes, each with its own logic and components.
- `src/db` – schema, client and demo data.
- `src/styles` – copied unchanged from the design system. Replace these files to update it.
- `src/lib/planned-pages.ts` – screens that are designed but not built. They show a "coming soon" page.
- `docs/screenshots` – the pictures above. The accounts in them are made up.
- `messages` – all interface text. A test checks that both languages have the same keys.

## Decisions

- **Prices are whole satang**, so totals never have rounding errors.
- **Times are stored with a time zone** and always shown in Bangkok time.
- **The server repeats every form check**, because requests can skip the browser.
- **Seats can't be oversold.** Holding seats and confirming a payment lock the class first, and a test has 12 people race for 8 seats.
- **A payment is confirmed by asking Stripe**, from both the webhook and the page after paying. Doing it twice changes nothing.
- **Paying too late never loses money.** If the seats are gone, the payment is refunded automatically. `pnpm payments:retry-refunds` repeats refunds that failed and adds wallet money that Stripe's webhook missed. Online, this happens every day.
- **Booking closes two hours before a class** (`src/features/booking/cutoff.ts`).
- **Cancelling refunds what the page showed**, or nothing is cancelled. Before each refund the app asks Stripe what was already sent, so half is never sent twice.
- **A ticket is sent with a secret link** that works once. Only its hash is saved, and refunds still go to the person who paid.
- **Tests never reach Stripe.** The real Stripe library talks to a small stand-in server (`tests/fake-stripe`).
- **Login never says which part was wrong**, so it does not reveal who has an account. Sign up does say when an email is taken.
- **Unapproved classes are kept in their own table**, so they can't be found or booked by mistake.
- **A cancelled date closes first, then each booking is refunded on its own**, so stopping halfway loses nothing and nobody is refunded twice.
- **Added photos are made again from scratch**, which removes the place where a phone took them.
- **Changing the password logs out every other device**, in case someone else knew the old one.
