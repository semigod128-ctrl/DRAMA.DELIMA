# DRAMA.DELIMA Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read or mutated by the authenticated owner (`request.auth.uid == userId`), with `list` disabled to prevent user enumeration.
2. All writes require verified email identity (`request.auth.token.email_verified == true`).
3. A `WatchlistItem` at `/users/{userId}/watchlist/{dramaId}` cannot be read, created, updated, or deleted unless the parent `/users/{userId}` profile document exists (Master Gate).
4. `ownerId` and `dramaId` must match the path variables `{userId}` and `{dramaId}` and remain immutable after creation.
5. `createdAt` is strictly validated against `request.time` on create and immutable on update; `updatedAt` is strictly validated against `request.time` on both create and update.
6. All strings, arrays, numbers, and document IDs are strictly bounded to prevent resource exhaustion and shadow-field injection.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Reading `/users/alice` or creating `/users/alice/watchlist/humsafar` with `auth == null`.
2. **Cross-User Profile Read (PII Isolation)**: Authenticated user `bob` calling `get` on `/users/alice`.
3. **User Enumeration**: Authenticated user calling `list` on `/users`.
4. **Unverified Email Write**: Signed-in user with `email_verified: false` attempting to create `/users/alice`.
5. **Shadow Field Injection on Create**: Creating `/users/alice` with extra ghost field `isAdmin: true`.
6. **Shadow Update / Privilege Escalation**: Updating `/users/alice` with extra key `role: "editor"`.
7. **Orphaned Subcollection Write (Master Gate Bypass)**: Creating `/users/alice/watchlist/humsafar` when `/users/alice` does not exist.
8. **Identity Spoofing**: Creating `/users/alice/watchlist/humsafar` with `ownerId: "bob"`.
9. **ID Poisoning**: Creating `/users/alice/watchlist/invalid$id%with*chars` or >128 char document ID.
10. **Immutable Field Tampering**: Updating `dramaId`, `ownerId`, or `createdAt` on an existing watchlist document.
11. **Value Poisoning**: Updating `watchStatus` to `"hacked"`, `userRating` to `99`, or `notes` to a 600-character string.
12. **Client Timestamp Forgery**: Creating or updating a document with a backdated `createdAt`/`updatedAt` instead of `serverTimestamp()`.
