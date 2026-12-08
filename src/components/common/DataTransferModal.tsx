import React, { useRef, useState } from 'react';
import { Download, Upload, RotateCcw, X, Database, CheckCircle2 } from 'lucide-react';
import {
  exportConnectedSheetJson,
  importConnectedSheetJson,
  resetConnectedSheet,
  loadSheet
} from '../../services/preloadedStore';
import { HospitalFullState } from '../../services/hospitalApi';
import { showToast } from './AppToast';

interface DataTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyState: (state: HospitalFullState) => void;
}

export const DataTransferModal: React.FC<DataTransferModalProps> = ({
  isOpen,
  onClose,
  onApplyState
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pasteText, setPasteText] = useState('');

  if (!isOpen) return null;

  const sheet = loadSheet();

  const handleDownload = () => {
    const json = exportConnectedSheetJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vitality-os-connected-sheet-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('✓ Connected hospital sheet exported cleanly.');
  };

  const applyJsonText = (raw: string) => {
    try {
      const next = importConnectedSheetJson(raw);
      onApplyState(next);
      setPasteText('');
      showToast(`✓ Imported ${next.patients.length} interconnected patient records across all portals.`);
      onClose();
    } catch (err: any) {
      showToast(err?.message || 'Invalid JSON sheet format.', 'error');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        applyJsonText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    const fresh = resetConnectedSheet();
    onApplyState(fresh);
    showToast('✓ Reset all portals to clean preloaded connected baseline.');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-xl w-full text-slate-100 shadow-2xl space-y-5">
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/20 border border-teal-500/40 text-teal-300 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">Preloaded Connected Sheet &amp; Transfer</h2>
              <p className="text-xs text-slate-400">
                All 13 patients, diagnoses, prescriptions, lab orders, beds &amp; ward alerts stay linked offline and across open browser tabs.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transfer modal"
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="text-lg font-black text-teal-400">{sheet.patients.length}</div>
            <div className="text-[11px] text-slate-400">Linked Patients</div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="text-lg font-black text-sky-400">{sheet.labOrders.length}</div>
            <div className="text-[11px] text-slate-400">Lab Orders</div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="text-lg font-black text-emerald-400">{sheet.beds.length}</div>
            <div className="text-[11px] text-slate-400">Ward Beds</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition"
          >
            <Download className="w-4 h-4" />
            <span>Export Sheet (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition"
          >
            <Upload className="w-4 h-4" />
            <span>Import Sheet (.json)</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        <div className="space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Or Paste Exported Sheet JSON to Transfer
          </label>
          <textarea
            rows={4}
            value={pasteText}
            onChange={e => setPasteText(e.target.value)}
            placeholder='{"patients":[...], "labOrders":[...], "beds":[...]}'
            className="w-full p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 outline-none focus:border-teal-500"
          />
          {pasteText.trim() && (
            <button
              type="button"
              onClick={() => applyJsonText(pasteText)}
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Apply Pasted Sheet Across Portals</span>
            </button>
          )}
        </div>

        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/70 border border-slate-700 hover:border-rose-500/40 text-slate-300 hover:text-rose-200 text-xs font-bold flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Preloaded Baseline</span>
          </button>
          <span className="text-[11px] text-slate-500">Live multi-tab sync active</span>
        </div>
      </div>
    </div>
  );
};
