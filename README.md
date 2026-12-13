# Full-Stack Expense Tracker

A Next.js app for tracking personal expenses, with login, budgets, analytics and CSV/PDF export. The API runs inside Next.js and data is stored in MongoDB, so the whole app deploys to Vercel as one project.

## Features

- **Authentication**: Session-based login/register system
- **Expense Management**: Add, view, and delete expenses
- **Categories**: Organize expenses by category
- **Statistics**: View total expenses, monthly totals, and averages
- **Responsive Design**: Works on desktop and mobile devices
- **Real-time Updates**: Instant UI updates when adding/deleting expenses

## Tech Stack

- **Next.js 14** (App Router) + **React 18** + **TypeScript**
- **Tailwind CSS**, **shadcn/ui**, **Recharts**
- **API**: Next.js route handlers in `app/api/*`
- **Database**: MongoDB (Atlas free tier works)
- **Auth**: bcrypt-hashed passwords, signed JWT in an httpOnly cookie

## Setup

1. Create a free MongoDB Atlas cluster and copy its connection string.
2. Copy `.env.example` to `.env.local` and fill in `MONGODB_URI` and `AUTH_SECRET` (`openssl rand -base64 48`).
3. Install and run:

```bash
npm install
npm run dev   # http://localhost:3000
```

## Deploy on Vercel

Import the repo, add `MONGODB_URI`, `AUTH_SECRET` (and optionally `MONGODB_DB`) as environment variables, and deploy. In Atlas, allow network access from anywhere (0.0.0.0/0) because Vercel IPs change.

## Importing data from the old JSON version

```bash
MONGODB_URI=... node scripts/import-legacy-data.mjs path/to/old/server/data
```

Passwords are hashed during the import. It is safe to run twice.
