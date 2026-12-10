import {useEffect, useRef, useState} from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  MessageSquare,
  Plus,
  Send,
  Upload,
} from 'lucide-react';
import {
  createSmsReminder,
  dispatchSmsReminder,
  exportClinicBackupJson,
  importClinicBackupJson,
  saveClinicSettings,
} from '../lib/clinicService';
import {todayISO} from '../lib/validation';
import type {
  ClinicSettings,
  Patient,
  ReminderChannel,
  ReminderType,
  SmsReminder,
} from '../types/clinic';

interface RemindersProps {
  patients: Patient[];
  reminders: SmsReminder[];
  clinicName: string;
  onRefresh: () => Promise<void>;
}

export function RemindersSection({patients, reminders, clinicName, onRefresh}: RemindersProps) {
  const [gatewayConfigured, setGatewayConfigured] = useState<boolean | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [type, setType] = useState<ReminderType>('appointment-24h');
  const [channel, setChannel] = useState<ReminderChannel>('sms');
  const [scheduledFor, setScheduledFor] = useState(todayISO());
  const [message, setMessage] = useState('');
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/sms/status')
      .then((r) => r.json())
      .then((d: {configured?: boolean}) => setGatewayConfigured(Boolean(d.configured)))
      .catch(() => setGatewayConfigured(false));
  }, []);

  const handleQueue = async (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === (patientId || patients[0]?.id));
    if (!pat || !message.trim()) return;
    await createSmsReminder({
      patientId: pat.id,
      patientName: pat.fullName,
      patientPhone: pat.phone,
      patientEmail: pat.patientEmail,
      type,
      message,
      scheduledFor,
      status: 'scheduled',
      channel,
    });
    setMessage('');
    setShowForm(false);
    await onRefresh();
  };

  const handleSend = async (rem: SmsReminder) => {
    setSendingId(rem.id);
    setDispatchNotice(null);
    try {
      const result = await dispatchSmsReminder(rem);
      if (result.error) {
        setDispatchNotice(`Dispatch error: ${result.error}`);
      } else if (result.mode === 'twilio') {
        setDispatchNotice(`SMS sent via Twilio gateway to ${rem.patientName} (${rem.patientPhone}).`);
      } else {
        setDispatchNotice(
          `Marked dispatched for ${rem.patientName}. Use Device SMS or WhatsApp buttons to open your messaging app directly.`,
        );
      }
      await onRefresh();
    } finally {
      setSendingId(null);
    }
  };

  const prefillTemplate = (nextType: ReminderType) => {
    setType(nextType);
    const pat = patients.find((p) => p.id === (patientId || patients[0]?.id));
    const name = pat?.fullName || 'Patient';
    if (nextType === 'payment-due') {
      setMessage(`Hello ${name}, gentle reminder from ${clinicName} regarding your upcoming dental installment due on ${scheduledFor}.`);
    } else if (nextType === 'follow-up') {
      setMessage(`Hello ${name}, ${clinicName} checking in on your dental recovery. Please book your follow-up visit if you have any sensitivity.`);
    } else {
      setMessage(`Reminder from ${clinicName}: Hi ${name}, please confirm your dental appointment scheduled for ${scheduledFor}.`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Automated SMS &amp; WhatsApp Reminders
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Gateway Status:{' '}
            {gatewayConfigured === null
              ? 'Checking...'
              : gatewayConfigured
              ? 'Twilio SMS Gateway Connected'
              : 'Device SMS / WhatsApp Launch Mode'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowForm((v) => !v);
            if (!message) prefillTemplate('appointment-24h');
          }}
          disabled={patients.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Schedule Reminder
        </button>
      </div>

      {dispatchNotice && (
        <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900 text-xs text-teal-900 dark:text-teal-200">
          {dispatchNotice}
        </div>
      )}

      {showForm && patients.length > 0 && (
        <form
          onSubmit={handleQueue}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Patient *</span>
              <select
                value={patientId || patients[0]?.id}
                onChange={(e) => setPatientId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.phone})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Reminder Type</span>
              <select
                value={type}
                onChange={(e) => prefillTemplate(e.target.value as ReminderType)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="appointment-24h">24h Appointment</option>
                <option value="appointment-2h">2h Appointment</option>
                <option value="payment-due">Money Plan / Bill Due</option>
                <option value="follow-up">Post-Op Follow-up</option>
                <option value="rx-refill">Rx / Care Check</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Channel</span>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as ReminderChannel)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="sms">SMS</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Scheduled Date</span>
              <input
                type="date"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2 lg:col-span-4">
              <span>Message Text *</span>
              <textarea
                required
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
            >
              Queue Reminder
            </button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
        {reminders.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No SMS reminders scheduled yet. Booking an appointment with auto-SMS enabled adds one automatically.
          </div>
        ) : (
          reminders.map((rem) => {
            const cleanDigits = rem.patientPhone.replace(/[^\d+]/g, '');
            const smsHref = `sms:${cleanDigits}?body=${encodeURIComponent(rem.message)}`;
            const waHref = `https://wa.me/${cleanDigits.replace(/\+/g, '')}?text=${encodeURIComponent(rem.message)}`;

            return (
              <div key={rem.id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">
                      {rem.patientName}
                    </span>
                    <span className="font-mono text-slate-500">{rem.patientPhone}</span>
                    <span aria-hidden="true">·</span>
                    <span className="uppercase text-slate-500">{rem.channel}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        rem.status === 'sent'
                          ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                          : rem.status === 'failed'
                          ? 'text-red-700 dark:text-red-400 font-medium'
                          : 'text-amber-700 dark:text-amber-400 font-medium'
                      }
                    >
                      {rem.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {rem.message}
                  </p>
                  <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                    Scheduled: {rem.scheduledFor} {rem.sentAt ? `· Dispatched: ${rem.sentAt.slice(0, 16).replace('T', ' ')}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={smsHref}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Device SMS
                  </a>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                  {rem.status !== 'sent' ? (
                    <button
                      type="button"
                      disabled={sendingId === rem.id}
                      onClick={() => handleSend(rem)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {sendingId === rem.id ? 'Sending...' : 'Dispatch Now'}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Dispatched
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

interface SettingsProps {
  settings: ClinicSettings | null;
  onRefresh: () => Promise<void>;
  onOpenInstall: () => void;
}

export function SettingsSection({settings, onRefresh, onOpenInstall}: SettingsProps) {
  const [clinicName, setClinicName] = useState(settings?.clinicName || 'Dentora Dental Chamber');
  const [dentistName, setDentistName] = useState(settings?.dentistName || 'Dr. Akash Das, BDS');
  const [regNumber, setRegNumber] = useState(settings?.regNumber || 'DCI-48291');
  const [phone, setPhone] = useState(settings?.phone || '');
  const [address, setAddress] = useState(settings?.address || '');
  const [currency, setCurrency] = useState(settings?.currency || '$');
  const [autoSms24h, setAutoSms24h] = useState(settings?.autoSms24h ?? true);
  const [autoSmsPayment, setAutoSmsPayment] = useState(settings?.autoSmsPayment ?? true);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await saveClinicSettings({
        clinicName,
        dentistName,
        regNumber,
        phone,
        address,
        currency,
        autoSms24h,
        autoSmsPayment,
        smsTemplateAppointment: settings?.smsTemplateAppointment || '',
        smsTemplatePayment: settings?.smsTemplatePayment || '',
      });
      setSavedNotice(true);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadBackup = () => {
    const json = exportClinicBackupJson();
    const blob = new Blob([json], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dentora-chamber-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice('Backup file downloaded to your device.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const summary = importClinicBackupJson(text);
      await onRefresh();
      setBackupNotice(`Restored ${summary.patients} patients and ${summary.bills} bills from backup.`);
    } catch (err) {
      setBackupNotice(err instanceof Error ? err.message : 'Unable to read backup file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Phone, Tablet, Laptop &amp; Desktop Install
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Install Dentora Chamber as a standalone app or export Android APK, Windows, and macOS packages.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenInstall}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Install / Export Apps
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Local Backup &amp; Device Transfer
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              All chamber records are stored locally on this device for free offline use. Download a backup file anytime or restore it on another device.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export Backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Restore Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>
        {backupNotice && (
          <p className="text-xs text-teal-700 dark:text-teal-400 font-medium">
            {backupNotice}
          </p>
        )}
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
      >
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Chamber Profile &amp; Automation Preferences
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Dental Chamber Name *</span>
            <input
              required
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Lead Dentist Name *</span>
            <input
              required
              value={dentistName}
              onChange={(e) => setDentistName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Dental Council Reg No.</span>
            <input
              value={regNumber}
              onChange={(e) => setRegNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Chamber Phone</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Currency Symbol</span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="$">$ (USD)</option>
              <option value="₹">₹ (INR)</option>
              <option value="৳">৳ (BDT)</option>
              <option value="€">€ (EUR)</option>
              <option value="£">£ (GBP)</option>
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Chamber Address</span>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </label>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoSms24h}
              onChange={(e) => setAutoSms24h(e.target.checked)}
              className="rounded border-slate-300 text-teal-700"
            />
            Queue 24-hour SMS reminder automatically when booking appointments
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoSmsPayment}
              onChange={(e) => setAutoSmsPayment(e.target.checked)}
              className="rounded border-slate-300 text-teal-700"
            />
            Enable payment due reminder templates for money plans
          </label>
        </div>

        <div className="flex items-center justify-between pt-2">
          {savedNotice ? (
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              Settings saved on this device.
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Chamber Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
