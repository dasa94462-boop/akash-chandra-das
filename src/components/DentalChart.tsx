import {useState} from 'react';
import type {TreatmentRecord} from '../types/clinic';

interface Props {
  selectedTooth: string;
  onSelectTooth: (tooth: string) => void;
  treatments: TreatmentRecord[];
}

const UPPER_RIGHT = ['18', '17', '16', '15', '14', '13', '12', '11'];
const UPPER_LEFT = ['21', '22', '23', '24', '25', '26', '27', '28'];
const LOWER_RIGHT = ['48', '47', '46', '45', '44', '43', '42', '41'];
const LOWER_LEFT = ['31', '32', '33', '34', '35', '36', '37', '38'];

const FDI_TO_UNIVERSAL: Record<string, string> = {
  '18': '1', '17': '2', '16': '3', '15': '4', '14': '5', '13': '6', '12': '7', '11': '8',
  '21': '9', '22': '10', '23': '11', '24': '12', '25': '13', '26': '14', '27': '15', '28': '16',
  '38': '17', '37': '18', '36': '19', '35': '20', '34': '21', '33': '22', '32': '23', '31': '24',
  '41': '25', '42': '26', '43': '27', '44': '28', '45': '29', '46': '30', '47': '31', '48': '32',
};

export function DentalChart({selectedTooth, onSelectTooth, treatments}: Props) {
  const [numbering, setNumbering] = useState<'fdi' | 'universal'>('fdi');

  const formatToothLabel = (fdi: string) =>
    numbering === 'universal' ? FDI_TO_UNIVERSAL[fdi] || fdi : fdi;

  const getToothStatus = (tooth: string): 'none' | 'planned' | 'in-progress' | 'completed' => {
    const matches = treatments.filter(
      (t) => t.toothNumber === tooth || t.toothNumber === FDI_TO_UNIVERSAL[tooth],
    );
    if (matches.some((t) => t.status === 'in-progress')) return 'in-progress';
    if (matches.some((t) => t.status === 'planned')) return 'planned';
    if (matches.some((t) => t.status === 'completed')) return 'completed';
    return 'none';
  };

  const renderArchRow = (teeth: string[], label: string) => (
    <div className="space-y-1.5">
      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <div className="grid grid-cols-8 sm:grid-cols-16 gap-1.5">
        {teeth.map((tooth) => {
          const status = getToothStatus(tooth);
          const displayNum = formatToothLabel(tooth);
          const isSelected = selectedTooth === tooth || selectedTooth === displayNum;
          let toneClass =
            'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600';
          if (status === 'completed') {
            toneClass =
              'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200';
          } else if (status === 'in-progress') {
            toneClass =
              'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200';
          } else if (status === 'planned') {
            toneClass =
              'bg-sky-50 dark:bg-sky-950/50 border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-200';
          }

          return (
            <button
              key={tooth}
              type="button"
              onClick={() => onSelectTooth(displayNum)}
              className={`min-h-[44px] flex flex-col items-center justify-center rounded-lg border text-xs font-mono tabular-nums transition-colors ${toneClass} ${
                isSelected ? 'ring-2 ring-teal-700 dark:ring-teal-400 border-teal-700' : ''
              }`}
              title={`Tooth ${displayNum} (FDI ${tooth})`}
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 mb-0.5 opacity-80" fill="none" stroke="currentColor" strokeWidth="1.75">
                <path d="M8 4c-2 0-3.5 1.8-3.5 4.2 0 3.1 1.6 5.2 2.4 9.1.4 1.8 1.2 2.7 2.2 2.7s1.5-1.5 2-3.3c.3-1.2.6-1.7.9-1.7s.6.5.9 1.7c.5 1.8 1 3.3 2 3.3s1.8-.9 2.2-2.7c.8-3.9 2.4-6 2.4-9.1C19.5 5.8 18 4 16 4c-1.5 0-2.6 1-4 1s-2.5-1-4-1Z" />
              </svg>
              <span className="font-semibold">{displayNum}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Interactive 32-Tooth Odontogram
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select any tooth to log or review clinical procedures
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
            <button
              type="button"
              onClick={() => setNumbering('fdi')}
              className={`px-2 py-1 text-[11px] font-medium rounded ${
                numbering === 'fdi'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              FDI (11–48)
            </button>
            <button
              type="button"
              onClick={() => setNumbering('universal')}
              className={`px-2 py-1 text-[11px] font-medium rounded ${
                numbering === 'universal'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              Universal (1–32)
            </button>
          </div>
          <span>Selected: <strong className="font-mono text-teal-700 dark:text-teal-400">#{selectedTooth}</strong></span>
          <span aria-hidden="true">·</span>
          <span className="text-sky-700 dark:text-sky-300">Planned</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-700 dark:text-amber-300">In Progress</span>
          <span aria-hidden="true">·</span>
          <span className="text-emerald-700 dark:text-emerald-300">Completed</span>
        </div>
      </div>

      {renderArchRow([...UPPER_RIGHT, ...UPPER_LEFT], numbering === 'fdi' ? 'Upper Arch (Maxillary · Q1 18–11 / Q2 21–28)' : 'Upper Arch (Maxillary · 1–16)')}
      <div className="border-t border-slate-100 dark:border-slate-800" />
      {renderArchRow([...LOWER_RIGHT, ...LOWER_LEFT], numbering === 'fdi' ? 'Lower Arch (Mandibular · Q4 48–41 / Q3 31–38)' : 'Lower Arch (Mandibular · 32–17)')}
    </div>
  );
}
