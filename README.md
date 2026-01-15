# Homata

A comprehensive home and life management web application for tracking documents, finances, tasks, repairs, inventory, and more.

## Features

- **Dashboard** - Overview of balances, upcoming reminders, and recent tasks
- **Bank Accounts** - Track accounts with masked numbers (last 4 digits only)
- **Cards** - Manage cards with expiry tracking (no PIN/CCV stored)
- **Documents** - Upload, categorize, tag, and search files
- **Tasks** - One-off, seasonal, recurring, and life-event tasks
- **Repairs** - Track home repairs with costs and contractor info
- **Properties** - Real estate management with tax declarations (Danove priznanie)
- **Inventory** - Track owned items with warranty alerts
- **Persons** - Household members with life events
- **Reminders** - Payment due dates, expiry alerts, appointments

## Tech Stack

- **Framework**: Next.js 14+ with App Router, TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Auth**: NextAuth.js (credentials + OAuth-ready)
- **UI**: Tailwind CSS + shadcn/ui
- **i18n**: next-intl (English/Slovak)
- **File Storage**: Local filesystem (S3-ready abstraction)

## Prerequisites

- Node.js 18+
- PostgreSQL 14+

## Setup

1. **Clone and install dependencies**

```bash
git clone <repo-url>
cd homata
npm install
```

2. **Configure environment**

```bash
cp .env.example .env
# Edit .env with your database credentials
```

3. **Start PostgreSQL**

```bash
docker compose up -d
```

4. **Run database migrations**

```bash
npx prisma migrate dev --name init
```

5. **Generate Prisma client**

```bash
npx prisma generate
```

## Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Build

```bash
npm run build
npm start
```

## Database Commands

```bash
# Open Prisma Studio (database GUI)
npx prisma studio

# Reset database
npx prisma migrate reset

# Create new migration
npx prisma migrate dev --name <migration-name>
```

## Project Structure

```
homata/
├── prisma/
│   └── schema.prisma       # Database schema
├── messages/
│   ├── en.json             # English translations
│   └── sk.json             # Slovak translations
├── src/
│   ├── app/
│   │   ├── (auth)/         # Login, Register
│   │   ├── (dashboard)/    # Main app pages
│   │   └── api/            # API routes
│   ├── components/
│   │   ├── ui/             # shadcn components
│   │   ├── layout/         # Sidebar, Header
│   │   └── shared/         # Language toggle, etc.
│   └── lib/
│       ├── auth.ts         # NextAuth config
│       ├── prisma.ts       # Database client
│       └── storage/        # File storage abstraction
└── uploads/                # Local file storage
```

## License

Private
