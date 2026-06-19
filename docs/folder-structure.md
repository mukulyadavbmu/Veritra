# Folder Structure

```text
.
├── apps
│   ├── backend
│   │   ├── prisma
│   │   │   └── schema.prisma
│   │   └── src
│   │       ├── config
│   │       ├── database
│   │       ├── errors
│   │       ├── middleware
│   │       ├── modules
│   │       │   ├── auth
│   │       │   ├── cases
│   │       │   └── health
│   │       ├── types
│   │       └── utils
│   └── frontend
│       └── src
│           ├── features
│           │   ├── auth
│           │   ├── cases
│           │   └── dashboard
│           └── shared
│               ├── api
│               ├── auth
│               ├── layout
│               └── routing
└── docs
```

## Backend Pattern

Each backend feature module should keep its HTTP, validation, business, and persistence layers separate:

```text
feature.routes.ts
feature.controller.ts
feature.schemas.ts
feature.service.ts
feature.repository.ts
```

Controllers should not call Prisma directly. Services should not know Express request/response objects.

## Frontend Pattern

Frontend code is split into:

- `features`: domain-specific screens and components
- `shared`: reusable API, auth, routing, layout, and UI foundation

Future modules should be added under `features` only when their phase starts.

