# Architecture

## Product Slice

Ajaia Docs is a **lightweight collaborative document editor** assessment product. It covers one end-to-end vertical:

**demo login → documents dashboard → create/edit with TipTap + autosave → share with another user → switch user → open shared document → edit → import TXT/Markdown**

Out of scope (intentional): real-time multiplayer, comments, version history, OAuth, DOCX/PDF, public links, advanced RBAC.

## Architecture Overview

```
Browser
  ↓
Next.js App Router (pages + client components)
  ↓
Route Handlers (app/api/**)
  ↓
Domain / service layer (lib/documents, lib/auth, lib/permissions)
  ↓
Prisma Client (generated under lib/generated/prisma)
  ↓
SQLite (via better-sqlite3 adapter)
```

Layout convention:

- `app/` — routes and API handlers  
- `components/` — UI (documents, editor, sharing, auth)  
- `lib/` — auth, db, documents, permissions, validation, errors  
- `prisma/` — schema, migrations, seed  
- `tests/` — focused automated checks  

## Authentication

Demo authentication only:

1. User picks a seeded demo account on `/login`.  
2. `POST /api/auth/switch` validates the id against the **User** table.  
3. Server sets an **HTTP-only** cookie (`demo_user_id` by default): `SameSite=Lax`, `path=/`, `Secure` in production, max-age ~7 days.  
4. `getCurrentUser()` / `requireCurrentUser()` read the cookie, then **load the user from the database**.  

Missing, malformed, or deleted user ids are treated as unauthenticated.  

**Nothing security-sensitive is trusted from the client** (no localStorage identity, no client `ownerId`, no client role).

## Document Model

```
User
 ├── owns Document[]
 └── DocumentShare[] (received)

Document
 ├── owner User
 └── shares DocumentShare[]

DocumentShare  UNIQUE(documentId, userId)
```

`Document.content` is **TipTap JSON** (`type: "doc", content: [...]`), not HTML.

## Authorization

Resolved server-side via `getDocumentAccess` / `requireDocumentAccess`:

| Role | Permissions |
|------|-------------|
| **Owner** | read, edit content, rename, share, view/manage shares |
| **Shared** | read, edit content |
| **None** | denied |

- Unrelated users typically receive **404** on document access so existence is not advertised.  
- Known access with insufficient permission (e.g. shared user tries rename) returns **403**.  
- UI hides/disable share/rename for shared users for UX only; APIs enforce the rules.

## Autosave

Document editor:

1. TipTap `onUpdate` marks content dirty.  
2. **~750ms** debounce schedules a save.  
3. `PATCH /api/documents/[id]` with `{ content }` (TipTap JSON), validated server-side.  
4. Save version counters + `AbortController` reduce race conditions so older responses do not win.  
5. Back navigation and tab hide attempt to flush pending saves.  
6. Failures show **Save failed** without discarding local editor state.

## File Import

```
TXT / Markdown upload
  → extension + size validation (≤ 1 MB)
  → text read (file not stored)
  → convert to TipTap JSON
  → create Document (owner = session user)
  → open /documents/[id]
```

Supported: `.txt`, `.md`, `.markdown`. Not supported: DOCX, PDF.

## Error Handling

- Structured `AppError` codes map to HTTP statuses.  
- API JSON shape: `{ error: { code, message } }`.  
- Prisma/stack traces are not returned to clients.  
- Unexpected body fields are rejected on sensitive routes.

## Deployment Decision

**SQLite + better-sqlite3** fits the assessment timebox and demo isolation for **local** runs.

Requirements for a durable demo deploy:

1. Node runtime able to load native **better-sqlite3** (local / VM), **or** Turso libSQL over HTTP on serverless.  
2. **Shared** database visible to every instance — **not** an ephemeral per-request file.  
3. Seed demo users + `npm run build` + `npm start` (or Vercel deploy).  
4. `NODE_ENV=production` so the session cookie is **Secure**.

**Vercel:** file SQLite under `/tmp` is isolate-local. Creating a document on one isolate and opening it on another yields a product **404** (authorization `NOT_FOUND`). Production on Vercel must set **`TURSO_DATABASE_URL`** + **`TURSO_AUTH_TOKEN`** so all functions share one libSQL database (schema still SQLite-compatible; no Postgres migration).

No full PostgreSQL migration for this submission — schema remains SQLite-shaped.

## Tradeoffs

Intentionally **not** built: OAuth, real-time CRDT/WebSocket collab, comments, version history, advanced roles, org workspaces, DOCX/PDF pipelines, object storage for originals.

The 4–6 hour scope prioritizes a **working product slice** with clear authorization and persistence over feature breadth.
