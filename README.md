# Collaborative Document Editor

Lightweight multi-user document product inspired by Google Docs — intentionally scoped for a full-stack assessment. Reviewers can sign in as demo users, create and edit rich-text documents, share them, and import TXT/Markdown content.

## Features

- Document creation
- Document rename (owners)
- Rich-text editing (TipTap)
- Debounced autosave
- Document persistence (TipTap JSON in SQLite)
- Document sharing between demo users
- Shared-user content editing
- TXT / Markdown import into new editable documents
- Demo authentication (HTTP-only session cookie; no OAuth)

## Tech Stack

- **Next.js** 16 (App Router)
- **React** 19
- **TypeScript**
- **Tailwind CSS** v4
- **Prisma** 7 + **SQLite** via **better-sqlite3** adapter
- **TipTap** (StarterKit, Underline, Placeholder)
- **Node.js test runner** via `tsx --test`

## Demo Accounts

Intentional **demo authentication** (not production OAuth). Sign in by selecting a user:

| Name | Email |
|------|--------|
| Alice Johnson | alice@example.com |
| Bob Smith | bob@example.com |
| Sarah Khan | sarah@example.com |

The server issues an HTTP-only cookie containing only the user id and resolves the person from the database on every request. Client-provided user ids, roles, or owner ids are not trusted for authorization.

## Local Setup

```bash
git clone <repository-url>
cd AI-product-accessment   # or your local folder name
npm install
```

Create environment file:

```bash
# macOS / Linux
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

Initialize database and seed demo users:

```bash
npm run db:setup
```

Start development:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | SQLite connection URL, e.g. `file:./prisma/dev.db` |
| `SESSION_COOKIE_NAME` | No | Demo session cookie name (default `demo_user_id`) |

Example (safe placeholders — same as `.env.example`):

```env
DATABASE_URL="file:./prisma/dev.db"
SESSION_COOKIE_NAME="demo_user_id"
```

### SQLite deployment note

SQLite is intentional for this assessment. **better-sqlite3** is a native Node dependency (build toolchain required on the host). The database file must live on **persistent** storage for durable production data — ephemeral filesystems lose documents on restart.

**Vercel caveat:** Vercel’s serverless filesystem is read-only except `/tmp`. This app automatically uses `file:/tmp/ajaia-docs.db` when `VERCEL=1`, creates the file, applies schema, and seeds Alice/Bob/Sarah on cold start. That unblocks demos, but **data is not durable** across isolates/redeploys (expected for SQLite on serverless). Prefer a long-running Node host with a volume (Railway, Render, Fly) for a stable submitted deployment.

For Vercel project env vars, still set:

```env
DATABASE_URL="file:./prisma/dev.db"
```

(The runtime overrides the path to `/tmp` on Vercel; the var remains required for local config parity.)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm start` | Production server (`next start`) after build |
| `npm run build` | `prisma generate` + production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Focused unit/integration tests |
| `npm run db:setup` | Migrate + seed demo users |
| `npm run db:seed` | Seed only |

## Running tests

```bash
npm test
```

## Validation

```bash
npm run typecheck
npm run lint
npm run build
```

## Reviewer Quick Start

About 2–3 minutes:

1. Login as **Alice**.
2. Create **Team Plan**.
3. Add rich text (headings, bold, lists).
4. Share with **Bob**.
5. Switch to **Bob**.
6. Open *Team Plan* under **Shared With Me**.
7. Edit content; wait for **Saved**.
8. Switch back to **Alice** and confirm Bob’s changes.
9. Import a **Markdown** (or TXT) file.
10. Edit the imported document normally.

## File Import

**Supported**

- TXT (`.txt`)
- Markdown (`.md`, `.markdown`)

**Maximum size:** 1 MB

Uploaded files are **converted into new editable documents**. Original files are **not** permanently stored.

**Not supported:** DOCX, PDF, images, cloud drives.

## Sharing

- Each document has exactly one **owner**.
- Owners can share with other demo users and remove access.
- **Shared** users can open and **edit content**.
- Shared users **cannot** rename the document or manage sharing.
- Unrelated users cannot open the document (API returns **404** so existence is not leaked where applicable).

## Architecture (short)

```
Browser → Next.js App Router → Route Handlers → lib services → Prisma → SQLite
```

- Auth: HTTP-only demo session cookie → user id → DB lookup.
- Documents: TipTap **JSON** is the persisted content representation (not HTML).
- Authorization: server-side role resolution (owner / shared / none).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for more detail.

## Security / Authorization

- Server-side checks on every document and share API.
- `ownerId` always comes from the authenticated session, never the client body.
- Share and rename require ownership; content edit allows owner **or** shared users.
- Import validates extension, size, and rejects unsupported types.
- Editor/import paths do not use raw HTML injection helpers; content is TipTap structured data.

This is **assessment-grade** demo security, not enterprise auth.

## Known Limitations

- Demo authentication (no OAuth / passwords / MFA)
- No real-time collaboration / multiplayer cursors
- No comments, suggestions, or version history
- Markdown import is a **basic** subset (not full CommonMark)
- No DOCX or PDF
- SQLite + native **better-sqlite3** (persistent volume required in production-like hosts)

## Assessment Scope / Tradeoffs

Built within a **4–6 hour** product-assessment timebox. Priority order:

1. Reliable document editing  
2. Persistence  
3. Sharing  
4. Authorization  
5. File import  

Deliberately deferred: real-time collaboration, advanced RBAC, enterprise identity, document history, and DOCX/PDF.

## Documentation

| Doc | Purpose |
|-----|---------|
| [README.md](README.md) | How to run and review |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design |
| [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md) | AI-assisted development notes |
| [SUBMISSION.md](SUBMISSION.md) | Reviewer submission index |
