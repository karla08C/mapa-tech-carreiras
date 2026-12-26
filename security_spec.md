# Security Specification — Mapa Tech (Firestore Rules)

## 1. Data Invariants
1. **Default Deny**: All unmatched paths are denied for read and write.
2. **Verified Identity Only**: Every user profile and assessment read/write requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Strict PII Isolation**: `/users/{userId}` holds `email` (PII). No user can `get` or `list` another user's document; `list` on `/users` is completely forbidden.
4. **Master Gate Relational Sync**: Every subcollection operation under `/users/{userId}/assessments/{assessmentId}` requires the parent `/users/{userId}` document to exist (`exists(...)`), `userId == request.auth.uid`, and `ownerId == request.auth.uid`.
5. **Immutable Records & Fields**:
   - On `UserProfile`: `uid` and `createdAt` are immutable; `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
   - On `AssessmentRecord`: assessment snapshots are immutable once created (`allow update: if false;`), `ownerId == request.auth.uid`, `id == assessmentId`, and `createdAt == request.time`.
6. **Zero Shadow Fields & Bounded Sizes**: Every `create` checks both `keys().hasAll(...)` and `keys().hasOnly(...)`; every `update` uses `affectedKeys().hasOnly(...)` combined with `isValidUserProfile(incoming())`; every string is size-bounded and every ID matches `^[a-zA-Z0-9_\-]+$`.
7. **Secure List Enforcement**: `allow list` on `/users/{userId}/assessments` enforces `resource.data.ownerId == request.auth.uid` on top of the verified owner parent wildcard check.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read** (`GET /users/userA`) — `auth: null`.
2. **Unverified Email Write** (`CREATE /users/userA`) — `auth: { uid: "userA", token: { email_verified: false } }`.
3. **Cross-User PII Read** (`GET /users/userB`) — `auth: { uid: "userA", token: { email_verified: true } }`.
4. **Users Collection Scrape** (`LIST /users`) — `auth: { uid: "userA", token: { email_verified: true } }`.
5. **Shadow / Ghost Field Injection (Privilege Escalation)** (`CREATE /users/userA` with `{ ..., "role": "admin", "isAdmin": true }`).
6. **Owner UID Spoofing on Profile** (`CREATE /users/userA` with `{ "uid": "userB", ... }`).
7. **Immutable `createdAt` Tampering** (`UPDATE /users/userA` changing `createdAt` or passing non-server timestamp).
8. **Invalid `selectedBgId` Enum Poisoning** (`UPDATE /users/userA` with `{ "selectedBgId": "hacked-bg", "updatedAt": request.time }`).
9. **Resource Exhaustion / Oversized String** (`CREATE /users/userA` with `displayName` > 60 chars or ID > 128 chars).
10. **Orphaned Assessment Write** (`CREATE /users/userA/assessments/rec-1` when `/users/userA` does not exist).
11. **Assessment Owner Spoofing & ID Mismatch** (`CREATE /users/userA/assessments/rec-1` with `{ "id": "rec-2", "ownerId": "userB", ... }`).
12. **Score Poisoning & Immutable History Mutation** (`CREATE /users/userA/assessments/rec-1` with `pctD: 999` OR `UPDATE /users/userA/assessments/rec-1` modifying `dominant`).
