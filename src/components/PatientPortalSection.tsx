import {useState} from 'react';
import {
  Calendar,
  Check,
  FileText,
  Printer,
  Receipt,
  Wallet,
  XCircle,
} from 'lucide-react';
import {updateAppointmentStatus} from '../lib/clinicService';
import {formatCurrency, todayISO} from '../lib/validation';
import type {
  Appointment,
  Bill,
  Patient,
  PaymentPlan,
  Prescription,
  TreatmentRecord,
} from '../types/clinic';

interface Props {
  isAdmin: boolean;
  userEmail: string;
  patients: Patient[];
  appointments: Appointment[];
  treatments: TreatmentRecord[];
  paymentPlans: PaymentPlan[];
  bills: Bill[];
  prescriptions: Prescription[];
  clinicName: string;
  currency: string;
  onRefresh: () => Promise<void>;
  onSwitchAccount?: () => Promise<void>;
}

export function PatientPortalSection({
  isAdmin,
  userEmail,
  patients,
  appointments,
  treatments,
  paymentPlans,
  bills,
  prescriptions,
  clinicName,
  currency,
  onRefresh,
  onSwitchAccount,
}: Props) {
  const [previewPatientId, setPreviewPatientId] = useState<string>(patients[0]?.id || '');
  const [archImageOk, setArchImageOk] = useState(true);

  const activePatient = isAdmin
    ? patients.find((p) => p.id === (previewPatientId || patients[0]?.id)) || null
    : patients.find((p) => p.patientEmail.toLowerCase() === userEmail.toLowerCase()) || patients[0] || null;

  const filterByPatient = <T extends {patientId: string; patientEmail: string}>(items: T[]) => {
    if (!activePatient) return [];
    return items.filter(
      (item) =>
        item.patientId === activePatient.id ||
        (activePatient.patientEmail && item.patientEmail.toLowerCase() === activePatient.patientEmail.toLowerCase()),
    );
  };

  const myAppointments = filterByPatient(appointments);
  const myUpcoming = myAppointments.filter((a) => a.date >= todayISO() && a.status !== 'cancelled');
  const myTreatments = filterByPatient(treatments);
  const myPlans = filterByPatient(paymentPlans);
  const myBills = filterByPatient(bills);
  const myRx = filterByPatient(prescriptions);

  const totalPending = myBills.reduce((s, b) => s + Math.max(0, b.totalAmount - b.paidAmount), 0);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
            {clinicName} · Patient Portal
          </p>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
            {activePatient ? `Welcome, ${activePatient.fullName}` : 'Patient Portal'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            View your upcoming dental visits, past bills, active installment plans, and digital prescriptions.
          </p>
        </div>

        {isAdmin && patients.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-500">Preview as patient:</span>
            <select
              value={activePatient?.id || ''}
              onChange={(e) => setPreviewPatientId(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!activePatient ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            No patient records yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Add a patient or load sample data from Overview to preview their upcoming visits, bills, payment plans, and digital prescriptions here.
          </p>
          {onSwitchAccount && (
            <span className="hidden" />
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Upcoming Visits</span>
                <Calendar className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              </div>
              <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {myUpcoming.length}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Outstanding Bills</span>
                <Wallet className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              </div>
              <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatCurrency(totalPending, currency)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Active Prescriptions</span>
                <FileText className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              </div>
              <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {myRx.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Upcoming & Past Appointments */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  My Appointments
                </h3>
              </div>
              {myAppointments.length === 0 ? (
                <div className="p-6 text-xs text-slate-500">No appointments recorded.</div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {myAppointments.map((apt) => (
                    <div key={apt.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {apt.procedure}
                        </p>
                        <p className="text-xs font-mono text-slate-500 tabular-nums">
                          {apt.date} · {apt.time} · <span className="capitalize">{apt.status}</span>
                        </p>
                      </div>
                      {(apt.status === 'scheduled' || apt.status === 'confirmed') && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          {apt.status === 'scheduled' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await updateAppointmentStatus(apt.id, 'confirmed');
                                await onRefresh();
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-teal-700 text-white text-xs"
                            >
                              <Check className="w-3 h-3" />
                              Confirm
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              await updateAppointmentStatus(apt.id, 'cancelled');
                              await onRefresh();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                          >
                            <XCircle className="w-3 h-3" />
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Past Bills & Money Plans */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Past Bills &amp; Money Plans
                </h3>
                <Receipt className="w-4 h-4 text-slate-400" />
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {myPlans.map((plan) => (
                  <div key={plan.id} className="px-5 py-3.5 flex items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-800/30">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        Plan: {plan.title}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {plan.paidInstallments}/{plan.installmentCount} installments · Next due: {plan.nextDueDate || 'Paid'}
                      </p>
                    </div>
                    <p className="text-xs font-mono tabular-nums font-semibold">
                      {formatCurrency(plan.paidAmount, currency)} / {formatCurrency(plan.totalAmount, currency)}
                    </p>
                  </div>
                ))}
                {myBills.length === 0 && myPlans.length === 0 ? (
                  <div className="p-6 text-xs text-slate-500">No invoices or money plans yet.</div>
                ) : (
                  myBills.map((bill) => (
                    <div key={bill.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white font-mono">
                          {bill.invoiceNumber} · {bill.issuedDate}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{bill.itemsSummary}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {formatCurrency(bill.totalAmount, currency)}
                        </p>
                        <p className="text-[11px] capitalize text-slate-500">
                          {bill.status} (Paid {formatCurrency(bill.paidAmount, currency)})
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Prescriptions + Dental Arch Reference */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Digital Prescriptions &amp; Treatment Notes
                </h3>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium no-print"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Summary
                </button>
              </div>
              {myRx.length === 0 && myTreatments.length === 0 ? (
                <p className="text-xs text-slate-500">No prescriptions or treatments recorded yet.</p>
              ) : (
                <div className="space-y-4">
                  {myRx.map((rx) => (
                    <div key={rx.id} className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
                      <div className="flex justify-between text-xs">
                        <strong className="font-mono">{rx.rxNumber}</strong>
                        <span className="text-slate-500 font-mono">{rx.issuedDate}</span>
                      </div>
                      <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                        Diagnosis: {rx.diagnosis}
                      </p>
                      <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                        {rx.medications.map((m, idx) => (
                          <li key={idx}>
                            {m.drugName} — {m.dosage} · {m.frequency} · {m.duration}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  {myTreatments.map((t) => (
                    <div key={t.id} className="border-t border-slate-100 dark:border-slate-800 pt-3 text-xs flex justify-between gap-4">
                      <div>
                        <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">Tooth #{t.toothNumber}</span>
                        <span className="mx-1.5">·</span>
                        <span className="font-medium text-slate-900 dark:text-white">{t.procedure}</span>
                        <p className="text-slate-500 mt-0.5">{t.diagnosis}</p>
                      </div>
                      <span className="font-mono text-slate-500 shrink-0">{t.performedDate}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                FDI Dental Arch Reference
              </h3>
              <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 aspect-[4/3] bg-slate-50">
                {archImageOk ? (
                  <img
                    src="/src/assets/images/dental_arch_diagram_1796918950255.jpg"
                    alt="Upper and lower dental arch numbering reference"
                    referrerPolicy="no-referrer"
                    onError={() => setArchImageOk(false)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-4 text-xs text-slate-500">
                    Upper Q1 (18–11) / Q2 (21–28) · Lower Q4 (48–41) / Q3 (31–38)
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Use this tooth numbering guide when reviewing your treatment history above.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
