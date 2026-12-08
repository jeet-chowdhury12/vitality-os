import React, { useState } from 'react';
import { ShieldCheck, KeyRound, ArrowRight, Lock, Building2, CheckCircle2 } from 'lucide-react';
import DarkVeil from '../reactbits/DarkVeil';
import BorderGlow from '../reactbits/BorderGlow';

export interface SectorStaffProfile {
  id: string;
  name: string;
  title: string;
  station: string;
  badgeId: string;
  initials: string;
  accent: string;
}

export interface SectorKpiMetric {
  label: string;
  value: string | number;
  sub: string;
}

interface SectorAccessGateProps {
  sectorKey: string;
  sectorBadge: string;
  sectorTitle: string;
  sectorSubtitle: string;
  hueShift?: number;
  glowColor?: string;
  icon: React.ReactNode;
  staffProfiles: SectorStaffProfile[];
  kpis: SectorKpiMetric[];
  shortcuts: { id: string; label: string; badge: string }[];
  onUnlock: (staff: SectorStaffProfile, targetTab?: string) => void;
}

export function useSectorAuth(sectorKey: string) {
  const storageKey = `vitality_sector_auth_${sectorKey}`;
  const [authenticated, setAuthenticated] = useState<boolean>(() => {
    try {
      // Auto-unlocked by default for seamless cross-department workflow; explicit Lock button locks the desk
      return sessionStorage.getItem(storageKey) !== 'locked';
    } catch {
      return true;
    }
  });
  const [activeStaffName, setActiveStaffName] = useState<string>(() => {
    try {
      return sessionStorage.getItem(`${storageKey}_staff`) || '';
    } catch {
      return '';
    }
  });

  const unlock = (staffName: string) => {
    try {
      sessionStorage.setItem(storageKey, '1');
      sessionStorage.setItem(`${storageKey}_staff`, staffName);
    } catch {}
    setActiveStaffName(staffName);
    setAuthenticated(true);
  };

  const lock = () => {
    try {
      sessionStorage.setItem(storageKey, 'locked');
    } catch {}
    setAuthenticated(false);
  };

  return { authenticated, activeStaffName, unlock, lock };
}

export const SectorAccessGate: React.FC<SectorAccessGateProps> = ({
  sectorBadge,
  sectorTitle,
  sectorSubtitle,
  hueShift = 165,
  glowColor = '170 80 48',
  icon,
  staffProfiles,
  kpis,
  shortcuts,
  onUnlock
}) => {
  const [selectedId, setSelectedId] = useState(staffProfiles[0]?.id || '');
  const [pin, setPin] = useState('1234');
  const [targetTab, setTargetTab] = useState(shortcuts[0]?.id || '');
  const [error, setError] = useState<string | null>(null);

  const selectedStaff = staffProfiles.find(s => s.id === selectedId) || staffProfiles[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim().length < 4) {
      setError('Enter 4-digit staff shift PIN (demo default: 1234).');
      return;
    }
    setError(null);
    onUnlock(selectedStaff, targetTab);
  };

  return (
    <div className="relative min-h-[calc(100vh-52px)] w-full flex items-center justify-center p-4 sm:p-8 overflow-hidden bg-[#060911]">
      <div className="absolute inset-0 z-0 opacity-75 pointer-events-none">
        <DarkVeil hueShift={hueShift} noiseIntensity={0.03} speed={0.42} warpAmount={0.22} />
      </div>
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-slate-950/60 via-slate-950/45 to-[#060911]/95 pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Cols: Sector Staff Login */}
        <div className="lg:col-span-7 flex">
          <BorderGlow
            backgroundColor="#0b1120"
            glowColor={glowColor}
            borderRadius={26}
            glowIntensity={0.85}
            animated
            className="w-full p-6 sm:p-8 shadow-2xl"
          >
            <div className="flex items-center gap-3 pb-5 border-b border-slate-800/80">
              <div className="w-12 h-12 rounded-2xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center text-teal-300 shadow-lg">
                {icon}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-500/15 text-teal-300 border border-teal-500/30">
                    {sectorBadge}
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    SQLite Core Ready
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-1">{sectorTitle}</h1>
                <p className="text-xs text-slate-400">{sectorSubtitle}</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  Select On-Duty Staff Member
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {staffProfiles.map(staff => {
                    const isSelected = staff.id === selectedStaff?.id;
                    return (
                      <button
                        key={staff.id}
                        type="button"
                        onClick={() => setSelectedId(staff.id)}
                        className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                          isSelected
                            ? 'bg-teal-950/60 border-teal-400/80 shadow-lg ring-1 ring-teal-400/40'
                            : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${staff.accent} text-white font-black text-xs flex items-center justify-center shrink-0`}>
                          {staff.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">{staff.name}</div>
                          <div className="text-[10px] text-slate-400 truncate">{staff.title}</div>
                          <div className="text-[10px] font-mono text-teal-400 mt-0.5">{staff.station} • {staff.badgeId}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Shift Terminal PIN
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-teal-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      maxLength={8}
                      value={pin}
                      onChange={e => setPin(e.target.value)}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700/80 text-white font-mono text-sm tracking-widest focus:outline-none focus:border-teal-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Open Station Tab
                  </label>
                  <select
                    value={targetTab}
                    onChange={e => setTargetTab(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700/80 text-xs font-bold text-slate-200 focus:outline-none focus:border-teal-400"
                  >
                    {shortcuts.map(sc => (
                      <option key={sc.id} value={sc.id}>{sc.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {error && (
                <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-300 text-xs font-semibold">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-teal-500 via-emerald-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 font-black text-sm shadow-xl flex items-center justify-center gap-2 transition hover:scale-[1.01]"
              >
                <ShieldCheck className="w-5 h-5" />
                <span>Sign In as {selectedStaff?.name} &amp; Open Console</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </BorderGlow>
        </div>

        {/* Right 5 Cols: Shift Briefing */}
        <div className="lg:col-span-5 flex">
          <BorderGlow
            backgroundColor="#0f172a"
            glowColor="200 75 52"
            borderRadius={26}
            glowIntensity={0.6}
            className="w-full p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">Live Department Status</span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono text-[10px] font-bold flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-teal-400" />
                  DCMCH HIS
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-5">
                {kpis.map(k => (
                  <div key={k.label} className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">{k.label}</span>
                    <span className="text-2xl font-black text-white mt-1 block">{k.value}</span>
                    <span className="text-[10px] text-teal-400">{k.sub}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Quick Station Jump
                </span>
                {shortcuts.map(sc => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => onUnlock(selectedStaff, sc.id)}
                    className="w-full p-3 rounded-xl bg-slate-950/70 hover:bg-slate-900 border border-slate-800 hover:border-teal-500/50 transition flex items-center justify-between text-xs group"
                  >
                    <span className="font-bold text-slate-200 group-hover:text-teal-300 flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                      {sc.label}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">{sc.badge}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-teal-400" />
                Decoupled Sector Session
              </span>
              <span className="font-mono text-slate-500">Demo PIN: 1234</span>
            </div>
          </BorderGlow>
        </div>
      </div>
    </div>
  );
};
