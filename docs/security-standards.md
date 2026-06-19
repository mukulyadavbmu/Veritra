# Security Standards

## Roles

Supported roles:

- `ADMIN`
- `SHO`
- `INVESTIGATING_OFFICER`
- `CRIME_SCENE_OFFICER`
- `FORENSIC_OFFICER`
- `VICTIM_WITNESS`

## Permission Model

Permissions are explicit strings stored on roles and included in JWT access tokens:

- `users:read`
- `users:manage`
- `cases:read`
- `cases:manage`
- `cases:assign`
- `audit:read`
- `timeline:read`
- `timeline:write`

Role defaults live in `apps/backend/src/config/permissions.ts`.

## Token Policy

- Access tokens should be short-lived.
- Refresh tokens should be longer-lived and rotated in a future hardening pass.
- JWT secrets must be at least 32 characters.
- Tokens must never be logged.

## Audit Policy

Audit logs must record:

- Action type
- Acting user
- Target entity
- Target identifier
- Optional case reference
- Timestamp
- Metadata
- IP address and user agent when available

## Data Access Rules

- Admin can access all administrative surfaces.
- SHO can supervise station-level case operations.
- Investigating officers can access assigned cases and timeline actions.
- Crime scene and forensic officers can access assigned case records needed for their role.
- Victim/Witness access must be strictly limited to approved portal views.

Fine-grained case assignment checks should be added before Phase 1 production use.

## Baseline Controls

Implemented in Phase 0:

- Helmet HTTP security headers
- CORS origin configuration
- JWT access authentication middleware
- Permission authorization middleware
- Password hashing comparison with bcrypt
- Request validation with Zod
- Structured logging with secret redaction

Required before production:

- Refresh token persistence and rotation
- Account lockout and rate limiting
- MFA for privileged roles
- Field-level access review
- Database backups
- Security monitoring

