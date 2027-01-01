# Spend Intel

Spend Intel is a personal spending tracker web app. Upload a bank transaction CSV or a screenshot of a bank statement, and it sorts transactions into categories and shows spending charts.

For personal use, run locally. There is no hosted demo or release package yet.

## What it does

- Import transactions from CSV or a bank statement screenshot (Gemini vision).
- Auto-categorize merchants with editable rules and skip duplicate transactions.
- See spending by category, summary totals, recurring payments, and a searchable transaction table.
- Export the transaction table to CSV.

## Run locally

Requirements: Node.js 20.9+, PostgreSQL, and a Google Gemini API key.

1. Clone the repo and install dependencies:

   ```bash
   git clone https://github.com/joelhkbn/spend-intel.git
   cd spend-intel/client
   npm install
   ```

2. Create a PostgreSQL database, then apply the schema from the repo root:

   ```bash
   psql "$DATABASE_URL" -f schema.sql
   ```

3. Create `client/.env`:

   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/spend_intel"
   NEXTAUTH_SECRET="your-secret-here"
   NEXTAUTH_URL="http://localhost:3000"
   GEMINI_API_KEY="your-gemini-api-key"
   ```

4. Start the app:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

<details>
<summary>Project layout, demo login, and notes</summary>

- `client/` — Next.js 16 app (App Router, React 19, TypeScript, NextAuth, Chart.js, `pg`, Gemini via `@google/generative-ai`).
- `server/` — separate Express backend (JWT, `pg`, Gemini).
- `schema.sql` — PostgreSQL schema for users, categories, transactions, rules, recurring payments, and category memory.
- `client/seed_user.js` — creates a demo user (`demo@spendintel.com`) when `DATABASE_URL` is set. For local testing, sign-in accepts the password `password` for seeded/demo users.

Notes: duplicate transactions are skipped with a SHA-256 hash of the transaction data per user. Never commit your `.env` file or API keys.

</details>
