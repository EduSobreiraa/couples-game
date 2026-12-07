# 02: Create and access an account

**What to build:** A person can register with email and password and sign in to the Brazilian Portuguese app.

**Blocked by:** 01: Start the deployed app

**Category:** enhancement

**Status:** ready-for-agent

**Implementation:** complete

- [x] A user can register, sign in, and sign out.
- [x] Authenticated access persists across visits.
- [x] Private app pages and API operations require authentication.
- [x] Tests cover successful and rejected account access through public interfaces.

## Comments

The account flow was implemented alongside the initial app: Django validates passwords and issues an API token; React stores the token locally so a signed-in session survives a page reload, and sign-out revokes the token. Without a token, React renders the sign-in and registration forms. The API denies private operations without authentication.

On 2026-12-06, all seven `core` API tests passed locally, including successful registration, rejected sign-in, sign-out, and unauthorized access after sign-out. The live app showed the Portuguese account forms, and an unauthenticated request to `/api/couple/` returned HTTP 401. Token persistence was checked in the React code; a live browser reload with a signed-in account was not tested. No test accounts were created in the production database.
