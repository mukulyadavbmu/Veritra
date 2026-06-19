# Veritra

**Veritra: One Platform. Every Investigation.**

Phase 0 establishes the production foundation for a case-centric law-enforcement investigation platform. Every investigation is anchored to a unique Case ID such as `CASE-2026-000123`.

This repository currently contains foundation architecture only:

- `apps/backend`: Node.js, TypeScript, Express, PostgreSQL, Prisma
- `apps/frontend`: React, TypeScript, Vite, TailwindCSS
- `docs`: architecture, schema, API, security, and roadmap documentation

Future modules such as FIR intake, evidence vault, victim portal, intelligence hub, and reporting are intentionally not implemented in Phase 0.

## Setup

```bash
npm install
cp apps/backend/.env.example apps/backend/.env
npm run prisma:generate
npm run dev:backend
npm run dev:frontend
```

