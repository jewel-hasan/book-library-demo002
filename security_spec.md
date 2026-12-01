# Security Specification & Payload-First TDD

## 1. Data Invariants
1. Every `Book`, `Member`, and `Loan` document must belong to an authenticated, email-verified user (`ownerId == request.auth.uid`) or be accessed by the bootstrapped library admin (`jewelhasan.eee@gmail.com` with `email_verified == true`).
2. `availableCopies` on any `Book` must always satisfy `0 <= availableCopies <= totalCopies`.
3. A `Loan` cannot exist without a valid `bookId` and `memberId` in `/books` and `/members` owned by the same `ownerId` as the `Loan`.
4. Once a `Loan` reaches terminal `status == 'Returned'`, non-admin clients cannot mutate or reopen it.
5. `ownerId`, `createdAt`, `bookId` (on Loan), and `memberId` (on Loan) are immutable after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
6. Unauthenticated and non-owner list queries are rejected at the rule level (`resource.data.ownerId == request.auth.uid`).

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Book Read**: `GET /books/book-1` without auth.
2. **Blanket List Scraping**: `LIST /members` without `where('ownerId', '==', uid)` or as another user.
3. **Cross-Tenant Book Create**: `CREATE /books/book-x` with `ownerId: 'other-uid'`.
4. **Shadow Field Injection**: `CREATE /books/book-x` containing extra undeclared field `isFeatured: true`.
5. **ID Poisoning**: `CREATE /books/${'a'.repeat(300)}` exceeding 128 char ID limit.
6. **Available Copies Overflow**: `UPDATE /books/book-1` setting `availableCopies: 10` when `totalCopies: 3`.
7. **Timestamp Forgery**: `CREATE /members/mem-1` with client-supplied `createdAt: '2020-01-01'` instead of `request.time`.
8. **Orphan Loan Creation**: `CREATE /loans/loan-1` referencing nonexistent `bookId: 'missing-book'`.
9. **Cross-Tenant Loan Reference**: `CREATE /loans/loan-1` referencing another user's `memberId`.
10. **Terminal Loan Reopen**: `UPDATE /loans/loan-1` changing `status` from `'Returned'` back to `'Active'`.
11. **Member PII Leak**: `GET /members/mem-1` signed in as `uid-B` when `ownerId == 'uid-A'`.
12. **Unverified Email Spoof**: Request with matching admin email claim where `email_verified == false`.
