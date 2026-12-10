# Dental Chamber Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity & Privilege Isolation**: Only bootstrapped clinic admin (`akash.ch.das123@gmail.com` with `email_verified == true`) or explicitly registered `/admins/{uid}` documents may manage clinical records (`patients`, `appointments`, `treatments`, `paymentPlans`, `bills`, `prescriptions`, `inventory`, `smsReminders`, `clinicSettings`).
2. **Self-Assigned Role Prevention**: A newly signed-in user creating `/users/{uid}` cannot assign themselves `role == 'admin'` unless they already satisfy `isAdmin()`. They cannot escalate `role` on update.
3. **Patient Portal PII Isolation**: Patients signing in with verified email can `get` and `list` ONLY records in `patients`, `appointments`, `treatments`, `paymentPlans`, `bills`, and `prescriptions` where `resource.data.patientEmail == request.auth.token.email` and `request.auth.token.email_verified == true`.
4. **Relational Integrity**: Every `appointment`, `treatment`, `paymentPlan`, `bill`, `prescription`, and `smsReminder` must reference an existing `/patients/{patientId}` document via `exists(...)` on creation.
5. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on creation and remain immutable on update; `updatedAt` must equal `request.time` on creation and update. `createdBy` must equal `request.auth.uid` on creation and remain immutable on update.
6. **Terminal State Locking**: Once a `bill` has `status == 'paid'` or an `appointment` has `status == 'completed'`, non-admin clients cannot mutate it; admins retain explicit override capability for clinical corrections.
7. **Strict Key & Size Bounds**: Every collection enforces `keys().hasAll(...)` and `keys().hasOnly(...)` with explicit `.size()` limits on all strings and bounded arrays (`medications.size() <= 12`).

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on Patient**: Patient creation including `isVip: true` ghost field.
2. **Self-Assigned Admin Role**: Non-admin creating `/users/{uid}` with `role: 'admin'`.
3. **Unverified Email Spoofing**: Request where `email == 'akash.ch.das123@gmail.com'` but `email_verified == false`.
4. **Cross-Patient PII Read**: Patient A reading Patient B's `/patients/{patientB}` document.
5. **Blanket Patient List Scrape**: Patient executing `list` on `/patients` without `where('patientEmail', '==', auth.email)`.
6. **Orphaned Appointment Create**: Creating `/appointments/{id}` referencing a non-existent `patientId`.
7. **ID Poisoning**: Creating a document with a 500-character or `$invalid!` document ID.
8. **Forged Timestamp**: Creating a bill with backdated client `createdAt` instead of `request.time`.
9. **Identity Spoofing**: Admin or user creating a treatment with `createdBy != request.auth.uid`.
10. **Patient Inventory Tampering**: Patient trying to create/update/delete `/inventory/{id}`.
11. **Oversized Prescription Array**: Creating `/prescriptions/{id}` with 25 medication entries (`> 12`).
12. **Patient Billing Mutation**: Patient attempting to update `/bills/{id}` `paidAmount` or `status` to `'paid'`.
