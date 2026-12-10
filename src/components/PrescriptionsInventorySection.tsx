import {useState} from 'react';
import {
  AlertCircle,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import {
  adjustInventoryQuantity,
  createInventoryItem,
  createPrescription,
  deleteInventoryItem,
} from '../lib/clinicService';
import {addDaysISO, formatCurrency, todayISO} from '../lib/validation';
import type {
  InventoryCategory,
  InventoryItem,
  MedicationEntry,
  Patient,
  Prescription,
} from '../types/clinic';

interface RxProps {
  patients: Patient[];
  prescriptions: Prescription[];
  clinicName: string;
  dentistName: string;
  regNumber: string;
  clinicPhone: string;
  onRefresh: () => Promise<void>;
}

export function PrescriptionsSection({
  patients,
  prescriptions,
  clinicName,
  dentistName,
  regNumber,
  clinicPhone,
  onRefresh,
}: RxProps) {
  const [showForm, setShowForm] = useState(false);
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [patientAge, setPatientAge] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [advice, setAdvice] = useState('Maintain warm saline rinses twice daily after 24 hours.');
  const [followUpDate, setFollowUpDate] = useState(addDaysISO(todayISO(), 7));
  const [medications, setMedications] = useState<MedicationEntry[]>([
    {drugName: 'Amoxicillin 500mg', dosage: '1 Cap', frequency: '1-0-1 (Twice Daily)', duration: '5 Days', instructions: 'After meals'},
  ]);
  const [printingRx, setPrintingRx] = useState<Prescription | null>(null);
  const [saving, setSaving] = useState(false);

  const addMedRow = () => {
    if (medications.length >= 12) return;
    setMedications((prev) => [
      ...prev,
      {drugName: '', dosage: '1 Tab', frequency: '1-0-1', duration: '3 Days', instructions: 'After meals'},
    ]);
  };

  const applyPreset = (preset: 'extraction' | 'pulpitis') => {
    if (preset === 'extraction') {
      setDiagnosis('Post-Extraction Healing & Pain Control');
      setMedications([
        {drugName: 'Amoxicillin + Clavulanate 625mg', dosage: '1 Tab', frequency: '1-0-1', duration: '5 Days', instructions: 'After food'},
        {drugName: 'Ketorolac 10mg / Ibuprofen 400mg', dosage: '1 Tab', frequency: 'SOS / Max 3x day', duration: '3 Days', instructions: 'Take with meals'},
        {drugName: 'Chlorhexidine Gluconate 0.2% Rinse', dosage: '10 ml', frequency: 'Twice daily', duration: '7 Days', instructions: 'Start 24 hrs post extraction'},
      ]);
    } else {
      setDiagnosis('Acute Apical Periodontitis / Pulpitis');
      setMedications([
        {drugName: 'Metronidazole 400mg', dosage: '1 Tab', frequency: '1-1-1', duration: '5 Days', instructions: 'After meals, avoid alcohol'},
        {drugName: 'Paracetamol 650mg', dosage: '1 Tab', frequency: '1-0-1', duration: '3 Days', instructions: 'For fever or pain'},
      ]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === (patientId || patients[0]?.id));
    const validMeds = medications.filter((m) => m.drugName.trim().length > 0);
    if (!pat || !diagnosis.trim() || validMeds.length === 0) return;

    setSaving(true);
    try {
      await createPrescription({
        rxNumber: `RX-${Date.now().toString().slice(-5)}`,
        patientId: pat.id,
        patientName: pat.fullName,
        patientEmail: pat.patientEmail,
        patientAge,
        diagnosis,
        medications: validMeds,
        advice,
        followUpDate,
        dentistName,
        dentistRegNo: regNumber,
        issuedDate: todayISO(),
      });
      setDiagnosis('');
      setShowForm(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const getRxWhatsAppHref = (rx: Prescription) => {
    const pat = patients.find((p) => p.id === rx.patientId);
    const cleanPhone = (pat?.phone || '').replace(/[^\d]/g, '');
    const medsText = rx.medications
      .map((m, i) => `${i + 1}. ${m.drugName} (${m.dosage}, ${m.frequency}, ${m.duration})`)
      .join('\n');
    const body = `${clinicName} — Digital Rx (${rx.rxNumber})\nPatient: ${rx.patientName}\nDiagnosis: ${rx.diagnosis}\n\nMedications:\n${medsText}${rx.advice ? `\n\nAdvice: ${rx.advice}` : ''}${rx.followUpDate ? `\nFollow-up: ${rx.followUpDate}` : ''}`;
    return cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(body)}`
      : `https://wa.me/?text=${encodeURIComponent(body)}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Digital Prescriptions (e-Rx)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create structured dental prescriptions synced directly to the Patient Portal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          disabled={patients.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Write Prescription
        </button>
      </div>

      {showForm && patients.length > 0 && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              New Digital Rx
            </h4>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Quick Templates:</span>
              <button
                type="button"
                onClick={() => applyPreset('extraction')}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Post-Extraction
              </button>
              <button
                type="button"
                onClick={() => applyPreset('pulpitis')}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Acute Pulpitis
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Patient *</span>
              <select
                value={patientId || patients[0]?.id}
                onChange={(e) => setPatientId(e.target.value)}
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
              <span>Diagnosis *</span>
              <input
                required
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="e.g., Periapical Abscess (#36)"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Patient Age / Follow-up</span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                  placeholder="Age"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
              </div>
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Medications ({medications.length}/12)
              </span>
              <button
                type="button"
                onClick={addMedRow}
                disabled={medications.length >= 12}
                className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
              >
                + Add Medication
              </button>
            </div>
            {medications.map((med, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  required
                  value={med.drugName}
                  onChange={(e) => {
                    const copy = [...medications];
                    copy[idx] = {...copy[idx], drugName: e.target.value};
                    setMedications(copy);
                  }}
                  placeholder="Medication & strength"
                  className="sm:col-span-4 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
                <input
                  required
                  value={med.dosage}
                  onChange={(e) => {
                    const copy = [...medications];
                    copy[idx] = {...copy[idx], dosage: e.target.value};
                    setMedications(copy);
                  }}
                  placeholder="Dosage"
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
                <input
                  required
                  value={med.frequency}
                  onChange={(e) => {
                    const copy = [...medications];
                    copy[idx] = {...copy[idx], frequency: e.target.value};
                    setMedications(copy);
                  }}
                  placeholder="Frequency"
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
                <input
                  required
                  value={med.duration}
                  onChange={(e) => {
                    const copy = [...medications];
                    copy[idx] = {...copy[idx], duration: e.target.value};
                    setMedications(copy);
                  }}
                  placeholder="Duration"
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
                <div className="sm:col-span-2 flex items-center gap-1">
                  <input
                    value={med.instructions || ''}
                    onChange={(e) => {
                      const copy = [...medications];
                      copy[idx] = {...copy[idx], instructions: e.target.value};
                      setMedications(copy);
                    }}
                    placeholder="Instructions"
                    className="w-full px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                  {medications.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setMedications(medications.filter((_, i) => i !== idx))}
                      className="p-2 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Clinical Advice</span>
            <input
              value={advice}
              onChange={(e) => setAdvice(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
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
              {saving ? 'Issuing...' : 'Issue Prescription'}
            </button>
          </div>
        </form>
      )}

      {printingRx && (
        <div className="bg-white border border-slate-300 rounded-xl p-6 space-y-5 text-slate-900">
          <div className="flex items-start justify-between border-b border-slate-200 pb-4">
            <div>
              <h4 className="text-lg font-bold">{clinicName}</h4>
              <p className="text-xs text-slate-600">
                {printingRx.dentistName} {printingRx.dentistRegNo ? `· Reg: ${printingRx.dentistRegNo}` : ''} {clinicPhone ? `· ${clinicPhone}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Rx
              </button>
              <button
                type="button"
                onClick={() => setPrintingRx(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
              >
                Close
              </button>
            </div>
          </div>
          <div className="flex flex-wrap justify-between gap-4 text-xs">
            <div>
              <span className="text-slate-500">Patient:</span>{' '}
              <strong className="text-sm">{printingRx.patientName}</strong>
              {printingRx.patientAge ? ` (${printingRx.patientAge})` : ''}
              <div className="text-slate-600 mt-0.5">Diagnosis: {printingRx.diagnosis}</div>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div>{printingRx.rxNumber}</div>
              <div>Date: {printingRx.issuedDate}</div>
            </div>
          </div>

          <div className="border-t border-b border-slate-200 py-3">
            <p className="text-sm font-bold text-teal-800 mb-2">Rx</p>
            <div className="divide-y divide-slate-100 text-xs">
              {printingRx.medications.map((m, i) => (
                <div key={i} className="py-2 flex flex-wrap justify-between gap-2">
                  <div>
                    <span className="font-semibold text-slate-900">{i + 1}. {m.drugName}</span>
                    {m.instructions && <span className="text-slate-500 ml-2">({m.instructions})</span>}
                  </div>
                  <div className="font-mono text-slate-700">
                    {m.dosage} · {m.frequency} · {m.duration}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {printingRx.advice && (
            <p className="text-xs text-slate-700">
              <strong>Advice:</strong> {printingRx.advice}
            </p>
          )}
          {printingRx.followUpDate && (
            <p className="text-xs text-slate-700 font-mono">
              Follow-up Visit: {printingRx.followUpDate}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {prescriptions.length === 0 ? (
          <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
            No digital prescriptions issued yet.
          </div>
        ) : (
          prescriptions.map((rx) => (
            <div
              key={rx.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {rx.patientName}
                  </h4>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {rx.rxNumber} · {rx.issuedDate}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={getRxWhatsAppHref(rx)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => setPrintingRx(rx)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print
                  </button>
                </div>
              </div>
              <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                Dx: {rx.diagnosis}
              </p>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-2">
                {rx.medications.map((m, idx) => (
                  <li key={idx} className="flex justify-between gap-2">
                    <span className="truncate">{m.drugName}</span>
                    <span className="font-mono text-slate-500 shrink-0">{m.frequency} · {m.duration}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

interface InventoryProps {
  inventory: InventoryItem[];
  currency: string;
  onRefresh: () => Promise<void>;
}

export function InventorySection({inventory, currency, onRefresh}: InventoryProps) {
  const [showForm, setShowForm] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | InventoryCategory>('all');
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryCategory>('consumables');
  const [quantity, setQuantity] = useState('20');
  const [unit, setUnit] = useState('boxes');
  const [minThreshold, setMinThreshold] = useState('5');
  const [unitCost, setUnitCost] = useState('12');
  const [supplier, setSupplier] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !sku.trim()) return;
    setSaving(true);
    try {
      await createInventoryItem({
        sku,
        name,
        category,
        quantity: Number(quantity) || 0,
        unit,
        minThreshold: Number(minThreshold) || 0,
        unitCost: Number(unitCost) || 0,
        supplier,
        expiryDate,
        batchNumber: '',
        lastRestocked: todayISO(),
      });
      setSku('');
      setName('');
      setShowForm(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const filtered = inventory.filter((item) =>
    categoryFilter === 'all' ? true : item.category === categoryFilter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
          {(['all', 'consumables', 'anesthetics', 'instruments', 'prosthetics', 'ppe', 'medications'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Stock Item
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>SKU Code *</span>
              <input
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="CON-012"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              <span>Item Name *</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., 3M Filtek Composite Syringe"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as InventoryCategory)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="consumables">Consumables</option>
                <option value="anesthetics">Anesthetics</option>
                <option value="instruments">Instruments</option>
                <option value="prosthetics">Prosthetics</option>
                <option value="ppe">PPE</option>
                <option value="medications">Medications</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Quantity</span>
              <input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Unit</span>
              <input
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="boxes / syringes / packs"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Low-Stock Alert At</span>
              <input
                type="number"
                min={0}
                value={minThreshold}
                onChange={(e) => setMinThreshold(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Unit Cost ({currency})</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              <span>Supplier</span>
              <input
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Dental depot / distributor"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              <span>Expiry Date</span>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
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
              {saving ? 'Adding...' : 'Save Supply'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4 font-medium">SKU</th>
              <th className="py-3 px-4 font-medium">Supply Item</th>
              <th className="py-3 px-4 font-medium">Category</th>
              <th className="py-3 px-4 font-medium text-right">Stock</th>
              <th className="py-3 px-4 font-medium text-right">Unit Cost</th>
              <th className="py-3 px-4 font-medium">Expiry</th>
              <th className="py-3 px-4 font-medium text-right">Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
                  No inventory items found.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const isLow = item.quantity <= item.minThreshold;
                return (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">{item.sku}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 dark:text-white">{item.name}</div>
                      {item.supplier && (
                        <div className="text-xs text-slate-500">{item.supplier}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs capitalize text-slate-600 dark:text-slate-300">
                      {item.category}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      <span className={isLow ? 'text-amber-700 dark:text-amber-400 font-semibold inline-flex items-center gap-1' : ''}>
                        {isLow && <AlertCircle className="w-3.5 h-3.5" />}
                        {item.quantity} {item.unit}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatCurrency(item.unitCost, currency)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500">
                      {item.expiryDate || '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await adjustInventoryQuantity(item, -1);
                          await onRefresh();
                        }}
                        className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Use 1 unit"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adjustInventoryQuantity(item, 1);
                          await onRefresh();
                        }}
                        className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Restock 1 unit"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteInventoryItem(item.id);
                          await onRefresh();
                        }}
                        className="p-1.5 rounded text-slate-400 hover:text-red-600"
                        title="Delete item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
