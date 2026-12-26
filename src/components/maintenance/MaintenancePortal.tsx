import React, { useState, useMemo } from 'react';
import { 
  ShieldAlert, Server, Bed, CheckCircle2, AlertTriangle, ArrowRight,
  Wind, HeartPulse, Siren, Lock, X
} from 'lucide-react';
import { HospitalBed } from '../../data/hospitalStore';
import { OtSuiteCase, ClinicalIncidentItem } from '../../services/hospitalApi';
import { PatientRecord } from '../../data/patientsDatabase';
import GradientBlinds from '../reactbits/GradientBlinds';
import BorderGlow from '../reactbits/BorderGlow';
import Dock from '../reactbits/Dock';
import { SectorAccessGate, SectorStaffProfile, useSectorAuth } from '../common/SectorAccessGate';
import { showToast } from '../common/AppToast';

const OPS_STAFF: SectorStaffProfile[] = [
  { id: 'ops-01', name: 'Engr. Tariq Mahmud', title: 'Hospital Operations & Biomedical Lead', station: 'Operations Desk', badgeId: 'OPS-501', initials: 'TM', accent: 'from-amber-500 to-orange-600' },
  { id: 'ops-02', name: 'Sr. Fahmida Khatun', title: 'Ward, OT & Safety Coordinator', station: 'Bed & OT Control', badgeId: 'ICU-209', initials: 'FK', accent: 'from-teal-500 to-amber-500' }
];

interface MaintenancePortalProps {
  beds: HospitalBed[];
  patients: PatientRecord[];
  onAdmitPatientToBed: (bedId: string, patient: PatientRecord, diagnosis: string, oxygenMode: HospitalBed['oxygenMode']) => void;
  onDischargeBed: (bedId: string) => void;
  onNavigateToHub: () => void;
  initialTab?: 'beds' | 'ot' | 'incidents' | 'codes';
  otCases?: OtSuiteCase[];
  incidents?: ClinicalIncidentItem[];
  onSaveOtCase?: (item: OtSuiteCase) => void;
  onSaveIncident?: (item: ClinicalIncidentItem) => void;
}

export const INITIAL_OT_CASES: OtSuiteCase[] = [
  {
    id: 'OT-101',
    theatre: 'OT Suite 1 • Cardiac & Vascular',
    procedure: 'Coronary Angiogram & Stent Placement',
    surgeon: 'Dr. Marcus Vance',
    patientName: 'Arthur Pendelton',
    patientMrin: 'MRIN-89210',
    scheduledTime: '09:30 AM',
    stage: 'In Surgery',
    whoChecklistSigned: true
  },
  {
    id: 'OT-102',
    theatre: 'OT Suite 2 • General & Urology',
    procedure: 'TURP Endoscopic Prostate Resection',
    surgeon: 'Dr. Saifur Rahman',
    patientName: 'Abul Kalam Azad',
    patientMrin: 'MRIN-50109',
    scheduledTime: '11:45 AM',
    stage: 'Preparing',
    whoChecklistSigned: true
  },
  {
    id: 'OT-103',
    theatre: 'OT Suite 3 • Obstetrics & Emergency',
    procedure: 'Elective Lower Segment Cesarean Standby',
    surgeon: 'Dr. Farzana Yasmin',
    patientName: 'Sadia Afrin',
    patientMrin: 'MRIN-50107',
    scheduledTime: '02:00 PM',
    stage: 'Ready',
    whoChecklistSigned: false
  }
];

export const INITIAL_INCIDENTS: ClinicalIncidentItem[] = [
  {
    id: 'INC-204',
    title: 'Ward 3 bedside rail latch loose on Bed B-14',
    department: 'General Ward • Nursing',
    severity: 'Moderate',
    reportedBy: 'Sr. Nurse Farzana',
    reportedAt: '08:15 AM',
    status: 'Investigating',
    notes: 'Patient moved to adjacent sanitized bed; biomedical carpenter notified.'
  },
  {
    id: 'INC-205',
    title: 'Near-miss lookalike ampoule flagged prior to IV draw',
    department: 'Emergency Triage',
    severity: 'High',
    reportedBy: 'Md. Shahidul (PharmD)',
    reportedAt: '09:02 AM',
    status: 'Resolved',
    notes: 'Tall-man lettering labels applied on crash cart drawer.'
  }
];

export function MaintenancePortal({
  beds,
  patients,
  onAdmitPatientToBed,
  onDischargeBed,
  onNavigateToHub,
  initialTab,
  otCases: propOtCases,
  incidents: propIncidents,
  onSaveOtCase,
  onSaveIncident
}: MaintenancePortalProps) {
  const { authenticated, activeStaffName, unlock, lock } = useSectorAuth('maintenance');
  const [activeTab, setActiveTab] = useState<'beds' | 'ot' | 'incidents' | 'codes'>(
    initialTab || 'beds'
  );

  React.useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  // Operation Theatre (OT) & Incident schedule state (synced with SQLite when props wired)
  const [localOtCases, setLocalOtCases] = useState<OtSuiteCase[]>(INITIAL_OT_CASES);
  const otCases = propOtCases && propOtCases.length > 0 ? propOtCases : localOtCases;
  const [newOtProcedure, setNewOtProcedure] = useState('');
  const [newOtSurgeon, setNewOtSurgeon] = useState('Dr. Marcus Vance');
  const [newOtTheatre, setNewOtTheatre] = useState('OT Suite 1 • Cardiac & Vascular');
  const [newOtPatientMrin, setNewOtPatientMrin] = useState(patients[0]?.mrin || '');

  const [localIncidents, setLocalIncidents] = useState<ClinicalIncidentItem[]>(INITIAL_INCIDENTS);
  const incidents = propIncidents && propIncidents.length > 0 ? propIncidents : localIncidents;
  const [incTitle, setIncTitle] = useState('');
  const [incDept, setIncDept] = useState('Emergency & Wards');
  const [incSeverity, setIncSeverity] = useState<ClinicalIncidentItem['severity']>('Moderate');
  const [incNotes, setIncNotes] = useState('');

  const handleAdvanceOtStage = (id: string) => {
    const order: OtSuiteCase['stage'][] = ['Ready', 'Preparing', 'In Surgery', 'Recovery'];
    const target = otCases.find(c => c.id === id);
    if (!target) return;
    const nextIdx = (order.indexOf(target.stage) + 1) % order.length;
    const updated = { ...target, stage: order[nextIdx] };
    if (onSaveOtCase) {
      onSaveOtCase(updated);
    } else {
      setLocalOtCases(prev => prev.map(c => (c.id === id ? updated : c)));
    }
    showToast(`✓ ${updated.theatre}: ${updated.procedure} → ${updated.stage}`);
  };

  const handleToggleOtChecklist = (id: string) => {
    const target = otCases.find(c => c.id === id);
    if (!target) return;
    const updated = { ...target, whoChecklistSigned: !target.whoChecklistSigned };
    if (onSaveOtCase) {
      onSaveOtCase(updated);
    } else {
      setLocalOtCases(prev => prev.map(c => (c.id === id ? updated : c)));
    }
  };

  const handleAddOtCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOtProcedure.trim()) return;
    const p = patients.find(pt => pt.mrin === newOtPatientMrin) || patients[0];
    const item: OtSuiteCase = {
      id: `OT-${Math.floor(200 + Math.random() * 799)}`,
      theatre: newOtTheatre,
      procedure: newOtProcedure.trim(),
      surgeon: newOtSurgeon,
      patientName: p?.fullName || 'Walk-in Surgical Case',
      patientMrin: p?.mrin || 'MRIN-89210',
      scheduledTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      stage: 'Preparing',
      whoChecklistSigned: false
    };
    if (onSaveOtCase) {
      onSaveOtCase(item);
    } else {
      setLocalOtCases(prev => [item, ...prev]);
    }
    setNewOtProcedure('');
    showToast(`✓ Added "${item.procedure}" to OT Schedule.`);
  };

  const handleLogIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incTitle.trim()) return;
    const item: ClinicalIncidentItem = {
      id: `INC-${Math.floor(300 + Math.random() * 699)}`,
      title: incTitle.trim(),
      department: incDept,
      severity: incSeverity,
      reportedBy: activeStaffName || 'Operations Lead',
      reportedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'Open',
      notes: incNotes.trim() || 'Logged for immediate review by duty supervisor.'
    };
    if (onSaveIncident) {
      onSaveIncident(item);
    } else {
      setLocalIncidents(prev => [item, ...prev]);
    }
    setIncTitle('');
    setIncNotes('');
    showToast(`✓ Incident ${item.id} logged and saved.`);
  };

  const handleCycleIncidentStatus = (id: string) => {
    const seq: ClinicalIncidentItem['status'][] = ['Open', 'Investigating', 'Resolved'];
    const target = incidents.find(i => i.id === id);
    if (!target) return;
    const nextIdx = (seq.indexOf(target.status) + 1) % seq.length;
    const updated = { ...target, status: seq[nextIdx] };
    if (onSaveIncident) {
      onSaveIncident(updated);
    } else {
      setLocalIncidents(prev => prev.map(inc => (inc.id === id ? updated : inc)));
    }
    showToast(`✓ Incident ${updated.id} status: ${updated.status}`);
  };
  
  // Bed Matrix Filter
  const [selectedWard, setSelectedWard] = useState<string>('All');
  const [activeBedModal, setActiveBedModal] = useState<HospitalBed | null>(null);

  // Admission modal form
  const [selectedPatientMrin, setSelectedPatientMrin] = useState(patients[0]?.mrin || '');
  const [admitDiagnosis, setAdmitDiagnosis] = useState('Severe HTN with Acute Cardiac Syndrome');
  const [selectedOxygenMode, setSelectedOxygenMode] = useState<HospitalBed['oxygenMode']>('High-flow Nasal');

  // Emergency Codes state
  const [activeCodeAlert, setActiveCodeAlert] = useState<string | null>(null);

  const wards = ['All', 'ICU', 'CCU', 'HDU', 'General Ward (Male)', 'General Ward (Female)', 'Post-Op'];

  const filteredBeds = useMemo(() => {
    if (selectedWard === 'All') return beds;
    return beds.filter(b => b.wardName === selectedWard);
  }, [beds, selectedWard]);

  const totalBeds = beds.length;
  const occupiedBeds = beds.filter(b => b.status === 'occupied').length;
  const availableBeds = totalBeds - occupiedBeds;
  const occupancyRate = Math.round((occupiedBeds / totalBeds) * 100);

  const handleConfirmAdmission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBedModal) return;
    const targetPatient = patients.find(p => p.mrin === selectedPatientMrin) || patients[0];
    onAdmitPatientToBed(activeBedModal.id, targetPatient, admitDiagnosis, selectedOxygenMode);
    setActiveBedModal(null);
  };

  const handleConfirmDischarge = () => {
    if (!activeBedModal) return;
    onDischargeBed(activeBedModal.id);
    setActiveBedModal(null);
  };

  const handleTriggerCode = (code: string) => {
    setActiveCodeAlert(`🚨 HOSPITAL-WIDE ${code} BROADCAST ACTIVATED! Rapid response team dispatched to zone.`);
    setTimeout(() => {
      setActiveCodeAlert(null);
    }, 7000);
  };

  if (!authenticated) {
    return (
      <SectorAccessGate
        sectorKey="maintenance"
        sectorBadge="Vitality-OS • Admin App"
        sectorTitle="Vitality Flow — Hospital Operations, OT & Safety"
        sectorSubtitle="Manage hospital operations without delays: ward beds, Operation Theatre schedules, safety incidents, and facility equipment."
        hueShift={35}
        glowColor="38 90 52"
        icon={<Server className="w-6 h-6" />}
        staffProfiles={OPS_STAFF}
        kpis={[
          { label: 'Total Beds', value: totalBeds, sub: `${availableBeds} Available` },
          { label: 'Operation Theatre', value: otCases.length, sub: 'Surgical suites' },
          { label: 'Open Incidents', value: incidents.filter(i => i.status !== 'Resolved').length, sub: 'Safety tracking' },
          { label: 'Emergency Protocols', value: 3, sub: 'Blue / Red / Amber' }
        ]}
        shortcuts={[
          { id: 'beds', label: 'Ward Beds & Transfers (ADT)', badge: 'Beds' },
          { id: 'ot', label: 'Operation Theatre (OT) Suites', badge: 'Surgery' },
          { id: 'incidents', label: 'Incident Management System', badge: 'Safety' },
          { id: 'codes', label: 'Emergency Code Alerts', badge: 'Codes' }
        ]}
        onUnlock={(staff, tab) => {
          unlock(staff.name);
          if (tab) setActiveTab(tab as any);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 p-4 sm:p-6 lg:p-8 pb-32 font-['Plus_Jakarta_Sans',sans-serif] relative overflow-hidden">
      {/* Background React Bits: GradientBlinds */}
      <div data-vt-ignore="true" className="fixed inset-0 pointer-events-none opacity-40 z-0">
        <GradientBlinds gradientColors={['#f59e0b', '#0d9488']} angle={15} blindCount={14} glow={0.45} />
      </div>
      <div className="relative z-10">
      {/* Sleek BorderGlow Header */}
      <BorderGlow backgroundColor="#0b1120" glowColor="38 90 52" borderRadius={20} glowIntensity={0.6} className="mb-8 p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-slate-950 flex items-center justify-center shadow-lg">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Vitality Flow • {activeStaffName || 'Engr. Tariq Mahmud'}
                </span>
                <span className="text-[10px] text-emerald-400 font-semibold">{occupancyRate}% Beds Occupied</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                Hospital Operations, Operation Theatre &amp; Safety
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={onNavigateToHub}
              className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-teal-300 font-bold text-xs flex items-center gap-1.5 transition"
            >
              <span>Electronic Medical Record</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={lock}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-rose-950/70 border border-slate-700 text-slate-300 hover:text-rose-300 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </BorderGlow>

      {/* Code Alert Notification */}
      {activeCodeAlert && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-950/90 border-2 border-rose-500 text-rose-200 text-xs font-black flex items-center gap-3 animate-pulse shadow-2xl">
          <Siren className="w-6 h-6 text-rose-400 shrink-0" />
          <span className="text-sm">{activeCodeAlert}</span>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
        <button
          onClick={() => setActiveTab('beds')}
          className={`px-5 py-3 rounded-2xl text-xs font-black transition flex items-center gap-2 shrink-0 ${
            activeTab === 'beds'
              ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Bed className="w-4 h-4" />
          <span>Ward Beds &amp; ADT ({occupancyRate}% Occupied)</span>
        </button>

        <button
          onClick={() => setActiveTab('ot')}
          className={`px-5 py-3 rounded-2xl text-xs font-black transition flex items-center gap-2 shrink-0 ${
            activeTab === 'ot'
              ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <HeartPulse className="w-4 h-4" />
          <span>Operation Theatre ({otCases.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('incidents')}
          className={`px-5 py-3 rounded-2xl text-xs font-black transition flex items-center gap-2 shrink-0 ${
            activeTab === 'incidents'
              ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Incident Management ({incidents.filter(i => i.status !== 'Resolved').length} Open)</span>
        </button>

        <button
          onClick={() => setActiveTab('codes')}
          className={`px-5 py-3 rounded-2xl text-xs font-black transition flex items-center gap-2 shrink-0 ${
            activeTab === 'codes'
              ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Siren className="w-4 h-4 text-rose-400" />
          <span>Emergency Codes</span>
        </button>
      </div>

      {/* TAB 1: LIVE WARD & BED OCCUPANCY MATRIX */}
      {activeTab === 'beds' && (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Bed Fleet</span>
              <div className="text-3xl font-black text-white mt-1">{totalBeds} Units</div>
              <span className="text-xs text-slate-500 mt-1 block">Full Inpatient Capacity</span>
            </div>

            <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">Vacant &amp; Sanitized</span>
              <div className="text-3xl font-black text-emerald-400 mt-1">{availableBeds} Units</div>
              <span className="text-xs text-slate-500 mt-1 block">Immediate Admission Ready</span>
            </div>

            <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">Occupied Beds</span>
              <div className="text-3xl font-black text-amber-400 mt-1">{occupiedBeds} Units</div>
              <span className="text-xs text-slate-500 mt-1 block">Active Inpatient Care</span>
            </div>

            <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-sky-400 tracking-wider">Occupancy Rate</span>
              <div className="text-3xl font-black text-sky-400 mt-1">{occupancyRate}%</div>
              <span className="text-xs text-slate-500 mt-1 block">Within Safe Operating Ceiling</span>
            </div>
          </div>

          {/* Ward Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {wards.map(ward => (
              <button
                key={ward}
                onClick={() => setSelectedWard(ward)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition shrink-0 ${
                  selectedWard === ward
                    ? 'bg-amber-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {ward}
              </button>
            ))}
          </div>

          {/* Bed Matrix Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredBeds.map(bed => {
              const isOccupied = bed.status === 'occupied';
              return (
                <div
                  key={bed.id}
                  onClick={() => setActiveBedModal(bed)}
                  className={`p-5 rounded-3xl cursor-pointer transition border text-left relative overflow-hidden group hover:scale-[1.02] ${
                    isOccupied 
                      ? 'bg-gradient-to-br from-slate-900 to-amber-950/40 border-amber-500/40' 
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <span className="text-xl font-black text-white">{bed.bedNumber}</span>
                      <span className="text-xs text-slate-400 block font-semibold">{bed.wardName}</span>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                      isOccupied ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}>
                      {isOccupied ? 'Occupied' : 'Vacant (Ready)'}
                    </span>
                  </div>

                  {isOccupied ? (
                    <div className="space-y-1.5 text-xs">
                      <div className="font-extrabold text-white truncate">{bed.patientName}</div>
                      <div className="font-mono text-[10px] text-amber-300">{bed.patientMrin}</div>
                      <div className="text-[11px] text-slate-400 truncate">{bed.diagnosis}</div>
                      <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800 text-[10px] text-teal-400 font-bold">
                        <Wind className="w-3 h-3" />
                        <span>O2: {bed.oxygenMode}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-4 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5 text-emerald-400/90 font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Sanitized &amp; Terminal Cleaned</span>
                      </div>
                      <span className="text-[10px] text-slate-500 block mt-2">Click to admit inpatient</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: OPERATION THEATRE (OT) */}
      {activeTab === 'ot' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-white">Operation Theatre Suites</h2>
                <p className="text-xs text-slate-400">Surgical workflows, safety checklists, and live suite status.</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-bold">
                {otCases.length} Scheduled Cases
              </span>
            </div>

            <div className="space-y-3">
              {otCases.map(c => (
                <div key={c.id} className="p-5 rounded-3xl bg-slate-900/85 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-800 text-teal-300">{c.theatre}</span>
                      <span className="text-xs text-slate-400">{c.scheduledTime}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        c.stage === 'In Surgery' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                        c.stage === 'Preparing' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                        c.stage === 'Recovery' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                        'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                      }`}>
                        {c.stage}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-white">{c.procedure}</h3>
                    <p className="text-xs text-slate-300">
                      Patient: <strong>{c.patientName}</strong> ({c.patientMrin}) • Lead Surgeon: <strong>{c.surgeon}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleOtChecklist(c.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                        c.whoChecklistSigned
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-amber-400'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{c.whoChecklistSigned ? 'Checklist Signed' : 'Sign Safety Checklist'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdvanceOtStage(c.id)}
                      className="px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs transition"
                    >
                      Next Stage
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddOtCase} className="lg:col-span-4 p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4 h-fit">
            <h3 className="text-sm font-black text-white">Schedule Surgical Case</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Operation Theatre</label>
                <select value={newOtTheatre} onChange={e => setNewOtTheatre(e.target.value)} className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white">
                  <option>OT Suite 1 • Cardiac &amp; Vascular</option>
                  <option>OT Suite 2 • General &amp; Urology</option>
                  <option>OT Suite 3 • Obstetrics &amp; Emergency</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">Patient</label>
                <select value={newOtPatientMrin} onChange={e => setNewOtPatientMrin(e.target.value)} className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white">
                  {patients.map(p => (
                    <option key={p.mrin} value={p.mrin}>{p.fullName} ({p.mrin})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">Procedure Name</label>
                <input
                  type="text"
                  required
                  value={newOtProcedure}
                  onChange={e => setNewOtProcedure(e.target.value)}
                  placeholder="e.g. Laparoscopic Cholecystectomy"
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">Lead Surgeon</label>
                <input
                  type="text"
                  value={newOtSurgeon}
                  onChange={e => setNewOtSurgeon(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <button type="submit" className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black transition">
                Add to OT Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB: INCIDENT MANAGEMENT SYSTEM */}
      {activeTab === 'incidents' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-white">Incident Management System</h2>
                <p className="text-xs text-slate-400">Track, investigate, and close clinical, medication, and facility safety events.</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-bold">
                {incidents.length} Total Reports
              </span>
            </div>

            <div className="space-y-3">
              {incidents.map(inc => (
                <div key={inc.id} className="p-5 rounded-3xl bg-slate-900/85 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-400">{inc.id} • {inc.department}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        inc.severity === 'Critical' ? 'bg-rose-500/20 text-rose-300' :
                        inc.severity === 'High' ? 'bg-amber-500/20 text-amber-300' :
                        'bg-sky-500/20 text-sky-300'
                      }`}>
                        {inc.severity} Priority
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        inc.status === 'Resolved' ? 'bg-emerald-500/20 text-emerald-300' :
                        inc.status === 'Investigating' ? 'bg-amber-500/20 text-amber-300' :
                        'bg-rose-500/20 text-rose-300'
                      }`}>
                        {inc.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-white">{inc.title}</h3>
                    <p className="text-xs text-slate-400">{inc.notes}</p>
                    <p className="text-[11px] text-slate-500">Reported by {inc.reportedBy} at {inc.reportedAt}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCycleIncidentStatus(inc.id)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-indigo-600 text-white text-xs font-bold border border-slate-700 transition shrink-0"
                  >
                    {inc.status === 'Resolved' ? 'Reopen Case' : inc.status === 'Open' ? 'Start Review' : 'Mark Resolved'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleLogIncident} className="lg:col-span-4 p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4 h-fit">
            <h3 className="text-sm font-black text-white">Log Safety Incident</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Incident Summary</label>
                <input
                  type="text"
                  required
                  value={incTitle}
                  onChange={e => setIncTitle(e.target.value)}
                  placeholder="Describe what happened..."
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">Department</label>
                <select value={incDept} onChange={e => setIncDept(e.target.value)} className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white">
                  <option>Emergency &amp; Wards</option>
                  <option>Operation Theatre</option>
                  <option>Pharmacy &amp; Medication</option>
                  <option>Diagnostic Laboratory</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">Severity</label>
                <select value={incSeverity} onChange={e => setIncSeverity(e.target.value as any)} className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white">
                  <option value="Low">Low</option>
                  <option value="Moderate">Moderate</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">Action Taken / Notes</label>
                <textarea
                  rows={3}
                  value={incNotes}
                  onChange={e => setIncNotes(e.target.value)}
                  placeholder="Immediate containment steps..."
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <button type="submit" className="w-full py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-black transition">
                Submit Incident Report
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: EMERGENCY HOSPITAL CODE ACTIVATOR */}
      {activeTab === 'codes' && (
        <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/80 border border-slate-800 backdrop-blur-xl max-w-3xl space-y-6">
          <div>
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Siren className="w-5 h-5 text-rose-500" />
              <span>Hospital Emergency Code Command Center</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Trigger instant, hospital-wide audio-visual alarms and broadcast emergency response protocols across all ward consoles and clinical pagers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              onClick={() => handleTriggerCode('CODE BLUE (Cardiac Arrest)')}
              className="p-5 rounded-2xl bg-gradient-to-br from-blue-950 to-blue-900 border-2 border-blue-500 hover:border-blue-400 text-left transition shadow-lg space-y-2 group"
            >
              <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-300 w-fit">
                <HeartPulse className="w-6 h-6" />
              </div>
              <div className="font-black text-base text-white">CODE BLUE</div>
              <div className="text-[11px] text-blue-200">
                Adult / Pediatric Cardiac or Respiratory Arrest. Dispatches Crash Cart &amp; Anesthesia team.
              </div>
            </button>

            <button
              onClick={() => handleTriggerCode('CODE RED (Fire / Smoke Alarm)')}
              className="p-5 rounded-2xl bg-gradient-to-br from-rose-950 to-rose-900 border-2 border-rose-500 hover:border-rose-400 text-left transition shadow-lg space-y-2 group"
            >
              <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-300 w-fit">
                <Siren className="w-6 h-6" />
              </div>
              <div className="font-black text-base text-white">CODE RED</div>
              <div className="text-[11px] text-rose-200">
                Fire, smoke or thermal hazard. Seals fire dampers, HVAC shutdown and safety evacuation.
              </div>
            </button>

            <button
              onClick={() => handleTriggerCode('CODE AMBER (Mass Casualty / External Disaster)')}
              className="p-5 rounded-2xl bg-gradient-to-br from-amber-950 to-amber-900 border-2 border-amber-500 hover:border-amber-400 text-left transition shadow-lg space-y-2 group"
            >
              <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 w-fit">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="font-black text-base text-white">CODE AMBER</div>
              <div className="text-[11px] text-amber-200">
                Mass casualty influx or disaster triage. Unlocks emergency reserve beds and trauma bays.
              </div>
            </button>
          </div>
        </div>
      )}

      {/* BED ADMISSION / DISCHARGE MODAL */}
      {activeBedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 md:p-8 max-w-lg w-full text-slate-100 shadow-2xl">
            <div className="flex items-start justify-between pb-4 border-b border-slate-800 mb-6">
              <div>
                <span className="text-xs font-mono font-bold text-amber-400">{activeBedModal.wardName}</span>
                <h3 className="text-2xl font-black text-white">Bed {activeBedModal.bedNumber}</h3>
              </div>
              <button
                onClick={() => setActiveBedModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeBedModal.status === 'occupied' ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-amber-400 block">Current Inpatient</span>
                  <div className="text-base font-extrabold text-white">{activeBedModal.patientName}</div>
                  <div className="text-xs font-mono text-slate-300">{activeBedModal.patientMrin}</div>
                  {activeBedModal.diagnosis && (
                    <div className="text-xs text-amber-200 mt-2">Diagnosis: {activeBedModal.diagnosis}</div>
                  )}
                  <div className="text-xs text-slate-400">Oxygen Mode: {activeBedModal.oxygenMode}</div>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmDischarge}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl shadow transition"
                >
                  ✓ Discharge Patient &amp; Mark Bed Vacant (Sanitized)
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmAdmission} className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Select Patient to Admit</label>
                  <select
                    value={selectedPatientMrin}
                    onChange={e => setSelectedPatientMrin(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none font-bold"
                  >
                    {patients.map(p => (
                      <option key={p.mrin} value={p.mrin}>
                        {p.fullName} ({p.mrin}) • {p.age}y {p.gender}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-300 block mb-1">Admission Diagnosis</label>
                  <input
                    type="text"
                    value={admitDiagnosis}
                    onChange={e => setAdmitDiagnosis(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none"
                    placeholder="e.g. Acute STEMI, Severe Dengue with Shock"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-300 block mb-1">Assigned Oxygen Mode</label>
                  <select
                    value={selectedOxygenMode}
                    onChange={e => setSelectedOxygenMode(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none font-semibold"
                  >
                    <option value="Room Air">Room Air</option>
                    <option value="Nasal Cannula">Nasal Cannula (2-4 L/min)</option>
                    <option value="High-flow Nasal">High-flow Nasal Cannula (HFNC)</option>
                    <option value="BiPAP / CPAP">BiPAP / CPAP Non-Invasive</option>
                    <option value="Mechanical Ventilator">Mechanical Ventilator (Invasive)</option>
                  </select>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setActiveBedModal(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl shadow transition"
                  >
                    Confirm Inpatient Admission
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      </div>

      <div data-vt-ignore="true">
        <Dock
          className="dock-portal-fixed"
          baseItemSize={42}
          magnification={58}
          panelHeight={54}
          items={[
            { icon: <Bed className="w-5 h-5 text-amber-400" />, label: 'Ward Beds', active: activeTab === 'beds', badge: availableBeds, onClick: () => setActiveTab('beds') },
            { icon: <HeartPulse className="w-5 h-5 text-teal-400" />, label: 'Operation Theatre', active: activeTab === 'ot', badge: otCases.length, onClick: () => setActiveTab('ot') },
            { icon: <ShieldAlert className="w-5 h-5 text-indigo-400" />, label: 'Incidents', active: activeTab === 'incidents', badge: incidents.filter(i => i.status !== 'Resolved').length || undefined, onClick: () => setActiveTab('incidents') },
            { icon: <Siren className="w-5 h-5 text-rose-400" />, label: 'Emergency Codes', active: activeTab === 'codes', onClick: () => setActiveTab('codes') },
            { separator: true },
            { icon: <Lock className="w-5 h-5 text-rose-300" />, label: 'Lock', onClick: lock }
          ]}
        />
      </div>
    </div>
  );
}
