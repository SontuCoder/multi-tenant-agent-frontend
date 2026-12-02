# Multi-Tenant AI Platform — Auth Frontend

Minimal Next.js App Router + TypeScript frontend containing only the authentication and tenant-selection foundation.

## Included routes

- `/login` — email/password login.
- `/select-tenant` — list memberships returned by `GET /api/accounts/me`, then activate a tenant.
- `/dashboard` — authenticated landing page showing the user and active tenant.
- `/` — redirects according to authentication and tenant state.

## Run locally

```bash
npm install
cp .env.example .env.local
# Set NEXT_PUBLIC_API_BASE_URL to your FastAPI origin
npm run dev
```

Open http://localhost:3000.

## Backend API contract

### 1. Login

`POST /api/auth/login`

```json
{ "email": "user@example.com", "password": "secret" }
```

Expected response:

```json
{ "access_token": "...", "token_type": "bearer", "expires_in": 1800 }
```

### 2. Current user and tenant memberships

`GET /api/accounts/me`

Header: `Authorization: Bearer <access_token>`

Expected response:

```json
{
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "full_name": "Example User"
  },
  "tenants": [
    { "id": "tenant-id", "name": "Acme Inc.", "role": "Admin" }
  ],
  "active_tenant_id": null
}
```

### 3. Activate tenant (required backend contract)

`POST /api/auth/select-tenant`

Header: `Authorization: Bearer <user-level-access-token>`

Body:

```json
{ "tenant_id": "tenant-id" }
```

Expected response:

```json
{ "access_token": "tenant-scoped-jwt", "token_type": "bearer", "expires_in": 1800 }
```

The backend must verify that the authenticated user is a member of the requested tenant and issue a JWT containing the selected `tenant_id`. The frontend does not treat a client-supplied tenant ID as authorization. The tenant-scoped token is then used for `/api/accounts/me` and subsequent protected requests.

## Redirect behavior

- Unauthenticated users visiting `/select-tenant` or `/dashboard` are redirected to `/login`.
- Authenticated users visiting `/login` are redirected to `/select-tenant` unless an active tenant is already selected, in which case they go to `/dashboard`.
- Authenticated users without an active tenant cannot access `/dashboard`.
- The dashboard can be used as the authenticated landing page for later modules.

## State management

`AuthProvider` is the single source of truth for the user, tenant memberships, active tenant, access token and authentication status. Pages consume it through `useAuth()`; do not duplicate auth state in individual pages.

## Important security note

This starter stores bearer tokens in `localStorage` to match the current FastAPI bearer-token contract and keep the client implementation straightforward. For production, prefer a Backend-for-Frontend (BFF) with `HttpOnly`, `Secure`, `SameSite` cookies so JavaScript cannot read the tokens. Keep tenant membership validation and tenant-scoped JWT issuance on the backend.

## Deliberately excluded

No registration, document upload, project management, RAG, agent chat, component library, database, or unrelated starter/demo files are included. Those should be added when their development phase begins.
