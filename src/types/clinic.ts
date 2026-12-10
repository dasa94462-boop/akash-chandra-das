export type UserRole = 'admin' | 'patient';
export type Gender = 'female' | 'male' | 'other' | 'unspecified';
export type AppointmentStatus = 'scheduled' | 'confirmed' | 'in-chair' | 'completed' | 'cancelled' | 'no-show';
export type TreatmentStatus = 'planned' | 'in-progress' | 'completed';
export type PlanFrequency = 'weekly' | 'biweekly' | 'monthly';
export type PlanStatus = 'active' | 'completed' | 'overdue' | 'paused';
export type PaymentMethod = 'cash' | 'card' | 'upi' | 'bank-transfer' | 'insurance';
export type BillStatus = 'unpaid' | 'partial' | 'paid' | 'overdue';
export type InventoryCategory = 'consumables' | 'anesthetics' | 'instruments' | 'prosthetics' | 'ppe' | 'medications';
export type ReminderType = 'appointment-24h' | 'appointment-2h' | 'payment-due' | 'follow-up' | 'rx-refill';
export type ReminderStatus = 'scheduled' | 'sent' | 'failed' | 'cancelled';
export type ReminderChannel = 'sms' | 'whatsapp';

export interface Patient {
  id: string;
  fullName: string;
  phone: string;
  patientEmail: string;
  dateOfBirth?: string;
  gender: Gender;
  bloodGroup?: string;
  address?: string;
  allergies?: string;
  medicalNotes?: string;
  emergencyContact?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone?: string;
  patientEmail: string;
  chairNumber?: string;
  date: string;
  time: string;
  durationMinutes: number;
  procedure: string;
  status: AppointmentStatus;
  notes?: string;
  reminderSent: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface TreatmentRecord {
  id: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  toothNumber: string;
  surface?: string;
  diagnosis: string;
  procedure: string;
  notes?: string;
  fee: number;
  status: TreatmentStatus;
  performedDate: string;
  dentistName: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentPlan {
  id: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  title: string;
  totalAmount: number;
  downPayment: number;
  paidAmount: number;
  installmentCount: number;
  paidInstallments: number;
  installmentAmount: number;
  frequency: PlanFrequency;
  nextDueDate?: string;
  status: PlanStatus;
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Bill {
  id: string;
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  planId?: string;
  itemsSummary: string;
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  status: BillStatus;
  issuedDate: string;
  dueDate?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MedicationEntry {
  drugName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface Prescription {
  id: string;
  rxNumber: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  patientAge?: string;
  diagnosis: string;
  medications: MedicationEntry[];
  advice?: string;
  followUpDate?: string;
  dentistName: string;
  dentistRegNo?: string;
  issuedDate: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: InventoryCategory;
  quantity: number;
  unit: string;
  minThreshold: number;
  unitCost: number;
  supplier?: string;
  expiryDate?: string;
  batchNumber?: string;
  lastRestocked?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface SmsReminder {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  appointmentId?: string;
  type: ReminderType;
  message: string;
  scheduledFor: string;
  status: ReminderStatus;
  channel: ReminderChannel;
  providerSid?: string;
  sentAt?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClinicSettings {
  id: string;
  clinicName: string;
  dentistName: string;
  regNumber?: string;
  phone?: string;
  address?: string;
  currency: string;
  autoSms24h: boolean;
  autoSmsPayment: boolean;
  smsTemplateAppointment?: string;
  smsTemplatePayment?: string;
  updatedBy: string;
  updatedAt: string;
}

export type ActiveTab =
  | 'overview'
  | 'patients'
  | 'appointments'
  | 'treatments'
  | 'plans'
  | 'billing'
  | 'prescriptions'
  | 'inventory'
  | 'reminders'
  | 'portal'
  | 'settings';
