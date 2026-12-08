import React, { useState } from 'react';
import {
  Stethoscope, ShieldCheck, ArrowRight, KeyRound, Users,
  Pill, Activity, Sparkles, Lock, CheckCircle2, Building2
} from 'lucide-react';
import DarkVeil from '../reactbits/DarkVeil';
import BorderGlow from '../reactbits/BorderGlow';
import { PatientRecord } from '../../data/patientsDatabase';

export interface DoctorProfileOption {
  fullName: string;
  specialty: string;
  chamber: string;
  bmdc: string;
  initials: string;
  accent: string;
}

export const DOCTOR_PROFILES: DoctorProfileOption[] = [
  {
    fullName: 'Dr. Marcus Vance (Cardiologist)',
    specialty: 'Interventional Cardiology & CCU',
    chamber: 'Chamber 304',
    bmdc: 'BMDC-A-44821',
    initials: 'MV',
    accent: 'from-teal-500 to-cyan-500'
  },
  {
    fullName: 'Dr. Elena Rostova (Neurologist)',
    specialty: 'Neurology & Acute Stroke Unit',
    chamber: 'Chamber 308',
    bmdc: 'BMDC-A-51920',
    initials: 'ER',
    accent: 'from-indigo-500 to-purple-500'
  },
  {
    fullName: 'Dr. Tariqul Islam (Endocrinologist)',
    specialty: 'Endocrinology & Diabetology',
    chamber: 'Chamber 212',
    bmdc: 'BMDC-A-38702',
    initials: 'TI',
    accent: 'from-emerald-500 to-teal-500'
  },
  {
    fullName: 'Dr. Nusrat Jahan (Nephrologist)',
    specialty: 'Nephrology & Dialysis Care',
    chamber: 'Chamber 401',
    bmdc: 'BMDC-A-62409',
    initials: 'NJ',
    accent: 'from-sky-500 to-blue-600'
  }
];

export type DoctorDestinationTab = 'patients' | 'calculators' | 'certificates' | 'templates' | 'biomarkers' | 'dictionary' | 'digital_twin';

interface DoctorChamberGateProps {
  selectedDoctorName: string;
  patients: PatientRecord[];
  onAuthenticate: (doctorName: string, targetTab?: DoctorDestinationTab) => void;
}

export const DoctorChamberGate: React.FC<DoctorChamberGateProps> = ({
  selectedDoctorName,
  patients,
  onAuthenticate
}) => {
  const [chosenDoctor, setChosenDoctor] = useState<string>(
    DOCTOR_PROFILES.some(d => d.fullName === selectedDoctorName)
      ? selectedDoctorName
      : DOCTOR_PROFILES[0].fullName
  );
  const [pin, setPin] = useState<string>('1234');
  const [pinError, setPinError] = useState<string | null>(null);
  const [launchTarget, setLaunchTarget] = useState<DoctorDestinationTab>('patients');

  const activeProfile =
    DOCTOR_PROFILES.find(d => d.fullName === chosenDoctor) || DOCTOR_PROFILES[0];

  const todayCount = patients.filter(p => p.isToday).length;
  const totalMeds = patients.reduce(
    (sum, p) => sum + (p.activePrescription?.medicines?.length || 0),
    0
  );
  const totalLabs = patients.reduce(
    (sum, p) => sum + (p.clinicLabReports?.length || 0),
    0
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim().length < 4) {
      setPinError('Enter your 4-digit BMDC chamber PIN (default demo: 1234).');
      return;
    }
    setPinError(null);
    onAuthenticate(chosenDoctor, launchTarget);
  };

  return (
    <div className="relative min-h-[calc(100vh-52px)] w-full flex items-center justify-center p-4 sm:p-8 overflow-hidden bg-[#060911]">
      {/* React Bits DarkVeil Neural Shader Backdrop */}
      <div className="absolute inset-0 z-0 opacity-75 pointer-events-none">
        <DarkVeil hueShift={140} noiseIntensity={0.03} speed={0.45} warpAmount={0.25} />
      </div>
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-slate-950/60 via-slate-950/45 to-[#060911]/95 pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Cols: Sleek Physician Sign-In Card */}
        <div className="lg:col-span-7 flex">
          <BorderGlow
            backgroundColor="#0b1120"
            glowColor="170 80 50"
            borderRadius={26}
            glowIntensity={0.9}
            animated
            className="w-full p-6 sm:p-8 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 pb-5 border-b border-slate-800/80">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500/30 to-cyan-500/10 border border-teal-400/40 flex items-center justify-center text-teal-300 shadow-lg shadow-teal-950/50">
                  <Stethoscope className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-500/15 text-teal-300 border border-teal-500/30">
                      Vitality-OS • Vitality MD
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-1">
                    Sign In to Doctor Consultation
                  </h1>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              {/* Select Consultant Card */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  Select Attending Consultant
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DOCTOR_PROFILES.map(doc => {
                    const selected = doc.fullName === chosenDoctor;
                    return (
                      <button
                        key={doc.bmdc}
                        type="button"
                        onClick={() => setChosenDoctor(doc.fullName)}
                        className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                          selected
                            ? 'bg-teal-950/60 border-teal-400/80 shadow-lg shadow-teal-950/60 ring-1 ring-teal-400/40'
                            : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${doc.accent} text-white font-black text-xs flex items-center justify-center shrink-0 shadow`}>
                          {doc.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {doc.fullName.split(' (')[0]}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">{doc.specialty}</div>
                          <div className="text-[10px] font-mono text-teal-400 mt-0.5">
                            {doc.chamber} • {doc.bmdc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chamber PIN + Quick Destination */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Chamber Access PIN
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-teal-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      maxLength={8}
                      value={pin}
                      onChange={e => setPin(e.target.value)}
                      placeholder="Enter PIN (1234)"
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700/80 text-white font-mono text-sm tracking-widest focus:outline-none focus:border-teal-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Open Workspace Directly
                  </label>
                  <select
                    value={launchTarget}
                    onChange={e => setLaunchTarget(e.target.value as DoctorDestinationTab)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700/80 text-xs font-bold text-slate-200 focus:outline-none focus:border-teal-400"
                  >
                    <option value="patients">Patient Directory &amp; Rx Studio</option>
                    <option value="templates">Rx Protocols &amp; Diet Library</option>
                    <option value="calculators">Clinical Risk Calculators</option>
                    <option value="certificates">Medical Certificates &amp; Referrals</option>
                    <option value="digital_twin">Digital Twin &amp; PGx Simulator</option>
                  </select>
                </div>
              </div>

              {pinError && (
                <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-300 text-xs font-semibold">
                  {pinError}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-teal-500 via-emerald-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 font-black text-sm shadow-xl shadow-teal-500/20 flex items-center justify-center gap-2 transition hover:scale-[1.01]"
              >
                <ShieldCheck className="w-5 h-5" />
                <span>Unlock {activeProfile.chamber} &amp; Start Rounds</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </BorderGlow>
        </div>

        {/* Right 5 Cols: Live Chamber Telemetry & Quick Modules Preview */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <BorderGlow
            backgroundColor="#0f172a"
            glowColor="200 75 55"
            borderRadius={26}
            glowIntensity={0.65}
            className="flex-1 p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                  Vitality MD • Doctor App
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-semibold flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-teal-400" />
                  Vitality-OS
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400">
                    <Users className="w-3.5 h-3.5 text-teal-400" />
                    <span>OPD Queue</span>
                  </div>
                  <div className="text-2xl font-black text-white mt-1">{todayCount}</div>
                  <div className="text-[10px] text-emerald-400">{patients.length} Total in DB</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400">
                    <Pill className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Active Rx Meds</span>
                  </div>
                  <div className="text-2xl font-black text-white mt-1">{totalMeds}</div>
                  <div className="text-[10px] text-indigo-300">Auto-Synced</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400">
                    <Activity className="w-3.5 h-3.5 text-amber-400" />
                    <span>Lab Reports</span>
                  </div>
                  <div className="text-2xl font-black text-white mt-1">{totalLabs}</div>
                  <div className="text-[10px] text-amber-300">Verified Pathology</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                    <span>DDI Sentinel</span>
                  </div>
                  <div className="text-2xl font-black text-emerald-400 mt-1">ON</div>
                  <div className="text-[10px] text-slate-400">Zero-Latency Guard</div>
                </div>
              </div>

              {/* Quick Direct Access Options */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  One-Click Module Shortcuts
                </span>
                {[
                  { label: 'Enter Consultation & Rx Studio', tab: 'patients' as DoctorDestinationTab, badge: 'Primary' },
                  { label: 'AMR & Clinical Calculators', tab: 'calculators' as DoctorDestinationTab, badge: 'Scoring' },
                  { label: 'Digital Twin & Genomics PGx', tab: 'digital_twin' as DoctorDestinationTab, badge: 'DeepTech' }
                ].map(opt => (
                  <button
                    key={opt.tab}
                    type="button"
                    onClick={() => onAuthenticate(chosenDoctor, opt.tab)}
                    className="w-full p-3 rounded-xl bg-slate-950/70 hover:bg-slate-900 border border-slate-800/90 hover:border-teal-500/50 transition flex items-center justify-between text-xs group"
                  >
                    <span className="font-bold text-slate-200 group-hover:text-teal-300 flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                      {opt.label}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {opt.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-teal-400" />
                Role-Scoped Chamber Session
              </span>
              <span className="font-mono text-slate-500">Demo PIN: 1234</span>
            </div>
          </BorderGlow>
        </div>
      </div>
    </div>
  );
};
