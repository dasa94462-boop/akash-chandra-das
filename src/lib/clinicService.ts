import {addDaysISO, clampStr, generateId, nonNegativeNum, todayISO} from './validation';
import type {
  Appointment,
  Bill,
  ClinicSettings,
  InventoryItem,
  Patient,
  PaymentPlan,
  Prescription,
  SmsReminder,
  TreatmentRecord,
} from '../types/clinic';

const STORAGE_KEY = 'dentora_chamber_local_v1';
const LOCAL_OWNER = 'local-chamber';

interface LocalClinicStore {
  settings: ClinicSettings;
  patients: Patient[];
  appointments: Appointment[];
  treatments: TreatmentRecord[];
  paymentPlans: PaymentPlan[];
  bills: Bill[];
  prescriptions: Prescription[];
  inventory: InventoryItem[];
  smsReminders: SmsReminder[];
}

function nowISO(): string {
  return new Date().toISOString();
}

function defaultSettings(): ClinicSettings {
  const ts = nowISO();
  return {
    id: 'default',
    clinicName: 'Dentora Dental Chamber',
    dentistName: 'Dr. Akash Das, BDS',
    regNumber: 'DCI-48291',
    phone: '',
    address: '',
    currency: '$',
    autoSms24h: true,
    autoSmsPayment: true,
    smsTemplateAppointment:
      'Reminder from Dentora Dental Chamber: Your appointment is on {{date}} at {{time}}.',
    smsTemplatePayment:
      'Payment reminder from Dentora Dental Chamber: Installment of {{amount}} is due on {{date}}.',
    updatedBy: LOCAL_OWNER,
    updatedAt: ts,
  };
}

function emptyStore(): LocalClinicStore {
  return {
    settings: defaultSettings(),
    patients: [],
    appointments: [],
    treatments: [],
    paymentPlans: [],
    bills: [],
    prescriptions: [],
    inventory: [],
    smsReminders: [],
  };
}

let memoryFallback: LocalClinicStore | null = null;

function readStore(): LocalClinicStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = memoryFallback ?? emptyStore();
      writeStore(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<LocalClinicStore>;
    return {
      settings: parsed.settings ?? defaultSettings(),
      patients: Array.isArray(parsed.patients) ? parsed.patients : [],
      appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
      treatments: Array.isArray(parsed.treatments) ? parsed.treatments : [],
      paymentPlans: Array.isArray(parsed.paymentPlans) ? parsed.paymentPlans : [],
      bills: Array.isArray(parsed.bills) ? parsed.bills : [],
      prescriptions: Array.isArray(parsed.prescriptions) ? parsed.prescriptions : [],
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
      smsReminders: Array.isArray(parsed.smsReminders) ? parsed.smsReminders : [],
    };
  } catch {
    if (!memoryFallback) memoryFallback = emptyStore();
    return memoryFallback;
  }
}

function writeStore(next: LocalClinicStore): void {
  memoryFallback = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Fallback remains active in memory if storage quota is blocked.
  }
}

export async function loadClinicSettings(): Promise<ClinicSettings | null> {
  return readStore().settings;
}

export async function saveClinicSettings(
  input: Omit<ClinicSettings, 'id' | 'updatedBy' | 'updatedAt'>,
): Promise<void> {
  const store = readStore();
  store.settings = {
    id: 'default',
    clinicName: clampStr(input.clinicName, 140) || 'Dentora Dental Chamber',
    dentistName: clampStr(input.dentistName, 120) || 'Dr. Akash Das, BDS',
    regNumber: clampStr(input.regNumber, 60),
    phone: clampStr(input.phone, 30),
    address: clampStr(input.address, 300),
    currency: clampStr(input.currency, 8) || '$',
    autoSms24h: Boolean(input.autoSms24h),
    autoSmsPayment: Boolean(input.autoSmsPayment),
    smsTemplateAppointment: clampStr(input.smsTemplateAppointment, 400),
    smsTemplatePayment: clampStr(input.smsTemplatePayment, 400),
    updatedBy: LOCAL_OWNER,
    updatedAt: nowISO(),
  };
  writeStore(store);
}

export async function fetchClinicSnapshot() {
  const store = readStore();
  return {
    patients: [...store.patients].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    appointments: [...store.appointments].sort((a, b) =>
      `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`),
    ),
    treatments: [...store.treatments].sort((a, b) =>
      b.performedDate.localeCompare(a.performedDate),
    ),
    paymentPlans: [...store.paymentPlans].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    ),
    bills: [...store.bills].sort((a, b) => b.issuedDate.localeCompare(a.issuedDate)),
    prescriptions: [...store.prescriptions].sort((a, b) =>
      b.issuedDate.localeCompare(a.issuedDate),
    ),
    inventory: [...store.inventory].sort((a, b) => a.name.localeCompare(b.name)),
    smsReminders: [...store.smsReminders].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    ),
  };
}

export async function createPatient(
  input: Omit<Patient, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const store = readStore();
  const id = generateId('pat');
  const ts = nowISO();
  store.patients.unshift({
    id,
    fullName: clampStr(input.fullName, 120),
    phone: clampStr(input.phone, 30),
    patientEmail: clampStr(input.patientEmail.toLowerCase(), 200),
    dateOfBirth: clampStr(input.dateOfBirth, 20),
    gender: input.gender,
    bloodGroup: clampStr(input.bloodGroup, 10),
    address: clampStr(input.address, 300),
    allergies: clampStr(input.allergies, 400),
    medicalNotes: clampStr(input.medicalNotes, 1000),
    emergencyContact: clampStr(input.emergencyContact, 150),
    createdBy: LOCAL_OWNER,
    createdAt: ts,
    updatedAt: ts,
  });
  writeStore(store);
  return id;
}

export async function updatePatient(
  id: string,
  input: Partial<Omit<Patient, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>>,
): Promise<void> {
  const store = readStore();
  store.patients = store.patients.map((p) => {
    if (p.id !== id) return p;
    return {
      ...p,
      ...(input.fullName !== undefined ? {fullName: clampStr(input.fullName, 120)} : {}),
      ...(input.phone !== undefined ? {phone: clampStr(input.phone, 30)} : {}),
      ...(input.patientEmail !== undefined
        ? {patientEmail: clampStr(input.patientEmail.toLowerCase(), 200)}
        : {}),
      ...(input.dateOfBirth !== undefined
        ? {dateOfBirth: clampStr(input.dateOfBirth, 20)}
        : {}),
      ...(input.gender !== undefined ? {gender: input.gender} : {}),
      ...(input.bloodGroup !== undefined ? {bloodGroup: clampStr(input.bloodGroup, 10)} : {}),
      ...(input.address !== undefined ? {address: clampStr(input.address, 300)} : {}),
      ...(input.allergies !== undefined ? {allergies: clampStr(input.allergies, 400)} : {}),
      ...(input.medicalNotes !== undefined
        ? {medicalNotes: clampStr(input.medicalNotes, 1000)}
        : {}),
      ...(input.emergencyContact !== undefined
        ? {emergencyContact: clampStr(input.emergencyContact, 150)}
        : {}),
      updatedAt: nowISO(),
    };
  });
  writeStore(store);
}

export async function createAppointment(
  input: Omit<Appointment, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  autoCreateSmsReminder: boolean,
  clinicName: string,
): Promise<string> {
  const store = readStore();
  const id = generateId('apt');
  const ts = nowISO();
  store.appointments.unshift({
    id,
    patientId: input.patientId,
    patientName: clampStr(input.patientName, 120),
    patientPhone: clampStr(input.patientPhone, 30),
    patientEmail: clampStr(input.patientEmail.toLowerCase(), 200),
    chairNumber: clampStr(input.chairNumber, 20) || 'Chair 1',
    date: clampStr(input.date, 20),
    time: clampStr(input.time, 12),
    durationMinutes: Math.max(
      5,
      Math.min(480, Math.round(nonNegativeNum(input.durationMinutes, 480))),
    ),
    procedure: clampStr(input.procedure, 160),
    status: input.status,
    notes: clampStr(input.notes, 800),
    reminderSent: Boolean(input.reminderSent),
    createdBy: LOCAL_OWNER,
    createdAt: ts,
    updatedAt: ts,
  });

  if (autoCreateSmsReminder && input.patientPhone && input.patientPhone.trim().length >= 4) {
    const remId = generateId('sms');
    const scheduledFor = addDaysISO(input.date, -1);
    const msg = clampStr(
      `Reminder from ${clinicName}: Hi ${input.patientName}, your dental appointment (${input.procedure}) is scheduled on ${input.date} at ${input.time}.`,
      500,
    );
    store.smsReminders.unshift({
      id: remId,
      patientId: input.patientId,
      patientName: clampStr(input.patientName, 120),
      patientPhone: clampStr(input.patientPhone, 30),
      patientEmail: clampStr(input.patientEmail.toLowerCase(), 200),
      appointmentId: id,
      type: 'appointment-24h',
      message: msg,
      scheduledFor,
      status: 'scheduled',
      channel: 'sms',
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    });
  }

  writeStore(store);
  return id;
}

export async function updateAppointmentStatus(
  id: string,
  status: Appointment['status'],
  reminderSent?: boolean,
): Promise<void> {
  const store = readStore();
  store.appointments = store.appointments.map((apt) =>
    apt.id === id
      ? {
          ...apt,
          status,
          ...(reminderSent !== undefined ? {reminderSent} : {}),
          updatedAt: nowISO(),
        }
      : apt,
  );
  writeStore(store);
}

export async function createTreatmentRecord(
  input: Omit<TreatmentRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const store = readStore();
  const id = generateId('trt');
  const ts = nowISO();
  store.treatments.unshift({
    id,
    patientId: input.patientId,
    patientName: clampStr(input.patientName, 120),
    patientEmail: clampStr(input.patientEmail.toLowerCase(), 200),
    toothNumber: clampStr(input.toothNumber, 20),
    surface: clampStr(input.surface, 40),
    diagnosis: clampStr(input.diagnosis, 300),
    procedure: clampStr(input.procedure, 200),
    notes: clampStr(input.notes, 1200),
    fee: nonNegativeNum(input.fee),
    status: input.status,
    performedDate: clampStr(input.performedDate, 20),
    dentistName: clampStr(input.dentistName, 120),
    createdBy: LOCAL_OWNER,
    createdAt: ts,
    updatedAt: ts,
  });
  writeStore(store);
  return id;
}

export async function updateTreatmentStatus(
  id: string,
  status: TreatmentRecord['status'],
): Promise<void> {
  const store = readStore();
  store.treatments = store.treatments.map((t) =>
    t.id === id ? {...t, status, updatedAt: nowISO()} : t,
  );
  writeStore(store);
}

export async function createPaymentPlan(
  input: Omit<PaymentPlan, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const store = readStore();
  const id = generateId('pln');
  const ts = nowISO();
  store.paymentPlans.unshift({
    id,
    patientId: input.patientId,
    patientName: clampStr(input.patientName, 120),
    patientEmail: clampStr(input.patientEmail.toLowerCase(), 200),
    title: clampStr(input.title, 160),
    totalAmount: nonNegativeNum(input.totalAmount),
    downPayment: nonNegativeNum(input.downPayment),
    paidAmount: nonNegativeNum(input.paidAmount),
    installmentCount: Math.max(
      1,
      Math.min(120, Math.round(nonNegativeNum(input.installmentCount, 120))),
    ),
    paidInstallments: Math.max(
      0,
      Math.min(120, Math.round(nonNegativeNum(input.paidInstallments, 120))),
    ),
    installmentAmount: nonNegativeNum(input.installmentAmount),
    frequency: input.frequency,
    nextDueDate: clampStr(input.nextDueDate, 20),
    status: input.status,
    notes: clampStr(input.notes, 600),
    createdBy: LOCAL_OWNER,
    createdAt: ts,
    updatedAt: ts,
  });
  writeStore(store);
  return id;
}

export async function recordPlanInstallment(
  plan: PaymentPlan,
  paymentAmount: number,
  paymentMethod: Bill['paymentMethod'],
): Promise<void> {
  const store = readStore();
  const ts = nowISO();
  const amt = nonNegativeNum(paymentAmount);
  const newPaidAmount = Math.min(plan.totalAmount, plan.paidAmount + amt);
  const newPaidInstallments = Math.min(plan.installmentCount, plan.paidInstallments + 1);
  const isCompleted =
    newPaidAmount >= plan.totalAmount || newPaidInstallments >= plan.installmentCount;
  const daysStep = plan.frequency === 'weekly' ? 7 : plan.frequency === 'biweekly' ? 14 : 30;
  const nextDue = isCompleted ? '' : addDaysISO(plan.nextDueDate || todayISO(), daysStep);

  store.paymentPlans = store.paymentPlans.map((p) =>
    p.id === plan.id
      ? {
          ...p,
          paidAmount: newPaidAmount,
          paidInstallments: newPaidInstallments,
          nextDueDate: nextDue,
          status: isCompleted ? 'completed' : 'active',
          updatedAt: ts,
        }
      : p,
  );

  const billId = generateId('inv');
  const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
  store.bills.unshift({
    id: billId,
    invoiceNumber,
    patientId: plan.patientId,
    patientName: plan.patientName,
    patientEmail: plan.patientEmail,
    planId: plan.id,
    itemsSummary: clampStr(`${plan.title} — Installment #${newPaidInstallments}`, 600),
    subtotal: amt,
    discount: 0,
    tax: 0,
    totalAmount: amt,
    paidAmount: amt,
    paymentMethod,
    status: 'paid',
    issuedDate: todayISO(),
    dueDate: todayISO(),
    notes: clampStr(`Recorded against money plan ${plan.title}`, 600),
    createdBy: LOCAL_OWNER,
    createdAt: ts,
    updatedAt: ts,
  });

  writeStore(store);
}

export async function createBill(
  input: Omit<Bill, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const store = readStore();
  const id = generateId('inv');
  const ts = nowISO();
  store.bills.unshift({
    id,
    invoiceNumber: clampStr(input.invoiceNumber, 40),
    patientId: input.patientId,
    patientName: clampStr(input.patientName, 120),
    patientEmail: clampStr(input.patientEmail.toLowerCase(), 200),
    planId: clampStr(input.planId, 128),
    itemsSummary: clampStr(input.itemsSummary, 600),
    subtotal: nonNegativeNum(input.subtotal),
    discount: nonNegativeNum(input.discount),
    tax: nonNegativeNum(input.tax),
    totalAmount: nonNegativeNum(input.totalAmount),
    paidAmount: nonNegativeNum(input.paidAmount),
    paymentMethod: input.paymentMethod,
    status: input.status,
    issuedDate: clampStr(input.issuedDate, 20),
    dueDate: clampStr(input.dueDate, 20),
    notes: clampStr(input.notes, 600),
    createdBy: LOCAL_OWNER,
    createdAt: ts,
    updatedAt: ts,
  });
  writeStore(store);
  return id;
}

export async function recordBillPayment(
  bill: Bill,
  additionalPayment: number,
  paymentMethod: Bill['paymentMethod'],
): Promise<void> {
  const store = readStore();
  const paid = Math.min(bill.totalAmount, bill.paidAmount + nonNegativeNum(additionalPayment));
  const status: Bill['status'] =
    paid >= bill.totalAmount ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
  store.bills = store.bills.map((b) =>
    b.id === bill.id
      ? {
          ...b,
          paidAmount: paid,
          paymentMethod,
          status,
          updatedAt: nowISO(),
        }
      : b,
  );
  writeStore(store);
}

export async function createPrescription(
  input: Omit<Prescription, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const store = readStore();
  const id = generateId('rx');
  const ts = nowISO();
  const meds = input.medications.slice(0, 12).map((m) => ({
    drugName: clampStr(m.drugName, 100),
    dosage: clampStr(m.dosage, 60),
    frequency: clampStr(m.frequency, 60),
    duration: clampStr(m.duration, 60),
    instructions: clampStr(m.instructions, 200),
  }));
  store.prescriptions.unshift({
    id,
    rxNumber: clampStr(input.rxNumber, 40),
    patientId: input.patientId,
    patientName: clampStr(input.patientName, 120),
    patientEmail: clampStr(input.patientEmail.toLowerCase(), 200),
    patientAge: clampStr(input.patientAge, 20),
    diagnosis: clampStr(input.diagnosis, 300),
    medications: meds,
    advice: clampStr(input.advice, 800),
    followUpDate: clampStr(input.followUpDate, 20),
    dentistName: clampStr(input.dentistName, 120),
    dentistRegNo: clampStr(input.dentistRegNo, 60),
    issuedDate: clampStr(input.issuedDate, 20),
    createdBy: LOCAL_OWNER,
    createdAt: ts,
    updatedAt: ts,
  });
  writeStore(store);
  return id;
}

export async function createInventoryItem(
  input: Omit<InventoryItem, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const store = readStore();
  const id = generateId('invitem');
  const ts = nowISO();
  store.inventory.unshift({
    id,
    sku: clampStr(input.sku, 40),
    name: clampStr(input.name, 140),
    category: input.category,
    quantity: nonNegativeNum(input.quantity, 1000000),
    unit: clampStr(input.unit, 30),
    minThreshold: nonNegativeNum(input.minThreshold, 100000),
    unitCost: nonNegativeNum(input.unitCost, 1000000),
    supplier: clampStr(input.supplier, 120),
    expiryDate: clampStr(input.expiryDate, 20),
    batchNumber: clampStr(input.batchNumber, 60),
    lastRestocked: clampStr(input.lastRestocked, 20) || todayISO(),
    createdBy: LOCAL_OWNER,
    createdAt: ts,
    updatedAt: ts,
  });
  writeStore(store);
  return id;
}

export async function adjustInventoryQuantity(item: InventoryItem, delta: number): Promise<void> {
  const store = readStore();
  const nextQty = Math.max(0, Math.min(1000000, item.quantity + delta));
  store.inventory = store.inventory.map((inv) =>
    inv.id === item.id
      ? {
          ...inv,
          quantity: nextQty,
          ...(delta > 0 ? {lastRestocked: todayISO()} : {}),
          updatedAt: nowISO(),
        }
      : inv,
  );
  writeStore(store);
}

export async function deleteInventoryItem(id: string): Promise<void> {
  const store = readStore();
  store.inventory = store.inventory.filter((inv) => inv.id !== id);
  writeStore(store);
}

export async function createSmsReminder(
  input: Omit<SmsReminder, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const store = readStore();
  const id = generateId('sms');
  const ts = nowISO();
  store.smsReminders.unshift({
    id,
    patientId: input.patientId,
    patientName: clampStr(input.patientName, 120),
    patientPhone: clampStr(input.patientPhone, 30),
    patientEmail: clampStr(input.patientEmail.toLowerCase(), 200),
    appointmentId: clampStr(input.appointmentId, 128),
    type: input.type,
    message: clampStr(input.message, 500),
    scheduledFor: clampStr(input.scheduledFor, 30),
    status: input.status,
    channel: input.channel,
    providerSid: clampStr(input.providerSid, 120),
    sentAt: clampStr(input.sentAt, 40),
    createdBy: LOCAL_OWNER,
    createdAt: ts,
    updatedAt: ts,
  });
  writeStore(store);
  return id;
}

export async function dispatchSmsReminder(
  reminder: SmsReminder,
): Promise<{mode: 'twilio' | 'device-fallback'; error?: string}> {
  const store = readStore();
  let mode: 'twilio' | 'device-fallback' = 'device-fallback';
  let providerSid = 'device-dispatch';

  try {
    const res = await fetch('/api/sms/send', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        to: reminder.patientPhone,
        message: reminder.message,
        channel: reminder.channel,
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      mode?: 'twilio' | 'device-fallback';
      providerSid?: string;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      store.smsReminders = store.smsReminders.map((r) =>
        r.id === reminder.id ? {...r, status: 'failed', updatedAt: nowISO()} : r,
      );
      writeStore(store);
      return {mode: 'device-fallback', error: data.error || 'SMS gateway error'};
    }
    mode = data.mode || 'device-fallback';
    providerSid = data.providerSid || 'device-dispatch';
  } catch {
    // Offline or standalone PWA without backend access: mark ready for device launch fallback.
    mode = 'device-fallback';
  }

  const ts = nowISO();
  store.smsReminders = store.smsReminders.map((r) =>
    r.id === reminder.id
      ? {
          ...r,
          status: 'sent',
          providerSid: clampStr(providerSid, 120),
          sentAt: ts,
          updatedAt: ts,
        }
      : r,
  );
  if (reminder.appointmentId) {
    store.appointments = store.appointments.map((apt) =>
      apt.id === reminder.appointmentId ? {...apt, reminderSent: true, updatedAt: ts} : apt,
    );
  }
  writeStore(store);
  return {mode};
}

export function exportClinicBackupJson(): string {
  return JSON.stringify(readStore(), null, 2);
}

export function importClinicBackupJson(rawJson: string): {patients: number; bills: number} {
  const parsed = JSON.parse(rawJson) as Partial<LocalClinicStore>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.patients)) {
    throw new Error('Invalid Dentora Chamber backup file.');
  }
  const next: LocalClinicStore = {
    settings: parsed.settings ?? defaultSettings(),
    patients: Array.isArray(parsed.patients) ? parsed.patients : [],
    appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
    treatments: Array.isArray(parsed.treatments) ? parsed.treatments : [],
    paymentPlans: Array.isArray(parsed.paymentPlans) ? parsed.paymentPlans : [],
    bills: Array.isArray(parsed.bills) ? parsed.bills : [],
    prescriptions: Array.isArray(parsed.prescriptions) ? parsed.prescriptions : [],
    inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
    smsReminders: Array.isArray(parsed.smsReminders) ? parsed.smsReminders : [],
  };
  writeStore(next);
  return {patients: next.patients.length, bills: next.bills.length};
}

export async function seedSampleClinicData(): Promise<void> {
  const store = readStore();
  const ts = nowISO();
  const today = todayISO();
  const tomorrow = addDaysISO(today, 1);
  const nextWeek = addDaysISO(today, 7);
  const nextMonth = addDaysISO(today, 30);

  const p1 = generateId('pat');
  const p2 = generateId('pat');
  const p3 = generateId('pat');

  store.settings = {
    ...store.settings,
    clinicName: 'Dentora Dental Chamber',
    dentistName: 'Dr. Akash Das, BDS',
    regNumber: 'DCI-48291',
    phone: '+1 (555) 234-8910',
    address: '214 Medical Plaza, Suite 3B',
    currency: '$',
    autoSms24h: true,
    autoSmsPayment: true,
    updatedAt: ts,
  };

  store.patients.push(
    {
      id: p1,
      fullName: 'Ananya Sen',
      phone: '+15553019284',
      patientEmail: 'ananya.sen@example.com',
      dateOfBirth: '1991-04-18',
      gender: 'female',
      bloodGroup: 'O+',
      address: '42 Maple Grove Ave',
      allergies: 'Penicillin mild rash',
      medicalNotes: 'Routine recall every 6 months.',
      emergencyContact: 'Rohan Sen · +15553019285',
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: p2,
      fullName: 'Marcus Vance',
      phone: '+15558923341',
      patientEmail: 'marcus.vance@example.com',
      dateOfBirth: '1985-09-12',
      gender: 'male',
      bloodGroup: 'A+',
      address: '118 Riverfront Terrace',
      allergies: 'None reported',
      medicalNotes: 'Post-RCT crown placement follow-up on tooth 46.',
      emergencyContact: 'Clara Vance · +15558923340',
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: p3,
      fullName: 'Priya Nair',
      phone: '+15554127709',
      patientEmail: 'priya.nair@example.com',
      dateOfBirth: '1998-11-27',
      gender: 'female',
      bloodGroup: 'B+',
      address: '709 Cedar Crescent',
      allergies: 'Latex sensitivity',
      medicalNotes: 'Clear aligner orthodontic plan active.',
      emergencyContact: 'Meera Nair · +15554127710',
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    },
  );

  const a1 = generateId('apt');
  const a2 = generateId('apt');
  store.appointments.push(
    {
      id: a1,
      patientId: p2,
      patientName: 'Marcus Vance',
      patientPhone: '+15558923341',
      patientEmail: 'marcus.vance@example.com',
      chairNumber: 'Chair 1',
      date: today,
      time: '10:30',
      durationMinutes: 45,
      procedure: 'Zirconia Crown Cementation (#46)',
      status: 'confirmed',
      notes: 'Verify occlusion and marginal seal.',
      reminderSent: true,
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: a2,
      patientId: p1,
      patientName: 'Ananya Sen',
      patientPhone: '+15553019284',
      patientEmail: 'ananya.sen@example.com',
      chairNumber: 'Chair 2',
      date: tomorrow,
      time: '14:00',
      durationMinutes: 30,
      procedure: 'Ultrasonic Scaling & Polishing',
      status: 'scheduled',
      notes: 'Use non-penicillin antiseptic rinse.',
      reminderSent: false,
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    },
  );

  store.treatments.push(
    {
      id: generateId('trt'),
      patientId: p2,
      patientName: 'Marcus Vance',
      patientEmail: 'marcus.vance@example.com',
      toothNumber: '46',
      surface: 'Occlusal / Mesial',
      diagnosis: 'Irreversible pulpitis with deep caries',
      procedure: 'Single-visit Root Canal Therapy + Core Buildup',
      notes: 'Obturation completed with GP cones and AH Plus sealer.',
      fee: 480,
      status: 'completed',
      performedDate: addDaysISO(today, -10),
      dentistName: 'Dr. Akash Das, BDS',
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: generateId('trt'),
      patientId: p3,
      patientName: 'Priya Nair',
      patientEmail: 'priya.nair@example.com',
      toothNumber: '11',
      surface: 'Labial',
      diagnosis: 'Mild midline diastema & crowding',
      procedure: 'Clear Aligner Tray Set (Stage 2 of 8)',
      notes: 'IPR 0.2mm completed. Next check in 4 weeks.',
      fee: 1800,
      status: 'in-progress',
      performedDate: today,
      dentistName: 'Dr. Akash Das, BDS',
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    },
  );

  store.paymentPlans.push({
    id: generateId('pln'),
    patientId: p3,
    patientName: 'Priya Nair',
    patientEmail: 'priya.nair@example.com',
    title: 'Clear Aligner Orthodontic Plan',
    totalAmount: 1800,
    downPayment: 600,
    paidAmount: 900,
    installmentCount: 4,
    paidInstallments: 1,
    installmentAmount: 300,
    frequency: 'monthly',
    nextDueDate: nextWeek,
    status: 'active',
    notes: 'Includes retainers upon completion.',
    createdBy: LOCAL_OWNER,
    createdAt: ts,
    updatedAt: ts,
  });

  store.bills.push(
    {
      id: generateId('inv'),
      invoiceNumber: 'INV-1041',
      patientId: p2,
      patientName: 'Marcus Vance',
      patientEmail: 'marcus.vance@example.com',
      planId: '',
      itemsSummary: 'Root Canal Therapy (#46) + Digital IOPA X-Ray',
      subtotal: 500,
      discount: 20,
      tax: 0,
      totalAmount: 480,
      paidAmount: 480,
      paymentMethod: 'card',
      status: 'paid',
      issuedDate: addDaysISO(today, -10),
      dueDate: addDaysISO(today, -10),
      notes: 'Settled in full at reception.',
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: generateId('inv'),
      invoiceNumber: 'INV-1042',
      patientId: p2,
      patientName: 'Marcus Vance',
      patientEmail: 'marcus.vance@example.com',
      planId: '',
      itemsSummary: 'Zirconia Crown Fabrication & Cementation (#46)',
      subtotal: 420,
      discount: 0,
      tax: 0,
      totalAmount: 420,
      paidAmount: 150,
      paymentMethod: 'upi',
      status: 'partial',
      issuedDate: today,
      dueDate: nextWeek,
      notes: 'Balance payable after final cementation.',
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    },
  );

  store.prescriptions.push({
    id: generateId('rx'),
    rxNumber: 'RX-2026-88',
    patientId: p2,
    patientName: 'Marcus Vance',
    patientEmail: 'marcus.vance@example.com',
    patientAge: '41 yrs',
    diagnosis: 'Post-Endodontic Sensitivity (#46)',
    medications: [
      {
        drugName: 'Ibuprofen 400mg',
        dosage: '1 Tablet',
        frequency: 'Twice daily (SOS pain)',
        duration: '3 Days',
        instructions: 'Take after meals',
      },
      {
        drugName: 'Chlorhexidine Mouthwash 0.2%',
        dosage: '10 ml',
        frequency: 'Twice daily',
        duration: '7 Days',
        instructions: 'Rinse gently for 30 seconds after brushing',
      },
    ],
    advice: 'Avoid biting hard foods on right lower molar for 24 hours post cementation.',
    followUpDate: nextMonth,
    dentistName: 'Dr. Akash Das, BDS',
    dentistRegNo: 'DCI-48291',
    issuedDate: today,
    createdBy: LOCAL_OWNER,
    createdAt: ts,
    updatedAt: ts,
  });

  store.inventory.push(
    {
      id: generateId('invitem'),
      sku: 'ANE-LID-20',
      name: 'Lignocaine 2% with Adrenaline Cartridges',
      category: 'anesthetics',
      quantity: 42,
      unit: 'cartridges',
      minThreshold: 20,
      unitCost: 1.4,
      supplier: 'Septodont Direct',
      expiryDate: '2027-08-01',
      batchNumber: 'SEP-9941',
      lastRestocked: addDaysISO(today, -14),
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: generateId('invitem'),
      sku: 'PPE-NIT-M',
      name: 'Nitrile Examination Gloves (Powder-Free, M)',
      category: 'ppe',
      quantity: 6,
      unit: 'boxes',
      minThreshold: 10,
      unitCost: 8.5,
      supplier: 'Medline Clinical',
      expiryDate: '2028-01-15',
      batchNumber: 'ML-4412',
      lastRestocked: addDaysISO(today, -30),
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: generateId('invitem'),
      sku: 'CON-COM-A2',
      name: 'Nano-Hybrid Composite Syringe (Shade A2)',
      category: 'consumables',
      quantity: 9,
      unit: 'syringes',
      minThreshold: 4,
      unitCost: 28,
      supplier: '3M Oral Care',
      expiryDate: '2027-11-20',
      batchNumber: '3M-A2-710',
      lastRestocked: addDaysISO(today, -7),
      createdBy: LOCAL_OWNER,
      createdAt: ts,
      updatedAt: ts,
    },
  );

  store.smsReminders.push({
    id: generateId('sms'),
    patientId: p1,
    patientName: 'Ananya Sen',
    patientPhone: '+15553019284',
    patientEmail: 'ananya.sen@example.com',
    appointmentId: a2,
    type: 'appointment-24h',
    message:
      'Reminder from Dentora Dental Chamber: Hi Ananya Sen, your Ultrasonic Scaling & Polishing visit is tomorrow at 14:00.',
    scheduledFor: today,
    status: 'scheduled',
    channel: 'sms',
    createdBy: LOCAL_OWNER,
    createdAt: ts,
    updatedAt: ts,
  });

  writeStore(store);
}
