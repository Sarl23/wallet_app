# Wallet App

A web app to create custom loyalty cards with recurring rewards that customers can add to Apple Wallet or Google Wallet.

## Features (MVP)

- Email and password authentication with Supabase Auth.
- Two roles, `admin` and `customer`, enforced with Postgres Row Level Security.
- Admin dashboard with the number of registered users, customers, card designs and issued cards.
- Admins create custom cards: business name, reward, stamps required and colors, with a live preview.
- Customers claim a card and add it to Apple Wallet (`.pkpass`) or Google Wallet (save link).

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Server Actions) with React 19 and TypeScript
- [Tailwind CSS 4](https://tailwindcss.com)
- [Supabase](https://supabase.com) (Auth and Postgres)
- [passkit-generator](https://github.com/alexandercerutti/passkit-generator) for Apple Wallet passes
- [jose](https://github.com/panva/jose) to sign Google Wallet save links

## Getting started

Requirements: Node.js 22+ and a Supabase project (or Docker to run Supabase locally).

```bash
npm install
cp .env.example .env.local   # then fill in the Supabase values
npm run dev
```

Open http://localhost:3000.

### Database

The schema lives in `supabase/migrations`. Apply it with one of:

- **Hosted project:** `npx supabase link --project-ref <ref>` then `npx supabase db push`, or paste the migration file into the Supabase SQL editor.
- **Local stack:** `npm run db:start` (needs Docker). It prints the local API URL and publishable key for `.env.local`.

### Creating the first admin

Every new account is a `customer`. Roles cannot be changed from the app, so promote an admin from the Supabase SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

### Wallet credentials

Both wallets are optional. Until they are configured, the corresponding button is shown as unavailable.

| Wallet | What you need                                                                                            | Variables         |
| ------ | -------------------------------------------------------------------------------------------------------- | ----------------- |
| Apple  | Apple Developer account, a Pass Type ID, its signing certificate and key, and the Apple WWDR certificate | `APPLE_*`         |
| Google | Google Wallet issuer account and a Google Cloud service account authorized on that issuer                | `GOOGLE_WALLET_*` |

Apple certificates are PEM files stored as single-line base64:

```bash
base64 -w0 signerCert.pem
```

## Project structure

```
src/
  app/
    actions/        Server Actions (auth, cards)
    admin/          Admin dashboard and card creation
    dashboard/      Customer cards
    api/wallet/     Apple and Google Wallet endpoints
    auth/confirm/   Email confirmation callback
  components/       UI components
  lib/
    supabase/       Supabase server client
    wallet/         Pass builders for Apple and Google
  proxy.ts          Session refresh and route protection
supabase/
  migrations/       Database schema and RLS policies
```

## Scripts

| Script              | Description                        |
| ------------------- | ---------------------------------- |
| `npm run dev`       | Start the development server       |
| `npm run build`     | Build for production               |
| `npm run lint`      | Run ESLint                         |
| `npm run typecheck` | Generate route types and run `tsc` |
| `npm run format`    | Format the code with Prettier      |
| `npm run db:start`  | Start the local Supabase stack     |

## Branching and commits

- `master`: production.
- `dev`: integration branch. Feature branches are opened against `dev`, and `dev` is merged into `master` for releases.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org) and are checked by commitlint in a Git hook.

## Roadmap

- Stamp and redeem rewards by scanning the card QR code.
- Push updates to passes already saved in a wallet.
- Card logo upload.
