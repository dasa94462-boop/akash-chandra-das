import {useState} from 'react';
import {CheckCircle2, Plus} from 'lucide-react';
import {DentalChart} from './DentalChart';
import {createTreatmentRecord, updateTreatmentStatus} from '../lib/clinicService';
import {formatCurrency, todayISO} from '../lib/validation';
import type {Patient, TreatmentRecord, TreatmentStatus} from '../types/clinic';

interface Props {
  patients: Patient[];
  treatments: TreatmentRecord[];
  dentistName: string;
  currency: string;
  onRefresh: () => Promise<void>;
}

export function ClinicalTreatmentsSection({
  patients,
  treatments,
  dentistName,
  currency,
  onRefresh,
}: Props) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>('all');
  const [selectedTooth, setSelectedTooth] = useState('46');
  const [showForm, setShowForm] = useState(false);

  const [formPatientId, setFormPatientId] = useState(patients[0]?.id || '');
  const [surface, setSurface] = useState('Occlusal');
  const [diagnosis, setDiagnosis] = useState('');
  const [procedure, setProcedure] = useState('');
  const [fee, setFee] = useState('150');
  const [status, setStatus] = useState<TreatmentStatus>('completed');
  const [performedDate, setPerformedDate] = useState(todayISO());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const patientFilteredTreatments = treatments.filter((t) =>
    selectedPatientId === 'all' ? true : t.patientId === selectedPatientId,
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === (formPatientId || patients[0]?.id));
    if (!pat || !diagnosis.trim() || !procedure.trim()) return;
    setSaving(true);
    try {
      await createTreatmentRecord({
        patientId: pat.id,
        patientName: pat.fullName,
        patientEmail: pat.patientEmail,
        toothNumber: selectedTooth,
        surface,
        diagnosis,
        procedure,
        notes,
        fee: Number(fee) || 0,
        status,
        performedDate,
        dentistName,
      });
      setDiagnosis('');
      setProcedure('');
      setNotes('');
      setShowForm(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Filter Patient:
          </label>
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            <option value="all">All Chamber Patients</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          disabled={patients.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Log Tooth Treatment (#{selectedTooth})
        </button>
      </div>

      <DentalChart
        selectedTooth={selectedTooth}
        onSelectTooth={setSelectedTooth}
        treatments={patientFilteredTreatments}
      />

      {showForm && patients.length > 0 && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Record Clinical Procedure · Tooth #{selectedTooth}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Patient *</span>
              <select
                value={formPatientId || patients[0]?.id}
                onChange={(e) => setFormPatientId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Tooth Number (FDI) *</span>
              <input
                required
                value={selectedTooth}
                onChange={(e) => setSelectedTooth(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Surface / Aspect</span>
              <input
                value={surface}
                onChange={(e) => setSurface(e.target.value)}
                placeholder="Occlusal, MOD, Buccal..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              <span>Clinical Diagnosis *</span>
              <input
                required
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="e.g., Class II Mesio-Occlusal Caries"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Date *</span>
              <input
                type="date"
                required
                value={performedDate}
                onChange={(e) => setPerformedDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Procedure Performed *</span>
              <input
                required
                value={procedure}
                onChange={(e) => setProcedure(e.target.value)}
                placeholder="e.g., Nano-hybrid Composite Restoration"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Procedure Fee ({currency})</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TreatmentStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="planned">Planned</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-3">
              <span>Operatory Notes</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Materials, shade, anesthesia dosage, or post-op observations..."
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
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Treatment Record'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[740px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4 font-medium">Date</th>
              <th className="py-3 px-4 font-medium">Tooth</th>
              <th className="py-3 px-4 font-medium">Patient</th>
              <th className="py-3 px-4 font-medium">Diagnosis &amp; Procedure</th>
              <th className="py-3 px-4 font-medium text-right">Fee</th>
              <th className="py-3 px-4 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {patientFilteredTreatments.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500">
                  No treatment history logged for this filter.
                </td>
              </tr>
            ) : (
              patientFilteredTreatments.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                    {t.performedDate}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
                    #{t.toothNumber} {t.surface ? `(${t.surface})` : ''}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                    {t.patientName}
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-slate-900 dark:text-slate-100">{t.procedure}</div>
                    <div className="text-xs text-slate-500">{t.diagnosis}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {formatCurrency(t.fee, currency)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {t.status !== 'completed' ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await updateTreatmentStatus(t.id, 'completed');
                          await onRefresh();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                        Mark Done
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        Completed
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
