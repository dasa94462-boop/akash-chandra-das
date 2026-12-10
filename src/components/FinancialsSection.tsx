import {useState} from 'react';
import {CheckCircle2, CreditCard, Download, MessageCircle, Plus, Printer} from 'lucide-react';
import {
  createBill,
  createPaymentPlan,
  recordBillPayment,
  recordPlanInstallment,
} from '../lib/clinicService';
import {addDaysISO, formatCurrency, todayISO} from '../lib/validation';
import type {Bill, Patient, PaymentMethod, PaymentPlan, PlanFrequency} from '../types/clinic';

interface PlansProps {
  patients: Patient[];
  paymentPlans: PaymentPlan[];
  currency: string;
  onRefresh: () => Promise<void>;
}

export function PaymentPlansSection({patients, paymentPlans, currency, onRefresh}: PlansProps) {
  const [showForm, setShowForm] = useState(false);
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [title, setTitle] = useState('');
  const [totalAmount, setTotalAmount] = useState('1200');
  const [downPayment, setDownPayment] = useState('300');
  const [installmentCount, setInstallmentCount] = useState('3');
  const [frequency, setFrequency] = useState<PlanFrequency>('monthly');
  const [nextDueDate, setNextDueDate] = useState(addDaysISO(todayISO(), 30));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const total = Math.max(0, Number(totalAmount) || 0);
  const down = Math.min(total, Math.max(0, Number(downPayment) || 0));
  const count = Math.max(1, Math.round(Number(installmentCount) || 1));
  const installmentAmt = Math.round(((total - down) / count) * 100) / 100;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === (patientId || patients[0]?.id));
    if (!pat || !title.trim()) return;
    setSaving(true);
    try {
      await createPaymentPlan({
        patientId: pat.id,
        patientName: pat.fullName,
        patientEmail: pat.patientEmail,
        title,
        totalAmount: total,
        downPayment: down,
        paidAmount: down,
        installmentCount: count,
        paidInstallments: 0,
        installmentAmount: installmentAmt,
        frequency,
        nextDueDate,
        status: down >= total ? 'completed' : 'active',
        notes,
      });
      setTitle('');
      setNotes('');
      setShowForm(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleCollectInstallment = async (plan: PaymentPlan) => {
    const remaining = Math.max(0, plan.totalAmount - plan.paidAmount);
    const amt = Math.min(remaining, plan.installmentAmount || remaining);
    if (amt <= 0) return;
    await recordPlanInstallment(plan, amt, 'upi');
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Treatment Money Plans &amp; Installments
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Recording an installment automatically updates the plan balance and generates a paid receipt.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          disabled={patients.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          New Money Plan
        </button>
      </div>

      {showForm && patients.length > 0 && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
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
                    {p.fullName}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              <span>Plan Title *</span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Implant Placement + Ceramic Crown Plan"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Total Package Fee ({currency})</span>
              <input
                type="number"
                min={0}
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Initial Down Payment ({currency})</span>
              <input
                type="number"
                min={0}
                value={downPayment}
                onChange={(e) => setDownPayment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Installments Count</span>
              <input
                type="number"
                min={1}
                max={60}
                value={installmentCount}
                onChange={(e) => setInstallmentCount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Frequency</span>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as PlanFrequency)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="weekly">Weekly</option>
                <option value="biweekly">Biweekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>First Installment Due</span>
              <input
                type="date"
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <div className="flex items-end pb-2 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
              Per installment: <strong className="ml-1 text-teal-700 dark:text-teal-400">{formatCurrency(installmentAmt, currency)}</strong>
            </div>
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
              {saving ? 'Creating...' : 'Create Plan'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {paymentPlans.length === 0 ? (
          <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
            No installment money plans created yet.
          </div>
        ) : (
          paymentPlans.map((plan) => {
            const pct = plan.totalAmount > 0 ? Math.min(100, Math.round((plan.paidAmount / plan.totalAmount) * 100)) : 100;
            const remaining = Math.max(0, plan.totalAmount - plan.paidAmount);
            return (
              <div
                key={plan.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {plan.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {plan.patientName} · {plan.frequency} · {plan.paidInstallments}/{plan.installmentCount} installments
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium capitalize ${
                      plan.status === 'completed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : plan.status === 'overdue'
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-teal-700 dark:text-teal-400'
                    }`}
                  >
                    {plan.status}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono tabular-nums">
                    <span className="text-slate-600 dark:text-slate-300">
                      Paid: {formatCurrency(plan.paidAmount, currency)}
                    </span>
                    <span className="text-slate-900 dark:text-white font-semibold">
                      Total: {formatCurrency(plan.totalAmount, currency)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-teal-700 dark:bg-teal-500 transition-all"
                      style={{width: `${pct}%`}}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-slate-500 tabular-nums">
                    Remaining: {formatCurrency(remaining, currency)}
                    {plan.nextDueDate ? ` · Due ${plan.nextDueDate}` : ''}
                  </span>
                  {remaining > 0 && (
                    <button
                      type="button"
                      onClick={() => handleCollectInstallment(plan)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 whitespace-nowrap"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      Collect {formatCurrency(Math.min(remaining, plan.installmentAmount || remaining), currency)}
                    </button>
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

interface BillingProps {
  patients: Patient[];
  bills: Bill[];
  currency: string;
  clinicName: string;
  onRefresh: () => Promise<void>;
}

export function BillingSection({patients, bills, currency, clinicName, onRefresh}: BillingProps) {
  const [showForm, setShowForm] = useState(false);
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [itemsSummary, setItemsSummary] = useState('');
  const [subtotal, setSubtotal] = useState('250');
  const [discount, setDiscount] = useState('0');
  const [tax, setTax] = useState('0');
  const [paidAmount, setPaidAmount] = useState('250');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [dueDate, setDueDate] = useState(todayISO());
  const [printingBill, setPrintingBill] = useState<Bill | null>(null);
  const [saving, setSaving] = useState(false);

  const subVal = Math.max(0, Number(subtotal) || 0);
  const discVal = Math.max(0, Number(discount) || 0);
  const taxVal = Math.max(0, Number(tax) || 0);
  const netTotal = Math.max(0, subVal - discVal + taxVal);

  const handleCreateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === (patientId || patients[0]?.id));
    if (!pat || !itemsSummary.trim()) return;
    const paid = Math.min(netTotal, Math.max(0, Number(paidAmount) || 0));
    const status: Bill['status'] =
      paid >= netTotal ? 'paid' : paid > 0 ? 'partial' : 'unpaid';

    setSaving(true);
    try {
      await createBill({
        invoiceNumber: `INV-${Date.now().toString().slice(-5)}`,
        patientId: pat.id,
        patientName: pat.fullName,
        patientEmail: pat.patientEmail,
        itemsSummary,
        subtotal: subVal,
        discount: discVal,
        tax: taxVal,
        totalAmount: netTotal,
        paidAmount: paid,
        paymentMethod,
        status,
        issuedDate: todayISO(),
        dueDate,
        notes: '',
      });
      setItemsSummary('');
      setShowForm(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSettleBalance = async (bill: Bill) => {
    const due = Math.max(0, bill.totalAmount - bill.paidAmount);
    if (due <= 0) return;
    await recordBillPayment(bill, due, bill.paymentMethod);
    await onRefresh();
  };

  const getBillWhatsAppHref = (bill: Bill) => {
    const pat = patients.find((p) => p.id === bill.patientId);
    const cleanPhone = (pat?.phone || '').replace(/[^\d]/g, '');
    const due = Math.max(0, bill.totalAmount - bill.paidAmount);
    const msg = `${clinicName} — Invoice ${bill.invoiceNumber} (${bill.issuedDate})\nPatient: ${bill.patientName}\nServices: ${bill.itemsSummary}\nTotal: ${formatCurrency(bill.totalAmount, currency)} | Paid: ${formatCurrency(bill.paidAmount, currency)} | Balance: ${formatCurrency(due, currency)}`;
    return cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const exportBillsCsv = () => {
    const headers = ['Invoice #', 'Date', 'Patient', 'Services', 'Subtotal', 'Discount', 'Tax', 'Total', 'Paid', 'Method', 'Status'];
    const rows = bills.map((b) =>
      [b.invoiceNumber, b.issuedDate, b.patientName, b.itemsSummary, b.subtotal, b.discount, b.tax, b.totalAmount, b.paidAmount, b.paymentMethod, b.status]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dental-bills-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Billing &amp; Invoice Ledger
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track patient bills, partial settlements, WhatsApp receipts, and CSV exports.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportBillsCsv}
            disabled={bills.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            disabled={patients.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Create Invoice
          </button>
        </div>
      </div>

      {showForm && patients.length > 0 && (
        <form
          onSubmit={handleCreateBill}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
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
                    {p.fullName}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              <span>Line Items / Services Summary *</span>
              <input
                required
                value={itemsSummary}
                onChange={(e) => setItemsSummary(e.target.value)}
                placeholder="e.g., Ultrasonic Scaling + Digital OPG X-Ray"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Subtotal ({currency})</span>
              <input
                type="number"
                min={0}
                value={subtotal}
                onChange={(e) => setSubtotal(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Discount ({currency})</span>
              <input
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Tax / GST ({currency})</span>
              <input
                type="number"
                min={0}
                value={tax}
                onChange={(e) => setTax(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Paid Today ({currency})</span>
              <input
                type="number"
                min={0}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Payment Method</span>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="upi">UPI / Instant</option>
                <option value="bank-transfer">Bank Transfer</option>
                <option value="insurance">Insurance</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Due Date</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <div className="flex items-end pb-2 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200">
              Net Invoice Total: <strong className="ml-1 text-teal-700 dark:text-teal-400">{formatCurrency(netTotal, currency)}</strong>
            </div>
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
              {saving ? 'Issuing...' : 'Issue Invoice'}
            </button>
          </div>
        </form>
      )}

      {printingBill && (
        <div className="bg-white border border-slate-300 rounded-xl p-6 space-y-4 text-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h4 className="text-lg font-bold">{clinicName}</h4>
              <p className="text-xs text-slate-500">Official Dental Payment Receipt · {printingBill.invoiceNumber}</p>
            </div>
            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setPrintingBill(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
              >
                Close
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-slate-500">Billed To</p>
              <p className="font-semibold text-sm">{printingBill.patientName}</p>
              <p className="text-slate-600">{printingBill.patientEmail}</p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <p>Issued: {printingBill.issuedDate}</p>
              <p>Method: {printingBill.paymentMethod.toUpperCase()}</p>
              <p>Status: {printingBill.status.toUpperCase()}</p>
            </div>
          </div>
          <div className="border-t border-b border-slate-200 py-3 text-sm">
            {printingBill.itemsSummary}
          </div>
          <div className="flex justify-end text-xs font-mono tabular-nums space-x-6">
            <span>Total: {formatCurrency(printingBill.totalAmount, currency)}</span>
            <span>Paid: {formatCurrency(printingBill.paidAmount, currency)}</span>
            <span className="font-bold">Balance: {formatCurrency(Math.max(0, printingBill.totalAmount - printingBill.paidAmount), currency)}</span>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4 font-medium">Invoice</th>
              <th className="py-3 px-4 font-medium">Patient</th>
              <th className="py-3 px-4 font-medium">Services</th>
              <th className="py-3 px-4 font-medium text-right">Total</th>
              <th className="py-3 px-4 font-medium text-right">Paid</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {bills.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
                  No invoices issued yet.
                </td>
              </tr>
            ) : (
              bills.map((bill) => {
                const due = Math.max(0, bill.totalAmount - bill.paidAmount);
                return (
                  <tr key={bill.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-xs tabular-nums">
                      <div className="font-semibold text-slate-900 dark:text-white">{bill.invoiceNumber}</div>
                      <div className="text-slate-500">{bill.issuedDate}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                      {bill.patientName}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {bill.itemsSummary}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatCurrency(bill.totalAmount, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatCurrency(bill.paidAmount, currency)}
                    </td>
                    <td className="py-3 px-4 text-xs capitalize">
                      <span
                        className={
                          bill.status === 'paid'
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : bill.status === 'overdue' || bill.status === 'unpaid'
                            ? 'text-red-700 dark:text-red-400 font-medium'
                            : 'text-amber-700 dark:text-amber-400 font-medium'
                        }
                      >
                        {bill.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                      {due > 0 && (
                        <button
                          type="button"
                          onClick={() => handleSettleBalance(bill)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-teal-700 text-white text-xs hover:bg-teal-800"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Mark Paid
                        </button>
                      )}
                      <a
                        href={getBillWhatsAppHref(bill)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <MessageCircle className="w-3 h-3 text-teal-700 dark:text-teal-400" />
                        WhatsApp
                      </a>
                      <button
                        type="button"
                        onClick={() => setPrintingBill(bill)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Printer className="w-3 h-3" />
                        Receipt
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
