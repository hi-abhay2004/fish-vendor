# Fish Vendor App

Admin-only mobile web app for a fish distributor to track vendor sales, inventory, payments, and credit.

## Stack

- Next.js (App Router) + Tailwind CSS
- Prisma 6 + Supabase Postgres
- Images (fish photos, UPI QR) uploaded to Supabase Storage (bucket `uploads`, public)
- PDFs (invoices, statements, reports) generated client-side with jsPDF

## Setup

1. Create a Supabase project (pick a region close to your users — region can't be changed later).
2. Create a public Storage bucket named `uploads`.
3. Copy `.env.example` to `.env` and fill in:
   - `DATABASE_URL` — Transaction pooler connection string (port 6543), `?pgbouncer=true&connection_limit=10` appended
   - `DIRECT_URL` — Direct connection string (port 5432), used only for migrations
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Settings → API
   - `SUPABASE_SERVICE_ROLE_KEY` — Settings → API → service_role (server-only, never exposed to the browser)
4. Update the Storage hostname in `next.config.ts` (`images.remotePatterns`) to match your project.

```bash
npm install
npx prisma migrate dev   # creates tables in Supabase
npm run db:seed          # one-time: loads 13 common fish with seed photos + starting prices
npm run dev
```

Open http://localhost:3000 on your phone or browser (resize to mobile width to see the real layout).

## Features

- **Dashboard** (`/`) — today's sales, credit outstanding, low-stock + payment-due reminders, pending payments
- **New Sale** (`/sale/new`) — tap vendor → tap fish + quantity → auto-calculated total → paid now (cash/UPI) → rest becomes credit with a due date → redirects to the invoice
- **Inventory** (`/inventory`) — fish catalog with photo, price, category (Sea/River/Prawns & Crab), stock on hand, low-stock alerts
- **Vendors** (`/vendors`) — vendor list, search, Pending/Cleared filter, opening balance for pre-existing dues
- **Vendor Statement** (`/vendors/[id]`) — running ledger (opening balance + chronological entries + running balance), payment reminders, Share Statement, per-sale invoices
- **Invoice** (`/sale/[id]/invoice`) — itemized, Paid/Part paid/Unpaid status, Download PDF, Share on WhatsApp, UPI QR/ID attached automatically
- **Payments** (`/payments`) — Received/Pending tabs, month total, Collect via UPI, recent payments feed
- **All Vendors Statement** (`/vendors/statement`) — pending rollup across every vendor, Download All (PDF)
- **Reports** (`/reports`) — Today/Week/Month totals, best-selling fish, Download Report (PDF)
- **Calendar** (`/calendar`) — month view with credit due-date dots, payment due list
- **Settings** (`/settings`, gear icon on Dashboard) — shop name, UPI ID, UPI QR code

## Notes

- Prices in seed data are approximate Indian wholesale rates — edit them from Inventory any time.
- Profit/cost-price tracking is intentionally out of scope (total sales only).
- No login/auth — single-admin use only, not designed for multiple concurrent admins.
- Deploy target: Vercel (set the same env vars there) wrapped as an APK via PWABuilder.
