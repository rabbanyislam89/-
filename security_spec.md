# Security Specification — Easysolve Storefront & Admin

## 1. Data Invariants
1. Only an authenticated, email-verified Admin (`rabbanyislam89@gmail.com` or UID in `/admins`) may create, update, delete, or read unpublished `/apps/{appId}` documents.
2. Public visitors may only read `/apps` documents where `published == true`.
3. `launchUrl` and `screenshotUrl` must never allow `javascript:` or `data:` schemes (`^https?://.+`).
4. `/appClicks/{clickId}` is write-only for public visitors (only referencing an existing published `appId` with server `request.time`) and readable only by Admins.
5. `/settings/storefront` is publicly readable (`get` only, no `list`) and writable only by Admins.
6. All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## 2. Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated `create` on `/apps/app1` -> DENIED (`isAdmin()` false).
2. Signed-in non-admin (`user@example.com`) `create` or `update` on `/apps/app1` -> DENIED.
3. Unverified admin email (`email_verified: false`) `create` on `/apps/app1` -> DENIED.
4. Admin `create` on `/apps/app1` with extra ghost field `isVerified: true` -> DENIED (`hasOnly`).
5. Admin `create` on `/apps/app1` with `launchUrl: "javascript:alert(1)"` -> DENIED (`matches('^https?://.+')`).
6. Admin `create` on `/apps/app1` with `ownerId` spoofed to another UID -> DENIED (`ownerId == request.auth.uid`).
7. Admin `create` on `/apps/bad..id` (invalid ID characters) -> DENIED (`isValidId`).
8. Public visitor `list` on `/apps` without `published == true` filter -> DENIED (`existing().published == true`).
9. Public visitor `get` on an unpublished `/apps/hidden1` -> DENIED.
10. Public visitor `create` on `/appClicks/c1` referencing nonexistent `appId` -> DENIED (`exists(...)`).
11. Public visitor `list` or `get` on `/appClicks` -> DENIED (`isAdmin()`).
12. Signed-in non-admin `create` on `/admins/uid1` -> DENIED (`allow write: if false`).
