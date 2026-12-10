import {useCallback, useEffect, useState} from 'react';
import {
  Activity,
  Calendar,
  CreditCard,
  Download,
  FileText,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Receipt,
  Settings,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {ClinicalTreatmentsSection} from './components/ClinicalTreatmentsSection';
import {ErrorBoundary} from './components/ErrorBoundary';
import {BillingSection, PaymentPlansSection} from './components/FinancialsSection';
import {OfflineBanner} from './components/OfflineBanner';
import {OverviewSection} from './components/OverviewSection';
import {PatientPortalSection} from './components/PatientPortalSection';
import {AppointmentsSection, PatientsSection} from './components/PatientsAppointmentsSection';
import {InventorySection, PrescriptionsSection} from './components/PrescriptionsInventorySection';
import {PWAInstallModal} from './components/PWAInstallModal';
import {RemindersSection, SettingsSection} from './components/RemindersSettingsSection';
import {
  fetchClinicSnapshot,
  loadClinicSettings,
  seedSampleClinicData,
} from './lib/clinicService';
import type {
  ActiveTab,
  Appointment,
  Bill,
  ClinicSettings,
  InventoryItem,
  Patient,
  PaymentPlan,
  Prescription,
  SmsReminder,
  TreatmentRecord,
} from './types/clinic';

const NAV_ITEMS: Array<{id: ActiveTab; label: string; icon: typeof LayoutDashboard}> = [
  {id: 'overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'patients', label: 'Patients', icon: Users},
  {id: 'appointments', label: 'Appointments', icon: Calendar},
  {id: 'treatments', label: 'Treatments', icon: Activity},
  {id: 'plans', label: 'Money Plans', icon: CreditCard},
  {id: 'billing', label: 'Billing', icon: Receipt},
  {id: 'prescriptions', label: 'Prescriptions', icon: FileText},
  {id: 'inventory', label: 'Inventory', icon: Package},
  {id: 'reminders', label: 'SMS Reminders', icon: MessageSquare},
  {id: 'portal', label: 'Patient Portal', icon: UserCheck},
  {id: 'settings', label: 'Settings', icon: Settings},
];

function DentalWorkspaceApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [ready, setReady] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [avatarOk, setAvatarOk] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  const [settings, setSettings] = useState<ClinicSettings | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [treatments, setTreatments] = useState<TreatmentRecord[]>([]);
  const [paymentPlans, setPaymentPlans] = useState<PaymentPlan[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [smsReminders, setSmsReminders] = useState<SmsReminder[]>([]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const refreshData = useCallback(async () => {
    const [cfg, snapshot] = await Promise.all([
      loadClinicSettings(),
      fetchClinicSnapshot(),
    ]);
    setSettings(cfg);
    setPatients(snapshot.patients);
    setAppointments(snapshot.appointments);
    setTreatments(snapshot.treatments);
    setPaymentPlans(snapshot.paymentPlans);
    setBills(snapshot.bills);
    setPrescriptions(snapshot.prescriptions);
    setInventory(snapshot.inventory);
    setSmsReminders(snapshot.smsReminders);
    setReady(true);
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedSampleClinicData();
      await refreshData();
    } finally {
      setSeeding(false);
    }
  };

  const clinicName = settings?.clinicName || 'Dentora Dental Chamber';
  const dentistName = settings?.dentistName || 'Dr. Akash Das, BDS';
  const currency = settings?.currency || '$';
  const currentNavLabel =
    NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'Overview';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 no-print">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <p className="text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {clinicName}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {dentistName}
          </p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => setInstallModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            Install / Export App
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col z-10">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-bold text-slate-900 dark:text-white truncate">{clinicName}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setInstallModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <Download className="w-3.5 h-3.5" />
                Install / Export App
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 h-14 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
              <span className="hidden sm:inline">{clinicName} / </span>
              <span className="text-slate-900 dark:text-white font-semibold">
                {currentNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setInstallModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Get App</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle theme"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 bg-teal-700 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {avatarOk ? (
                <img
                  src="/src/assets/images/dentist_avatar_1796918950229.jpg"
                  alt={dentistName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarOk(false)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>DC</span>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 pb-20 lg:pb-8 max-w-7xl w-full mx-auto space-y-4">
          {!ready ? (
            <div className="space-y-4">
              <div className="h-24 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
              <div className="h-64 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
            </div>
          ) : (
            <>
              {activeTab === 'portal' && (
                <PatientPortalSection
                  isAdmin={true}
                  userEmail=""
                  patients={patients}
                  appointments={appointments}
                  treatments={treatments}
                  paymentPlans={paymentPlans}
                  bills={bills}
                  prescriptions={prescriptions}
                  clinicName={clinicName}
                  currency={currency}
                  onRefresh={refreshData}
                />
              )}

              {activeTab === 'overview' && (
                <OverviewSection
                  patients={patients}
                  appointments={appointments}
                  paymentPlans={paymentPlans}
                  bills={bills}
                  inventory={inventory}
                  smsReminders={smsReminders}
                  currency={currency}
                  onNavigate={setActiveTab}
                  onSeedSample={handleSeed}
                  seeding={seeding}
                />
              )}

              {activeTab === 'patients' && (
                <PatientsSection
                  patients={patients}
                  treatments={treatments}
                  appointments={appointments}
                  onRefresh={refreshData}
                />
              )}

              {activeTab === 'appointments' && (
                <AppointmentsSection
                  patients={patients}
                  appointments={appointments}
                  autoSms24h={settings?.autoSms24h ?? true}
                  clinicName={clinicName}
                  onRefresh={refreshData}
                />
              )}

              {activeTab === 'treatments' && (
                <ClinicalTreatmentsSection
                  patients={patients}
                  treatments={treatments}
                  dentistName={dentistName}
                  currency={currency}
                  onRefresh={refreshData}
                />
              )}

              {activeTab === 'plans' && (
                <PaymentPlansSection
                  patients={patients}
                  paymentPlans={paymentPlans}
                  currency={currency}
                  onRefresh={refreshData}
                />
              )}

              {activeTab === 'billing' && (
                <BillingSection
                  patients={patients}
                  bills={bills}
                  currency={currency}
                  clinicName={clinicName}
                  onRefresh={refreshData}
                />
              )}

              {activeTab === 'prescriptions' && (
                <PrescriptionsSection
                  patients={patients}
                  prescriptions={prescriptions}
                  clinicName={clinicName}
                  dentistName={dentistName}
                  regNumber={settings?.regNumber || ''}
                  clinicPhone={settings?.phone || ''}
                  onRefresh={refreshData}
                />
              )}

              {activeTab === 'inventory' && (
                <InventorySection
                  inventory={inventory}
                  currency={currency}
                  onRefresh={refreshData}
                />
              )}

              {activeTab === 'reminders' && (
                <RemindersSection
                  patients={patients}
                  reminders={smsReminders}
                  clinicName={clinicName}
                  onRefresh={refreshData}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsSection
                  settings={settings}
                  onRefresh={refreshData}
                  onOpenInstall={() => setInstallModalOpen(true)}
                />
              )}
            </>
          )}
        </main>

        {/* Compact Mobile Bottom Thumb Navigation (<=15% viewport height cap) */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 no-print">
          {(
            [
              {id: 'overview', label: 'Home', icon: LayoutDashboard},
              {id: 'patients', label: 'Patients', icon: Users},
              {id: 'appointments', label: 'Schedule', icon: Calendar},
              {id: 'billing', label: 'Billing', icon: Receipt},
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center text-[10px] font-medium ${
                  active
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center text-[10px] font-medium text-slate-500 dark:text-slate-400"
          >
            <Menu className="w-4 h-4 mb-0.5" />
            <span>More</span>
          </button>
        </nav>
      </div>

      <PWAInstallModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
      />
      <OfflineBanner />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DentalWorkspaceApp />
    </ErrorBoundary>
  );
}
