# AI Workflow

## Tools Used

- **Cursor** (Composer agent) as the primary pair-programming environment for this assessment codebase  
- Browser-facing Next.js / Prisma documentation consulted when tooling versions (e.g. Prisma 7 adapters) differed from older patterns  

No separate autonomous cloud agent deployment was used for shipping product code outside this IDE workflow.

## Where AI Helped

Concrete contribution areas during development:

- Empty-repo inspection and greenfield Next.js / TypeScript / Tailwind scaffold  
- Prisma schema, migration, seed, and SQLite + better-sqlite3 client singleton  
- Demo auth (cookie session, login UI, route protection)  
- Document CRUD services and dashboard  
- TipTap editor shell, toolbar, debounced autosave, content PATCH  
- Sharing APIs + share dialog UI  
- TXT/Markdown import conversion and `/api/documents/import`  
- Focused automated tests (import validation, permissions, authorization, content safety)  
- Final QA pass adjustments and assessment documentation drafts  

## Where Human Judgment Was Required

These decisions were evaluation and product-judgment calls, not “whatever the model invented”:

- **TXT/Markdown only** for import (reject DOCX/PDF) to keep parsing honest under a timebox  
- **SQLite + better-sqlite3** instead of hosted Postgres for self-contained assessment review  
- **Demo-user session cookie** instead of OAuth/OIDC  
- Sharing limited to **seeded users** in the UI, with share management **owner-only**  
- Explicit refusal of **real-time collaboration**, comments, versions, public links  
- Authorization model: shared users may **edit content** but not rename or manage shares  
- Prefer **404** for unrelated document access to avoid advertising existence  
- Stop feature work after import + QA; documentation phase is readiness, not expansion  

## AI Output That Was Changed or Rejected

Real cases from this project:

1. **create-next-app naming** — scaffolding into a folder named with capital letters failed npm naming rules; work was created under a temporary valid name and moved to the workspace root.  
2. **Prisma 7** — the installer defaulted to generated client paths and required a **driver adapter**; classic “`new PrismaClient()` without adapter” assumptions were incorrect and were reworked.  
3. **Content size limit** — an early **512KB** TipTap JSON cap could reject valid ~1MB imports after conversion; the audit raised the ceiling relative to import max size.  
4. **API body handling** — create-document and demo-switch handlers initially ignored extra fields (risk of silent `ownerId` noise); validation was tightened to reject unexpected keys.  
5. **Out-of-scope suggestions** — collaboration sockets, DOCX, folders, enterprise RBAC, and “fake complete” UI surfaces were **not** implemented despite feature-creep pressure in long prompts.  
6. **Temporary probe/list scripts** under `scripts/` were used for local verification and **removed** rather than left in the tree.  
7. **Prisma init agent skill folders** (`.agents`, `.claude`, `.windsurf`, `skills-lock.json`) appeared from tooling; they were **deleted** as non-product noise for submission.  
8. **React lint rules** forced redesigns of “load shares on open” (setState-in-effect) rather than leaving linter-failing patterns.  

## Verification

AI-assisted code was checked with:

| Check | Status (at documentation time) |
|-------|--------------------------------|
| `npm test` | PASS (focused suite) |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| Manual flows | Login, create, edit, autosave, share, shared edit, unshare, import |
| Authorization cases | Owner / shared / unrelated matrix |
| Import | Extension/size rejection + conversion |
| Content safety | No `dangerouslySetInnerHTML` path; TipTap JSON model |

## Principle

AI accelerated implementation and review, but architecture, scope, security decisions, and acceptance criteria were manually evaluated.
