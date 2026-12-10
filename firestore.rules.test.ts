/**
 * Phase 0 Security Rules Verification Spec
 * Documents adversarial payloads that firestore.rules must reject with PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  description: string;
  payload: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    collection: 'patients',
    operation: 'create',
    description: 'Shadow field injection (ghost field isVerified)',
    payload: {
      id: 'pat_01',
      fullName: 'Test Patient',
      phone: '+15551234567',
      patientEmail: 'p1@example.com',
      gender: 'female',
      isVerified: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    collection: 'users',
    operation: 'create',
    description: 'Self-assigned admin role escalation by non-admin user',
    payload: {
      uid: 'attacker_uid',
      email: 'attacker@example.com',
      displayName: 'Attacker',
      role: 'admin',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    collection: 'patients',
    operation: 'list',
    description: 'Unverified email spoofing admin email',
    payload: { authEmail: 'akash.ch.das123@gmail.com', emailVerified: false },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    collection: 'patients',
    operation: 'get',
    description: 'Cross-patient PII read by non-matching patient email',
    payload: { targetPatientEmail: 'victim@example.com', requesterEmail: 'other@example.com' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    collection: 'patients',
    operation: 'list',
    description: 'Unfiltered patient collection scrape by patient user',
    payload: { queryFilter: 'none' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    collection: 'appointments',
    operation: 'create',
    description: 'Orphaned appointment referencing missing patientId',
    payload: {
      id: 'apt_orphan',
      patientId: 'non_existent_patient',
      patientName: 'Ghost',
      patientEmail: 'ghost@example.com',
      date: '2026-12-15',
      time: '10:00',
      durationMinutes: 30,
      procedure: 'Checkup',
      status: 'scheduled',
      reminderSent: false,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    collection: 'patients',
    operation: 'create',
    description: 'ID poisoning with invalid characters / excessive length',
    payload: { id: 'bad/id$with*chars_'.repeat(20) },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    collection: 'bills',
    operation: 'create',
    description: 'Forged client timestamp instead of server request.time',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    collection: 'treatments',
    operation: 'create',
    description: 'Identity spoofing with forged createdBy UID',
    payload: { createdBy: 'another_doctor_uid' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    collection: 'inventory',
    operation: 'update',
    description: 'Patient attempting to tamper with clinic inventory',
    payload: { quantity: 0 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    collection: 'prescriptions',
    operation: 'create',
    description: 'Oversized medications array exceeding 12-item cap',
    payload: { medicationsCount: 25 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    collection: 'bills',
    operation: 'update',
    description: 'Patient attempting to mark their own unpaid bill as paid',
    payload: { status: 'paid', paidAmount: 500 },
    expectedResult: 'PERMISSION_DENIED',
  },
];
