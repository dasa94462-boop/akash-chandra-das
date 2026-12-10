import {
  AlertCircle,
  Calendar,
  ChevronRight,
  Database,
  Package,
  Plus,
  Send,
  Users,
  Wallet,
} from 'lucide-react';
import {formatCurrency, todayISO} from '../lib/validation';
import type {
  ActiveTab,
  Appointment,
  Bill,
  InventoryItem,
  Patient,
  PaymentPlan,
  SmsReminder,
} from '../types/clinic';

interface Props {
  patients: Patient[];
  appointments: Appointment[];
  paymentPlans: PaymentPlan[];
  bills: Bill[];
  inventory: InventoryItem[];
  smsReminders: SmsReminder[];
  currency: string;
  onNavigate: (tab: ActiveTab) => void;
  onSeedSample: () => Promise<void>;
  seeding: boolean;
}

export function OverviewSection({
  patients,
  appointments,
  paymentPlans,
  bills,
  inventory,
  smsReminders,
  currency,
  onNavigate,
  onSeedSample,
  seeding,
}: Props) {
  const today = todayISO();
  const todaysAppointments = appointments.filter((a) => a.date === today && a.status !== 'cancelled');
  const lowStockItems = inventory.filter((item) => item.quantity <= item.minThreshold);
  const outstandingBalance = bills.reduce(
    (sum, b) => sum + Math.max(0, b.totalAmount - b.paidAmount),
    0,
  );
  const totalCollected = bills.reduce((sum, b) => sum + b.paidAmount, 0);
  const scheduledSms = smsReminders.filter((s) => s.status === 'scheduled');
  const activePlans = paymentPlans.filter((p) => p.status === 'active' || p.status === 'overdue');

  return (
    <div className="space-y-6">
      {patients.length === 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Welcome to your Dental Chamber Workspace
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Start by adding your first patient, or load sample clinical records to test appointments, tooth charts, money plans, prescriptions, and SMS reminders immediately.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('patients')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Patient
            </button>
            <button
              type="button"
              onClick={onSeedSample}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap"
            >
              <Database className="w-4 h-4" />
              {seeding ? 'Loading Sample Data...' : 'Load Sample Clinic Data'}
            </button>
          </div>
        </div>
      )}

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('patients')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-teal-600 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Registered Patients</span>
            <Users className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {patients.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Active chamber directory
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('appointments')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-teal-600 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Today&apos;s Appointments</span>
            <Calendar className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {todaysAppointments.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {appointments.length} total scheduled
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('billing')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-teal-600 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Collected / Due</span>
            <Wallet className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(totalCollected, currency)}
          </p>
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-400 tabular-nums">
            {formatCurrency(outstandingBalance, currency)} pending balance
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('inventory')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-teal-600 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Inventory &amp; SMS Queue</span>
            <Package className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {lowStockItems.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Low stock alerts · {scheduledSms.length} SMS queued
          </p>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Chair Schedule */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Upcoming &amp; Today&apos;s Chair Schedule
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sorted by appointment date
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('appointments')}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
            >
              View All
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {appointments.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No appointments booked yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {appointments.slice(0, 6).map((apt) => (
                <div key={apt.id} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {apt.patientName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {apt.procedure} · {apt.chairNumber || 'Chair 1'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {apt.date} · {apt.time}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                      {apt.status} {apt.reminderSent ? '· SMS Sent' : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Operational Alerts */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Active Money Plans
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('plans')}
                className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
              >
                Manage
              </button>
            </div>
            {activePlans.length === 0 ? (
              <div className="p-6 text-xs text-slate-500">No active installment plans.</div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {activePlans.slice(0, 4).map((plan) => (
                  <div key={plan.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 dark:text-white truncate">
                        {plan.patientName} — {plan.title}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {plan.paidInstallments}/{plan.installmentCount} installments · Next: {plan.nextDueDate || 'Scheduled'}
                      </p>
                    </div>
                    <p className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-white shrink-0">
                      {formatCurrency(plan.paidAmount, currency)} / {formatCurrency(plan.totalAmount, currency)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Inventory &amp; Reminder Alerts
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('reminders')}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
              >
                <Send className="w-3 h-3" />
                Reminders
              </button>
            </div>
            <div className="p-5 space-y-3">
              {lowStockItems.length === 0 && scheduledSms.length === 0 ? (
                <p className="text-xs text-slate-500">All supplies nominal and no pending reminders.</p>
              ) : (
                <>
                  {lowStockItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-amber-800 dark:text-amber-300 font-medium">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        Low stock: {item.name}
                      </span>
                      <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {item.quantity} {item.unit}
                      </span>
                    </div>
                  ))}
                  {scheduledSms.slice(0, 3).map((rem) => (
                    <div key={rem.id} className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                      <span className="truncate">SMS queued: {rem.patientName}</span>
                      <span className="font-mono tabular-nums text-slate-500 shrink-0">{rem.scheduledFor}</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
