# Task Management System (Print Press EMS)

Multi-branch **task and employee management** web app for a printing press operation. Super Admins oversee all branches; branch Admins manage local teams and tasks; Employees work assigned jobs through a clear lifecycle.

Built with **Next.js 16**, **TypeScript**, **PostgreSQL**, **Prisma**, **Auth.js**, and **Redis/BullMQ** for background notifications.

---

## Features

- **Role-based access** — Super Admin, Branch Admin, Employee dashboards
- **Task lifecycle** — `PENDING → ACCEPTED → IN_PROGRESS → DONE` with edit history
- **Branch management** — create and edit branches (Super Admin)
- **Brand settings** — logo upload, colors, app name (Super Admin)
- **User profiles** — avatar, phone, job title, bio; view teammate profiles
- **Notifications** — Redis + BullMQ worker for midpoint deadline alerts
- **Optimized UI** — self-hosted fonts, Next.js Image, WebP uploads via Sharp

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js (App Router), React 19, Tailwind CSS 4 |
| Backend | Next.js Server Actions & API routes |
| Auth | Auth.js (NextAuth v5), JWT sessions |
| Database | PostgreSQL 16, Prisma ORM |
| Jobs | Redis 7, BullMQ |
| Images | Sharp (WebP resize on upload) |

---

## Prerequisites

- **Node.js** 20 or later
- **npm** (comes with Node)
- **Docker Desktop** (for PostgreSQL and Redis)

---

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/baynsolutions/task_manegement.git
cd task_manegement
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

Copy the example env file and adjust if needed:

```bash
cp .env.example .env
```

On Windows (PowerShell):

```powershell
Copy-Item .env.example .env
```

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (default uses Docker on port **5434**) |
| `REDIS_URL` | Redis URL for BullMQ worker |
| `AUTH_SECRET` | Random secret for Auth.js — generate with `openssl rand -base64 32` |
| `AUTH_URL` | App URL (default `http://localhost:3000`) |
| `NEXT_PUBLIC_APP_URL` | Public app URL (same as above for local dev) |

> **Important:** Never commit `.env`. It is listed in `.gitignore`. Only `.env.example` is tracked.

### 4. Start PostgreSQL and Redis

Make sure Docker Desktop is running, then:

```bash
npm run db:up
```

This starts:

- **PostgreSQL** on `127.0.0.1:5434` (host port 5434 avoids conflicts with a local Postgres on 5433)
- **Redis** on `127.0.0.1:6379`

### 5. Set up the database

```bash
npm run db:generate
npx prisma migrate deploy
npm run db:seed
```

For active schema development you can use `npm run db:migrate` instead of `migrate deploy`.

### 6. Run the application

**Terminal 1 — web app:**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (redirects to `/login`).

**Terminal 2 — notification worker (optional but recommended):**

```bash
npm run worker
```

---

## Demo accounts

All seeded users share the password **`password123`**.

| Role | Email |
| --- | --- |
| Super Admin | `super@printpress.local` |
| Branch Admin (Downtown) | `admin.downtown@printpress.local` |
| Branch Admin (Westside) | `admin.westside@printpress.local` |
| Employee (Downtown) | `operator.downtown@printpress.local` |
| Employee (Westside) | `designer.westside@printpress.local` |

---

## NPM scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run worker` | Start BullMQ notification worker |
| `npm run build` | Production build |
| `npm run start` | Run production server (after build) |
| `npm run lint` | Run ESLint |
| `npm run db:up` | Start Docker Postgres + Redis |
| `npm run db:down` | Stop Docker containers |
| `npm run db:migrate` | Prisma migrate (development) |
| `npm run db:seed` | Seed branches and demo users |
| `npm run db:generate` | Regenerate Prisma Client |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:validate` | Validate Prisma schema |

---

## Production build

```bash
npm run build
npm run start
```

Ensure `DATABASE_URL`, `REDIS_URL`, `AUTH_SECRET`, and `AUTH_URL` are set for your production environment. Run migrations before starting:

```bash
npx prisma migrate deploy
```

Uploaded files (logos, avatars) are stored under `public/uploads/` and are **not** committed to git. Back them up separately or use object storage in production.

---

## Project structure

```
├── docker-compose.yml       # Postgres + Redis
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations/
├── public/
│   └── uploads/             # Runtime uploads (gitignored)
├── src/
│   ├── app/                 # Next.js App Router pages
│   │   ├── login/
│   │   └── dashboard/
│   │       ├── super-admin/
│   │       ├── admin/
│   │       └── employee/
│   ├── components/
│   ├── lib/                 # Auth, Prisma, actions, uploads
│   ├── middleware.ts
│   └── worker.ts            # BullMQ worker
├── .env.example
└── .gitignore
```

---

## Troubleshooting

| Issue | Fix |
| --- | --- |
| Port 5433/5434 already in use | Change host port in `docker-compose.yml` and `DATABASE_URL` in `.env` |
| `Can't resolve 'dns'` in client | Server-only code must not be imported from Client Components |
| Docker engine not running | Start Docker Desktop and wait until it is healthy |
| Migrations fail | Ensure Postgres container is up: `docker compose ps` |

---

## License

Private project — Bayn Solutions / Messi Printing Press.
