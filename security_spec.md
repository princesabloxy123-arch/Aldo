# Security Specification & Invariants — Plataforma Prof. Aldo Maurício

## 1. Data Invariants
1. **No Self-Privilege Escalation**: A newly registered student in `/users/{userId}` can only create their profile with `role: "student"` and `saturdayAccess: false`, and `uid == request.auth.uid`. Only an existing admin (`pricianeoliveira85@gmail.com` or `/admins/{uid}`) may promote a user or toggle `saturdayAccess`.
2. **PII Isolation**: User profiles (`/users/{userId}`) contain email and phone. Only the document owner (`request.auth.uid == userId`) or an admin may read or list PII.
3. **Paid Content Protection**: Protected study material payloads (`/materials/{materialId}/protected/payload`) are unreadable unless the caller is an admin, the parent material has `isFree == true`, or `/entitlements/{uid}_{materialId}` exists.
4. **Pix Order Integrity & Terminal State Locking**: Students can only create `/orders/{orderId}` with `userId == request.auth.uid`, `status == "pending"`, and server timestamps (`request.time`). Students cannot self-approve (`status: "approved"`) or update orders after submission; only admins can transition orders to `"approved"` or `"rejected"`.
5. **Entitlement Authority**: Only admins may create, update, or delete `/entitlements/{entitlementId}`.
6. **Catalog & Platform Config Integrity**: Only admins may modify `/platformConfig/settings`, `/packages/*`, `/materials/*`, and `/questions/*`.

## 2. The "Dirty Dozen" Attack Payloads
1. Student creates `/users/attacker` with `role: "admin"` -> **DENIED**
2. Student creates `/users/attacker` with `saturdayAccess: true` -> **DENIED**
3. Student updates `/users/attacker` adding ghost field `isVip: true` -> **DENIED**
4. Student reads `/users/victim` (other student's email/phone) -> **DENIED**
5. Unverified email user attempts to create `/orders/o1` -> **DENIED**
6. Student creates `/orders/o1` with `status: "approved"` -> **DENIED**
7. Student creates `/orders/o1` with `userId: "other_user"` -> **DENIED**
8. Student updates `/orders/o1` setting `status: "approved"` -> **DENIED**
9. Student creates `/entitlements/attacker_mat1` directly -> **DENIED**
10. Student reads `/materials/paidMat/protected/payload` without entitlement -> **DENIED**
11. Student writes to `/platformConfig/settings` to change Prof. Aldo's Pix key -> **DENIED**
12. Attacker injects 2KB invalid characters into document ID `/orders/invalid$id...` -> **DENIED**
