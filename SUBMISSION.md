# Assessment Submission

## Live Product

[PLACEHOLDER — add deployed URL after deployment]

## Demo Accounts

Use the in-app demo login (no passwords):

| Name | Email |
|------|--------|
| Alice Johnson | alice@example.com |
| Bob Smith | bob@example.com |
| Sarah Khan | sarah@example.com |

This is intentional **demo authentication** for reviewing ownership and sharing.

## Source Code

Repository/source location:

[PLACEHOLDER]

## Documentation

- [README.md](README.md) — setup, features, reviewer quick start  
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — system design  
- [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md) — AI-assisted development notes  

## Walkthrough

[PLACEHOLDER — add short video URL after recording]

Suggested walkthrough path is also documented as **Reviewer Quick Start** in the README (~2–3 minutes).

## Core Features

| Feature | Status |
|---------|--------|
| Document creation | Complete |
| Document rename | Complete |
| Rich-text editing | Complete |
| Persistence (TipTap JSON) | Complete |
| Autosave | Complete |
| Sharing | Complete |
| Server-side authorization | Complete |
| TXT/Markdown import | Complete |
| Demo authentication | Complete |

## Supported Import Formats

- TXT (`.txt`)  
- Markdown (`.md`, `.markdown`)  

Maximum size: **1 MB**.

Original upload is **not** stored; content becomes a normal owned document.

## Known Limitations

- Demo auth only (no OAuth / credentials system)  
- No real-time multiplayer collaboration  
- No comments, suggestions, or version history  
- Basic Markdown import (not full CommonMark)  
- No DOCX or PDF import  
- SQLite + native `better-sqlite3` requires a suitable Node host and **persistent** database storage  

## Verification

Run locally after `npm install`, `.env` from `.env.example`, and `npm run db:setup`:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Expected at submission:

| Check | Status |
|-------|--------|
| `npm test` | PASS |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `npm run build` | PASS |
