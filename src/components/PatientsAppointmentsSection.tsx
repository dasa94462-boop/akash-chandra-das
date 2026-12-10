import {useState} from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CalendarPlus,
  Check,
  Download,
  Edit3,
  List,
  MessageCircle,
  Phone,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import {
  createAppointment,
  createPatient,
  updateAppointmentStatus,
  updatePatient,
} from '../lib/clinicService';
import {todayISO} from '../lib/validation';
import type {
  Appointment,
  AppointmentStatus,
  Gender,
  Patient,
  TreatmentRecord,
} from '../types/clinic';

interface PatientsProps {
  patients: Patient[];
  treatments: TreatmentRecord[];
  appointments: Appointment[];
  onRefresh: () => Promise<void>;
}

export function PatientsSection({patients, treatments, appointments, onRefresh}: PatientsProps) {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<Gender>('unspecified');
  const [bloodGroup, setBloodGroup] = useState('');
  const [address, setAddress] = useState('');
  const [allergies, setAllergies] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setFullName('');
    setPhone('');
    setPatientEmail('');
    setDateOfBirth('');
    setGender('unspecified');
    setBloodGroup('');
    setAddress('');
    setAllergies('');
    setMedicalNotes('');
    setEmergencyContact('');
    setShowForm(false);
  };

  const openEdit = (p: Patient) => {
    setEditingId(p.id);
    setFullName(p.fullName);
    setPhone(p.phone);
    setPatientEmail(p.patientEmail);
    setDateOfBirth(p.dateOfBirth || '');
    setGender(p.gender);
    setBloodGroup(p.bloodGroup || '');
    setAddress(p.address || '');
    setAllergies(p.allergies || '');
    setMedicalNotes(p.medicalNotes || '');
    setEmergencyContact(p.emergencyContact || '');
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        await updatePatient(editingId, {
          fullName,
          phone,
          patientEmail,
          dateOfBirth,
          gender,
          bloodGroup,
          address,
          allergies,
          medicalNotes,
          emergencyContact,
        });
      } else {
        await createPatient({
          fullName,
          phone,
          patientEmail,
          dateOfBirth,
          gender,
          bloodGroup,
          address,
          allergies,
          medicalNotes,
          emergencyContact,
        });
      }
      resetForm();
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const filtered = patients.filter((p) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      p.fullName.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q) ||
      p.patientEmail.toLowerCase().includes(q)
    );
  });

  const exportPatientsCsv = () => {
    const headers = ['Full Name', 'Phone', 'Portal Email', 'DOB', 'Gender', 'Blood Group', 'Allergies', 'Medical Notes'];
    const rows = patients.map((p) =>
      [p.fullName, p.phone, p.patientEmail, p.dateOfBirth || '', p.gender, p.bloodGroup || '', p.allergies || '', p.medicalNotes || '']
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dental-patients-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient by name, phone, or portal email..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={exportPatientsCsv}
            disabled={patients.length === 0}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            Register Patient
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {editingId ? 'Edit Patient Record' : 'New Patient Registration'}
            </h3>
            <button type="button" onClick={resetForm} className="text-slate-400 hover:text-slate-700">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Full Name *</span>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Marcus Vance"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Phone (SMS / WhatsApp) *</span>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+15551234567"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Patient Email</span>
              <input
                type="email"
                value={patientEmail}
                onChange={(e) => setPatientEmail(e.target.value)}
                placeholder="patient@example.com"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Date of Birth</span>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Gender</span>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="unspecified">Unspecified</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Blood Group</span>
              <input
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                placeholder="O+, A-, etc."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              <span>Allergies / Clinical Alerts</span>
              <input
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="Penicillin, Latex, Local anesthetic notes..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Emergency Contact</span>
              <input
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="Name · Phone"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-3">
              <span>Address &amp; Medical History Notes</span>
              <textarea
                rows={2}
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                placeholder="Systemic conditions, ongoing medications, dental history..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Patient'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Patient Directory ({filtered.length})
            </h3>
          </div>
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No matching patient records found.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelectedPatient(p)}
                  className={`px-5 py-3.5 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                    selectedPatient?.id === p.id
                      ? 'bg-teal-50/70 dark:bg-teal-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {p.fullName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      <span className="font-mono">{p.phone}</span>
                      {p.patientEmail ? ` · ${p.patientEmail}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {p.allergies && p.allergies.toLowerCase() !== 'none reported' && (
                      <span className="text-xs text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Alert
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(p);
                      }}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Edit patient"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected Patient Summary Panel */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          {selectedPatient ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {selectedPatient.fullName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedPatient.gender} · DOB {selectedPatient.dateOfBirth || 'N/A'} · Blood {selectedPatient.bloodGroup || 'N/A'}
                  </p>
                </div>
                <a
                  href={`tel:${selectedPatient.phone}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call
                </a>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2 text-xs">
                <p className="text-slate-600 dark:text-slate-300">
                  <strong className="text-slate-900 dark:text-white">Allergies:</strong> {selectedPatient.allergies || 'None recorded'}
                </p>
                <p className="text-slate-600 dark:text-slate-300">
                  <strong className="text-slate-900 dark:text-white">Medical Notes:</strong> {selectedPatient.medicalNotes || 'No clinical notes recorded.'}
                </p>
                <p className="text-slate-600 dark:text-slate-300">
                  <strong className="text-slate-900 dark:text-white">Portal Access:</strong>{' '}
                  {selectedPatient.patientEmail || 'No portal email linked (edit to enable patient login)'}
                </p>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Recent Clinical Activity
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {appointments.filter((a) => a.patientId === selectedPatient.id).length} appointments ·{' '}
                  {treatments.filter((t) => t.patientId === selectedPatient.id).length} treatments logged
                </p>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              Select a patient from the directory to review allergies, portal link, and treatment counts.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface AppointmentsProps {
  patients: Patient[];
  appointments: Appointment[];
  autoSms24h: boolean;
  clinicName: string;
  onRefresh: () => Promise<void>;
}

export function AppointmentsSection({
  patients,
  appointments,
  autoSms24h,
  clinicName,
  onRefresh,
}: AppointmentsProps) {
  const [filterStatus, setFilterStatus] = useState<'all' | AppointmentStatus>('all');
  const [viewMode, setViewMode] = useState<'table' | 'agenda'>('table');
  const [agendaDate, setAgendaDate] = useState(todayISO());
  const [showForm, setShowForm] = useState(false);
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState('10:00');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [chairNumber, setChairNumber] = useState('Chair 1');
  const [procedure, setProcedure] = useState('');
  const [notes, setNotes] = useState('');
  const [autoQueueSms, setAutoQueueSms] = useState(autoSms24h);
  const [saving, setSaving] = useState(false);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === (patientId || patients[0]?.id));
    if (!pat || !procedure.trim()) return;
    setSaving(true);
    try {
      await createAppointment(
        {
          patientId: pat.id,
          patientName: pat.fullName,
          patientPhone: pat.phone,
          patientEmail: pat.patientEmail,
          chairNumber,
          date,
          time,
          durationMinutes,
          procedure,
          status: 'scheduled',
          notes,
          reminderSent: false,
        },
        autoQueueSms,
        clinicName,
      );
      setProcedure('');
      setNotes('');
      setShowForm(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    await updateAppointmentStatus(id, status);
    await onRefresh();
  };

  const filtered = appointments.filter((a) =>
    filterStatus === 'all' ? true : a.status === filterStatus,
  );
  const agendaItems = filtered
    .filter((a) => a.date === agendaDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const getWhatsAppHref = (apt: Appointment) => {
    const cleanPhone = (apt.patientPhone || '').replace(/[^\d]/g, '');
    const text = `Reminder from ${clinicName}: Hi ${apt.patientName}, your appointment (${apt.procedure}) is scheduled on ${apt.date} at ${apt.time}.`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
            {(['all', 'scheduled', 'confirmed', 'in-chair', 'completed', 'cancelled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                  filterStatus === st
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('agenda')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md ${
                viewMode === 'agenda'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              Day Agenda
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          disabled={patients.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap"
        >
          <CalendarPlus className="w-4 h-4" />
          Book Appointment
        </button>
      </div>

      {patients.length === 0 && (
        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-800">
          Register at least one patient in the Patients tab before booking an appointment.
        </div>
      )}

      {showForm && patients.length > 0 && (
        <form
          onSubmit={handleBook}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Schedule Dental Appointment
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
              <span>Date *</span>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Time *</span>
              <input
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              <span>Procedure / Chief Complaint *</span>
              <input
                required
                value={procedure}
                onChange={(e) => setProcedure(e.target.value)}
                placeholder="e.g., Root Canal Consultation, Composite Filling #16"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Chair</span>
                <input
                  value={chairNumber}
                  onChange={(e) => setChairNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Duration (min)</span>
                <input
                  type="number"
                  min={10}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </label>
            </div>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-3">
              <span>Preparation Notes</span>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Pre-op X-ray needed, anesthesia prep..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoQueueSms}
              onChange={(e) => setAutoQueueSms(e.target.checked)}
              className="rounded border-slate-300 text-teal-700"
            />
            Automatically schedule 24-hour SMS reminder in Reminders Queue
          </label>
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
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-60"
            >
              {saving ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      )}

      {viewMode === 'agenda' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              Chair Agenda · {agendaDate}
            </h4>
            <input
              type="date"
              value={agendaDate}
              onChange={(e) => setAgendaDate(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
          {agendaItems.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No appointments scheduled for {agendaDate}.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {agendaItems.map((apt) => (
                <div key={apt.id} className="py-3.5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-20 font-mono text-xs tabular-nums">
                      <div className="font-semibold text-slate-900 dark:text-white">{apt.time}</div>
                      <div className="text-slate-500">{apt.durationMinutes} min</div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {apt.patientName} · <span className="text-xs text-teal-700 dark:text-teal-400">{apt.chairNumber || 'Chair 1'}</span>
                      </p>
                      <p className="text-xs text-slate-500">{apt.procedure}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {apt.patientPhone && (
                      <a
                        href={getWhatsAppHref(apt)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                        WhatsApp
                      </a>
                    )}
                    <span className="text-xs capitalize text-slate-600 dark:text-slate-300">{apt.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">Date &amp; Time</th>
                <th className="py-3 px-4 font-medium">Patient</th>
                <th className="py-3 px-4 font-medium">Procedure &amp; Chair</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Workflow Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No appointments match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                      <div className="font-medium text-slate-900 dark:text-white">{apt.date}</div>
                      <div className="text-slate-500">{apt.time} · {apt.durationMinutes}m</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 dark:text-white">{apt.patientName}</div>
                      <div className="text-xs text-slate-500 font-mono">{apt.patientPhone}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-900 dark:text-slate-100">{apt.procedure}</div>
                      <div className="text-xs text-slate-500">{apt.chairNumber || 'Chair 1'}</div>
                    </td>
                    <td className="py-3 px-4 text-xs capitalize">
                      <span
                        className={
                          apt.status === 'completed'
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : apt.status === 'cancelled' || apt.status === 'no-show'
                            ? 'text-red-700 dark:text-red-400 font-medium'
                            : 'text-teal-700 dark:text-teal-400 font-medium'
                        }
                      >
                        {apt.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                      {apt.patientPhone && (
                        <a
                          href={getWhatsAppHref(apt)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Send WhatsApp reminder"
                        >
                          <MessageCircle className="w-3 h-3 text-teal-700 dark:text-teal-400" />
                          WhatsApp
                        </a>
                      )}
                      {apt.status === 'scheduled' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(apt.id, 'confirmed')}
                          className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Confirm
                        </button>
                      )}
                      {(apt.status === 'scheduled' || apt.status === 'confirmed') && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(apt.id, 'in-chair')}
                          className="px-2.5 py-1 rounded border border-teal-200 dark:border-teal-800 text-xs text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950"
                        >
                          Seat in Chair
                        </button>
                      )}
                      {apt.status !== 'completed' && apt.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(apt.id, 'completed')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-teal-700 text-white text-xs hover:bg-teal-800"
                        >
                          <Check className="w-3 h-3" />
                          Complete
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
