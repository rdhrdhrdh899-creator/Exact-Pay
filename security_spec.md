# Security Specification — Exact Pay Manual UPI UTR & Admin Approval

## 1. Data Invariants
1. Every manual UPI payment submission MUST create both `/utr_status/{utr}` (PII-free) and `/payment_requests/{utr}` (full details with payer contact) atomically in the same Firestore batch using the exact 12-digit UTR (`^[0-9]{12}$`) as the document ID.
2. Duplicate UTR numbers cannot be submitted because Firestore `create` fails if `/utr_status/{utr}` or `/payment_requests/{utr}` already exists.
3. Initial status on creation MUST strictly be `'pending'` with empty `rejectionReason` and empty `reviewedBy`; public users can NEVER self-approve or update any payment record.
4. Payer PII (`payerName`, `contact`) lives exclusively in `/payment_requests/{utr}`, which only verified Admins can `get` or `list`.
5. Public users checking payment status via `/utr_status/{utr}` can only perform single-document `get` by exact 12-digit UTR and can NEVER `list` all UTRs.
6. Only a verified Admin (`request.auth.token.email == 'rdhrdhrdh89.9@gmail.com' && request.auth.token.email_verified == true` or `/admins/{uid}`) can approve/reject requests, and Admin updates MUST synchronize both `/payment_requests/{utr}` and `/utr_status/{utr}` atomically.
7. All `createdAt` and `updatedAt` timestamps MUST equal `request.time`, and `createdAt`, `utr`, `requestCode`, `amount`, `purpose`, `payerName`, `contact`, `upiIdPaidTo` are immutable after creation.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Approval on Create**: Creating `/utr_status/123456789012` with `status: "approved"`.
2. **Orphaned Status Write**: Creating `/utr_status/123456789012` without atomically creating `/payment_requests/123456789012`.
3. **Orphaned Request Write**: Creating `/payment_requests/123456789012` without atomically creating `/utr_status/123456789012`.
4. **Mismatched Batch Amount**: Creating `/utr_status/{utr}` with `amount: 49` and `/payment_requests/{utr}` with `amount: 1`.
5. **Shadow Ghost Field Injection**: Creating `/utr_status/{utr}` with extra field `isAdminApproved: true`.
6. **Public Update / State Tampering**: Unauthenticated or non-admin user updating `/utr_status/{utr}` to `status: "approved"`.
7. **PII Snooping (Get)**: Unauthenticated or non-admin user reading `/payment_requests/123456789012`.
8. **Collection Scraping (List)**: Unauthenticated or non-admin user listing `/utr_status` or `/payment_requests`.
9. **ID Poisoning**: Creating `/utr_status/not-a-12-digit-utr-aaaaaaa` or 1KB junk string ID.
10. **Email Spoofing**: Authenticated user with `email: 'rdhrdhrdh89.9@gmail.com'` and `email_verified: false` reading `/payment_requests`.
11. **Timestamp Forgery**: Creating `/utr_status/{utr}` with client-supplied `createdAt` != `request.time`.
12. **Admin Desync Update**: Admin updating `/payment_requests/{utr}` status to `'approved'` without updating `/utr_status/{utr}` status to `'approved'` in the same batch.
