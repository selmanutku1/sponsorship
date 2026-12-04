# Sponsorship Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: User email addresses reside exclusively in `/users/{userId}` and are readable only by the owner (`request.auth.uid == userId`) or a verified admin.
2. **Self-Verification Prevention**: Non-admin users creating a `/profiles/{profileId}` document MUST initialize `verificationStatus` as `'Doğrulama Bekliyor'`. Only verified admins may transition `verificationStatus` to `'Doğrulandı'`.
3. **Master Gate for Applications**: Every `/campaigns/{campaignId}/applications/{applicationId}` document MUST reference an existing parent `/campaigns/{campaignId}` document whose `status != 'Tamamlandı'`, and its immutable `campaignOwnerId` MUST equal the parent campaign's `ownerId`.
4. **Terminal State Locking**: Completed campaigns (`status == 'Tamamlandı'`), resolved applications (`'Onaylandı'` / `'Reddedildi'`), and finalized offers (`'Tamamlandı'` / `'İptal Edildi'`) cannot be modified by non-admin users.
5. **Temporal Integrity**: `createdAt` must equal `request.time` on creation and remain immutable on update; `updatedAt` must equal `request.time` on every write.
6. **Direct Offer Confidentiality**: `/offers/{offerId}` documents are readable and queryable solely by `brandUid == request.auth.uid`, `recipientUid == request.auth.uid`, or verified admins.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **PII Cross-Read**: Authenticated User B performs `get('/users/userA')` -> DENIED (owner-only PII isolation).
2. **Shadow Field Injection on User**: User A creates `/users/userA` with extra field `isAdmin: true` -> DENIED (`hasOnly` schema check).
3. **Self-Verification Spoofing**: Athlete creates `/profiles/prof1` with `verificationStatus: 'Doğrulandı'` -> DENIED (only `'Doğrulama Bekliyor'` allowed on create).
4. **Verification Escalation on Update**: Athlete updates `/profiles/prof1` changing `verificationStatus` -> DENIED (`affectedKeys().hasOnly(...)` excludes `verificationStatus`).
5. **Identity Spoofing on Campaign**: User B creates `/campaigns/camp1` with `ownerId: 'userA'` -> DENIED (`ownerId == request.auth.uid`).
6. **Orphaned Application**: Athlete creates `/campaigns/nonExistent/applications/app1` -> DENIED (Master Gate `exists()`/`get()` on parent campaign).
7. **Forged Campaign Owner on Application**: Athlete creates `/campaigns/camp1/applications/app1` with wrong `campaignOwnerId` -> DENIED (parent `get().data.ownerId == incoming().campaignOwnerId`).
8. **Applicant Self-Approval**: Athlete updates own application changing `status` to `'Onaylandı'` -> DENIED (only parent campaign owner can update `status`).
9. **Terminal State Tampering**: Brand updates campaign after `status == 'Tamamlandı'` -> DENIED (terminal state lock).
10. **Client Timestamp Forgery**: User creates campaign with backdated `createdAt` (`!= request.time`) -> DENIED (temporal integrity).
11. **Resource Poisoning / Oversized ID**: User creates `/profiles/aaa...200chars` or `bio` > 600 chars -> DENIED (`isValidId` and `.size()` caps).
12. **Unverified Admin Email Spoof**: Caller sends token with admin email string but `email_verified == false` -> DENIED (`email_verified == true` gate).
