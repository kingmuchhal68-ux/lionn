# LION EXCHANGE — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Zero Self-Funding**: Regular users may only create their own `/users/{uid}` profile with `balance == 0`, `totalAdded == 0`, `totalDeducted == 0`, `role == 'user'`, and `status == 'active'`.
2. **Zero Self-Modification of Balance or Role**: Non-admin users may ONLY update `displayName`, `photoURL`, and `updatedAt` on their own `/users/{uid}` document. Attempts to touch `balance`, `totalAdded`, `totalDeducted`, `role`, `status`, `uid`, `email`, or `createdAt` are rejected.
3. **Verified Admin Gate**: Admin status is strictly derived from `request.auth.token.email_verified == true` combined with either the bootstrapped admin email (`kingmuchhal68@gmail.com`) or existence of `/admins/{request.auth.uid}`. Client claims and profile `role` fields are NEVER trusted for authorization.
4. **Immutable Ledgers**: `/transactions/{txId}` and `/auditLogs/{logId}` are append-only (`allow update, delete: if false;`) and can only be created by verified admins with server timestamps (`createdAt == request.time`).
5. **PII Isolation**: `/users/{uid}` reads are strictly restricted to `isOwner(uid) || isAdmin()`. `allow list` on `/users` and `/auditLogs` is restricted strictly to `isAdmin()`.
6. **Transactional Consistency**: Every admin balance adjustment MUST verify the referenced target user exists (`exists(/databases/$(database)/documents/users/$(targetUid))`) and balance arithmetic produces `0 <= newBalance <= 100000000`.
7. **Strict Timestamps**: All `createdAt` / `updatedAt` fields must match `request.time` (server timestamps).
8. **ID & String Bounds**: All path IDs match `^[a-zA-Z0-9_\-]+$` with length `<= 128`. Every string field has strict `minLength`/`maxLength` validation.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Balance Inflation (Create)**: Regular user creates `/users/u1` with `{ balance: 50000 }`.
2. **Self-Role Escalation (Create)**: Regular user creates `/users/u1` with `{ role: 'admin' }`.
3. **Self-Balance Inflation (Update)**: Regular user updates `/users/u1` with `{ balance: 999999, updatedAt: serverTimestamp() }`.
4. **Self-Role Escalation (Update)**: Regular user updates `/users/u1` with `{ role: 'admin', updatedAt: serverTimestamp() }`.
5. **Shadow Ghost Field Injection**: User creates or updates `/users/u1` with extra key `{ isVerified: true }`.
6. **Unverified Admin Email Spoof**: Caller claims `email: 'kingmuchhal68@gmail.com'` with `email_verified: false`.
7. **Cross-User PII Scraping (Get)**: User `u1` calls `getDoc('/users/u2')`.
8. **Collection Scraping (List)**: User `u1` calls `getDocs('/users')` or `getDocs('/auditLogs')`.
9. **Fake Transaction Forgery**: Regular user writes `/transactions/tx1` attempting to credit their own balance.
10. **Ledger Tampering (Update/Delete)**: Even an admin attempts to edit or delete an existing `/transactions/tx1` or `/auditLogs/log1`.
11. **Backdated Timestamp Spoof**: Admin creates `/transactions/tx1` with client timestamp `2020-01-01`.
12. **Path / Reason Poisoning**: Writing `/users/<2000-char-id>` or creating a transaction with a 500-char reason or `amount: -100`.
