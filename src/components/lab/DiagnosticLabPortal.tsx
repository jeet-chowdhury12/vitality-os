import React, { useState, useMemo } from 'react';
import confetti from 'canvas-confetti';
import {
  FlaskConical, Search, CheckCircle2, ArrowRight,
  Clock, Plus, AlertTriangle, FileText,
  BarChart3, QrCode,
  Droplet, Phone, Activity, Check, RefreshCw, AlertCircle,
  Lock, Truck, MapPin, ShieldCheck, Layers, Package,
  Send, Printer, FileCheck2, Beaker, XCircle, Sliders
} from 'lucide-react';
import { DiagnosticTestItem, searchDiagnosticTests } from '../../data/diagnosticTestDatabase';
import {
  LabOrderItem,
  LeveyJenningsQCRun, CriticalPanicCallLog, BloodBankUnit,
  INITIAL_LEVEY_JENNINGS, INITIAL_PANIC_CALLS, INITIAL_BLOOD_BANK
} from '../../data/hospitalStore';
import { PatientRecord } from '../../data/patientsDatabase';
import DarkVeil from '../reactbits/DarkVeil';
import BorderGlow from '../reactbits/BorderGlow';
import Dock from '../reactbits/Dock';
import { SectorAccessGate, SectorStaffProfile, useSectorAuth } from '../common/SectorAccessGate';
import { showToast } from '../common/AppToast';

function computeSuggestedReadings(testName: string) {
  const name = testName.toLowerCase();
  if (name.includes('troponin') || name.includes('cardiac')) {
    return { p1: '0.18', min: 0.0, max: 0.04, p2: 'CK-MB 34 U/L', abnormal: true };
  }
  if (name.includes('cbc') || name.includes('platelet') || name.includes('dengue')) {
    return { p1: '13.4', min: 12.0, max: 16.5, p2: '168,000 /uL (Platelets)', abnormal: false };
  }
  if (name.includes('sugar') || name.includes('glucose') || name.includes('hba1c')) {
    return { p1: '6.8', min: 4.0, max: 5.9, p2: '154 mg/dL (2h Post-Meal)', abnormal: true };
  }
  if (name.includes('creatinine') || name.includes('renal') || name.includes('kidney')) {
    return { p1: '2.1', min: 0.6, max: 1.3, p2: 'eGFR 38 mL/min', abnormal: true };
  }
  return { p1: '5.2', min: 4.0, max: 11.0, p2: '28 U/L (ALT)', abnormal: false };
}

const LAB_STAFF: SectorStaffProfile[] = [
  { id: 'lab-01', name: 'Dr. Kamrul Hasan', title: 'Chief Biochemist & Pathologist', station: 'Biochemistry Wing', badgeId: 'LIS-401', initials: 'KH', accent: 'from-violet-500 to-indigo-600' },
  { id: 'lab-02', name: 'Rashedul Islam', title: 'Senior Hematology & LIMS Technologist', station: 'Hematology Wing', badgeId: 'TEC-212', initials: 'RI', accent: 'from-indigo-500 to-sky-500' },
  { id: 'lab-03', name: 'Morshed Alam', title: 'Field Phlebotomy & Home Collection Lead', station: 'Mobile Collection Van 1', badgeId: 'PHL-108', initials: 'MA', accent: 'from-emerald-500 to-teal-500' }
];

export type LabTabId =
  | 'worklist'
  | 'home_collection'
  | 'lims'
  | 'qc'
  | 'panic'
  | 'bloodbank';

interface DiagnosticLabPortalProps {
  labOrders: LabOrderItem[];
  onUpdateOrderStatus: (orderId: string, status: LabOrderItem['status'], results?: any, isPanic?: boolean) => void;
  onOrderNewTest: (test: DiagnosticTestItem, patientMrin: string) => void;
  patients: PatientRecord[];
  onNavigateToDoctor: () => void;
  initialTab?: LabTabId;
  panicLogs?: CriticalPanicCallLog[];
  bloodBank?: BloodBankUnit[];
  onAddPanicLog?: (log: CriticalPanicCallLog) => void;
  onIssueBloodUnit?: (bloodGroup: BloodBankUnit['bloodGroup']) => void;
}

interface HomeVisitTask {
  id: string;
  patientMrin: string;
  patientName: string;
  address: string;
  phone: string;
  testName: string;
  tubeType: string;
  slot: string;
  barcodeScanned: boolean;
  stage: 'Assigned' | 'En Route' | 'Collected' | 'Received in Lab';
}

interface LimsBatchRun {
  batchId: string;
  department: string;
  sampleCount: number;
  instrumentChannel: string;
  stage: 'Accessioning' | 'Preparation' | 'Assay Running' | 'QC Passed & Released';
  startedAt: string;
  operator: string;
  isoStandard: 'ISO 15189' | 'NABL' | 'ISO 17025';
}

interface ReagentInventoryItem {
  id: string;
  name: string;
  category: 'Chemistry Reagent' | 'Immunoassay Kit' | 'Collection Consumable' | 'Serology Kit';
  lotNumber: string;
  testsRemaining: number;
  minThreshold: number;
  expiryDate: string;
  reorderRequested?: boolean;
}

interface SampleRejectionEntry {
  id: string;
  orderId: string;
  patientName: string;
  testName: string;
  reason: 'Hemolyzed Specimen' | 'Clotted EDTA Sample' | 'Insufficient Volume (QNS)' | 'Unlabeled Vial';
  reportedAt: string;
  recollectionStatus: 'Requested' | 'Recollected';
}

const INITIAL_HOME_VISITS: HomeVisitTask[] = [
  {
    id: 'HC-301',
    patientMrin: 'MRIN-50101',
    patientName: 'Rafiqul Islam',
    address: 'House 14, Road 6, Dhanmondi, Dhaka',
    phone: '+880 1711-882201',
    testName: 'Dengue NS1 & Daily Platelet Count',
    tubeType: 'Lavender (EDTA) + Gold Gel',
    slot: '08:00 AM - 09:00 AM',
    barcodeScanned: true,
    stage: 'Collected'
  },
  {
    id: 'HC-302',
    patientMrin: 'MRIN-50104',
    patientName: 'Nusrat Chowdhury',
    address: 'Flat 4B, Block E, Banani, Dhaka',
    phone: '+880 1819-440219',
    testName: 'TSH, Free T4 & Serum Ferritin Panel',
    tubeType: 'Gold Serum Gel',
    slot: '10:30 AM - 11:30 AM',
    barcodeScanned: false,
    stage: 'En Route'
  }
];

const INITIAL_LIMS_BATCHES: LimsBatchRun[] = [
  {
    batchId: 'BATCH-HEM-206',
    department: 'Hematology Carousel A',
    sampleCount: 18,
    instrumentChannel: 'Middleware Auto-Heme Channel 1',
    stage: 'Assay Running',
    startedAt: '08:45 AM',
    operator: 'Rashedul Islam',
    isoStandard: 'ISO 15189'
  },
  {
    batchId: 'BATCH-BIO-412',
    department: 'Clinical Chemistry Tray 2',
    sampleCount: 24,
    instrumentChannel: 'Biochemistry Middleware Bridge',
    stage: 'QC Passed & Released',
    startedAt: '07:30 AM',
    operator: 'Dr. Kamrul Hasan',
    isoStandard: 'NABL'
  }
];

const INITIAL_REAGENTS: ReagentInventoryItem[] = [
  { id: 'REG-01', name: 'CBC 5-Part Lyse & Diluent Pack', category: 'Chemistry Reagent', lotNumber: 'LOT-8841A', testsRemaining: 420, minThreshold: 100, expiryDate: '2027-04-15' },
  { id: 'REG-02', name: 'High-Sensitivity Troponin-I Cassettes', category: 'Immunoassay Kit', lotNumber: 'LOT-3190C', testsRemaining: 18, minThreshold: 25, expiryDate: '2026-12-28' },
  { id: 'REG-03', name: 'K2 EDTA Lavender Vacutainers (100/pk)', category: 'Collection Consumable', lotNumber: 'LOT-9022K', testsRemaining: 310, minThreshold: 80, expiryDate: '2027-08-10' },
  { id: 'REG-04', name: 'Dengue NS1 & IgM/IgG Combo Kits', category: 'Serology Kit', lotNumber: 'LOT-7712D', testsRemaining: 22, minThreshold: 30, expiryDate: '2026-12-20' }
];

const INITIAL_REJECTIONS: SampleRejectionEntry[] = [
  {
    id: 'REJ-102',
    orderId: 'ORD-4810',
    patientName: 'Mahmudul Hasan',
    testName: 'Serum Electrolytes & Potassium',
    reason: 'Hemolyzed Specimen',
    reportedAt: '08:20 AM',
    recollectionStatus: 'Recollected'
  }
];

export function DiagnosticLabPortal({
  labOrders,
  onUpdateOrderStatus,
  onOrderNewTest,
  patients,
  onNavigateToDoctor,
  initialTab,
  panicLogs: propPanicLogs,
  bloodBank: propBloodBank,
  onAddPanicLog,
  onIssueBloodUnit
}: DiagnosticLabPortalProps) {
  const { authenticated, activeStaffName, unlock, lock } = useSectorAuth('lab');

  const [activeTab, setActiveTab] = useState<LabTabId>(initialTab || 'worklist');

  React.useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  // Search, Filters & Order Selection
  const [searchQuery, setSearchQuery] = useState('');
  const [worklistFilter, setWorklistFilter] = useState<'all' | 'urgent' | 'home' | 'verified'>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(labOrders[0]?.orderId || '');

  const filteredWorklist = useMemo(() => {
    return labOrders.filter(o => {
      const matchFilter =
        worklistFilter === 'all'
          ? true
          : worklistFilter === 'urgent'
            ? o.priority === 'urgent' || o.isCriticalPanic
            : worklistFilter === 'home'
              ? Boolean(o.homeCollection)
              : o.status === 'verified';
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        o.orderId.toLowerCase().includes(q) ||
        o.patientName.toLowerCase().includes(q) ||
        o.patientMrin.toLowerCase().includes(q) ||
        o.testName.toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [labOrders, worklistFilter, searchQuery]);

  const activeOrder =
    filteredWorklist.find(o => o.orderId === selectedOrderId) ||
    labOrders.find(o => o.orderId === selectedOrderId) ||
    filteredWorklist[0] ||
    labOrders[0];

  const [panicSelectedOrderId, setPanicSelectedOrderId] = useState<string>(labOrders[0]?.orderId || '');
  const panicTargetOrder = labOrders.find(o => o.orderId === panicSelectedOrderId) || activeOrder || labOrders[0];

  // Result Entry, Auto-Flagging, E-Signature & Multi-Channel Dispatch
  const [resultParam1, setResultParam1] = useState('7.6');
  const [resultParam2, setResultParam2] = useState('175');
  const [refMin1, setRefMin1] = useState(4.0);
  const [refMax1, setRefMax1] = useState(11.0);
  const [isCriticalDetected, setIsCriticalDetected] = useState(false);
  const [pathologistSigned, setPathologistSigned] = useState(true);
  const [pathologistName, setPathologistName] = useState('Dr. Kamrul Hasan (MD Pathology)');
  const [dispatchEmr, setDispatchEmr] = useState(true);
  const [dispatchPatientApp, setDispatchPatientApp] = useState(true);
  const [dispatchWhatsapp, setDispatchWhatsapp] = useState(true);
  const [barcodeLabelMessage, setBarcodeLabelMessage] = useState<string | null>(null);

  // Sample Rejection Logger State
  const [rejections, setRejections] = useState<SampleRejectionEntry[]>(INITIAL_REJECTIONS);
  const [rejectionReason, setRejectionReason] = useState<SampleRejectionEntry['reason']>('Hemolyzed Specimen');

  // New Test Ordering Modal
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [selectedPatientMrin, setSelectedPatientMrin] = useState(patients[0]?.mrin || '');

  // Home Collection / Phlebotomy State (merged with real homeCollection labOrders)
  const [homeVisits, setHomeVisits] = useState<HomeVisitTask[]>(INITIAL_HOME_VISITS);

  // LIMS Batch & Audit Compliance State
  const [limsBatches, setLimsBatches] = useState<LimsBatchRun[]>(INITIAL_LIMS_BATCHES);
  const [newBatchDept, setNewBatchDept] = useState('Immunoassay & Endocrinology');
  const [limsAuditTrail, setLimsAuditTrail] = useState<string[]>([
    '08:45 AM • Batch BATCH-HEM-206 accessioned (18 EDTA barcodes checked) • ISO 15189',
    '08:10 AM • Reagent Lot LOT-3190C flagged below threshold by Rashedul Islam',
    '07:32 AM • Calibration QC-02 validated (+0.50 SD) by Dr. Kamrul Hasan'
  ]);

  // QC & Reagents State
  const [qcRuns, setQcRuns] = useState<LeveyJenningsQCRun[]>(INITIAL_LEVEY_JENNINGS);
  const [newQcInstrument, setNewQcInstrument] = useState('Hematology Analyzer Channel A');
  const [newQcAnalyte, setNewQcAnalyte] = useState('Hemoglobin Control Level-2');
  const [newQcTarget, setNewQcTarget] = useState('13.5');
  const [newQcMeasured, setNewQcMeasured] = useState('13.7');
  const [reagents, setReagents] = useState<ReagentInventoryItem[]>(INITIAL_REAGENTS);

  // Panic Call Log & Blood Bank (synced with SQLite when wired via props)
  const [localPanicLogs, setLocalPanicLogs] = useState<CriticalPanicCallLog[]>(propPanicLogs && propPanicLogs.length > 0 ? propPanicLogs : INITIAL_PANIC_CALLS);
  const panicLogs = propPanicLogs && propPanicLogs.length > 0 ? propPanicLogs : localPanicLogs;
  const [newNurseName, setNewNurseName] = useState('Sr. Staff Nurse Farzana (Ward 3)');
  const [newReadBackConfirmed, setNewReadBackConfirmed] = useState(true);
  const [localBloodBank, setLocalBloodBank] = useState<BloodBankUnit[]>(propBloodBank && propBloodBank.length > 0 ? propBloodBank : INITIAL_BLOOD_BANK);
  const bloodBank = propBloodBank && propBloodBank.length > 0 ? propBloodBank : localBloodBank;

  const departments = ['All', 'Biochemistry', 'Hematology', 'Microbiology', 'Radiology', 'Cardiology', 'Gastroenterology'];

  const filteredCatalog = searchDiagnosticTests(searchQuery).filter(
    t => selectedDepartment === 'All' || t.department === selectedDepartment
  );

  // Numeric auto-flagger & Patient Delta Check
  const numericVal1 = parseFloat(resultParam1.replace(/[^0-9.-]/g, ''));
  const autoFlagStatus = !Number.isNaN(numericVal1)
    ? isCriticalDetected || numericVal1 > refMax1 * 1.5 || numericVal1 < refMin1 * 0.5
      ? 'Critical'
      : numericVal1 < refMin1
        ? 'Low'
        : numericVal1 > refMax1
          ? 'High'
          : 'Normal'
    : 'Custom Text';

  const activePatientObj = patients.find(p => p.mrin === activeOrder?.patientMrin);
  const priorLabReport = activePatientObj?.clinicLabReports?.[0];

  // Live merged home visits (any labOrder with homeCollection === true + pre-loaded field tasks)
  const mergedHomeVisits = useMemo(() => {
    const portalHomeOrders: HomeVisitTask[] = labOrders
      .filter(o => o.homeCollection && !homeVisits.some(h => h.id === o.orderId))
      .map(o => ({
        id: o.orderId,
        patientMrin: o.patientMrin,
        patientName: o.patientName,
        address: o.collectionAddress || 'Patient Home Address (Vitality Care)',
        phone: patients.find(p => p.mrin === o.patientMrin)?.phone || '+880 1700-000000',
        testName: o.testName,
        tubeType: 'Barcode Kit Assigned',
        slot: o.scheduledSlot || 'Today',
        barcodeScanned: o.status === 'sample_collected' || o.status === 'processing' || o.status === 'verified',
        stage: o.status === 'verified' || o.status === 'processing' ? 'Received in Lab' : o.status === 'sample_collected' ? 'Collected' : 'Assigned'
      }));
    return [...portalHomeOrders, ...homeVisits];
  }, [labOrders, homeVisits, patients]);

  const handlePullMiddlewareReading = () => {
    if (!activeOrder) return;
    const s = computeSuggestedReadings(activeOrder.testName);
    setResultParam1(s.p1);
    setRefMin1(s.min);
    setRefMax1(s.max);
    setResultParam2(s.p2);
    setIsCriticalDetected(s.abnormal);
    setLimsAuditTrail(prev => [
      `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Middleware pulled instrument values for ${activeOrder.orderId}`,
      ...prev
    ]);
  };

  const handleVerifyResults = () => {
    if (!activeOrder) return;
    if (!pathologistSigned) {
      showToast('Please apply Pathologist E-Signature authorization before releasing the final report.');
      return;
    }

    const results = [
      {
        parameter: 'Primary Value',
        value: resultParam1,
        unit: 'Lab Unit',
        normalRange: `${refMin1} - ${refMax1}`,
        isFlagged: isCriticalDetected || autoFlagStatus === 'High' || autoFlagStatus === 'Low' || autoFlagStatus === 'Critical'
      },
      { parameter: 'Secondary Differential', value: resultParam2, unit: 'Index', normalRange: 'Reference Check', isFlagged: false },
      { parameter: 'Authorized Pathologist', value: pathologistName, unit: 'E-Signed', normalRange: 'ISO 15189 Verified', isFlagged: false }
    ];

    onUpdateOrderStatus(activeOrder.orderId, 'verified', results, isCriticalDetected || autoFlagStatus === 'Critical');
    setLimsAuditTrail(prev => [
      `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • ${activeOrder.orderId} e-signed by ${pathologistName} & dispatched`,
      ...prev
    ]);

    const channels = [
      dispatchEmr && 'Vitality MD EMR',
      dispatchPatientApp && 'Vitality Care Patient App',
      dispatchWhatsapp && 'Patient WhatsApp/PDF'
    ]
      .filter(Boolean)
      .join(', ');

    confetti({ particleCount: 65, spread: 58, origin: { y: 0.6 } });
    showToast(`✓ Report verified and e-signed by ${pathologistName}.\nDispatched to: ${channels || 'LIS Archive'}.`);
  };

  const handleFlagRejection = () => {
    if (!activeOrder) return;
    const entry: SampleRejectionEntry = {
      id: `REJ-${Math.floor(110 + Math.random() * 880)}`,
      orderId: activeOrder.orderId,
      patientName: activeOrder.patientName,
      testName: activeOrder.testName,
      reason: rejectionReason,
      reportedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      recollectionStatus: 'Requested'
    };
    setRejections(prev => [entry, ...prev]);
    setLimsAuditTrail(prev => [
      `${entry.reportedAt} • Sample rejected (${entry.reason}) for ${activeOrder.orderId} — Recollection requested`,
      ...prev
    ]);
    showToast(`⚠ Sample flagged as "${rejectionReason}". Recollection request sent to Phlebotomy.`);
  };

  const handleLogPanicCall = (e: React.FormEvent) => {
    e.preventDefault();
    const target = panicTargetOrder;
    if (!target) return;
    const newLog: CriticalPanicCallLog = {
      id: `PNC-${Math.floor(100 + Math.random() * 899)}`,
      orderId: target.orderId,
      patientMrin: target.patientMrin,
      patientName: target.patientName,
      testName: target.testName,
      panicValue: `${resultParam1} (ALERT)`,
      criticalThreshold: 'Laboratory Panic Threshold Exceeded',
      notifiedStaff: newNurseName,
      wardLocation: 'Ward / Doctor Desk',
      readBackConfirmed: newReadBackConfirmed,
      notifiedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      dispatcherStaff: activeStaffName || 'Dr. Kamrul Hasan'
    };
    if (onAddPanicLog) {
      onAddPanicLog(newLog);
    } else {
      setLocalPanicLogs(prev => [newLog, ...prev]);
    }
    showToast(`✓ Critical panic call logged with verbal read-back for ${target.patientName}.`);
  };

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `BATCH-${Math.floor(500 + Math.random() * 499)}`;
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setLimsBatches(prev => [
      {
        batchId: id,
        department: newBatchDept,
        sampleCount: Math.max(4, labOrders.filter(o => o.status !== 'verified').length),
        instrumentChannel: 'Middleware Auto-Queue',
        stage: 'Accessioning',
        startedAt: nowStr,
        operator: activeStaffName || 'Rashedul Islam',
        isoStandard: 'ISO 15189'
      },
      ...prev
    ]);
    setLimsAuditTrail(prev => [`${nowStr} • Created batch run ${id} (${newBatchDept})`, ...prev]);
  };

  const handleAdvanceBatch = (batchId: string) => {
    const seq: LimsBatchRun['stage'][] = ['Accessioning', 'Preparation', 'Assay Running', 'QC Passed & Released'];
    setLimsBatches(prev =>
      prev.map(b => {
        if (b.batchId !== batchId) return b;
        const idx = seq.indexOf(b.stage);
        const next = seq[Math.min(seq.length - 1, idx + 1)];
        return { ...b, stage: next };
      })
    );
  };

  const handleAddQcRun = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(newQcTarget) || 13.5;
    const measured = parseFloat(newQcMeasured) || 13.7;
    const sd = Number((target * 0.025).toFixed(3)) || 0.2;
    const z = Number(((measured - target) / sd).toFixed(2));
    const status: LeveyJenningsQCRun['status'] = Math.abs(z) <= 2 ? 'In Control (1-2s)' : 'Out of Control (1-3s)';
    setQcRuns(prev => [
      {
        id: `qc-${Date.now()}`,
        instrumentName: newQcInstrument,
        analyte: newQcAnalyte,
        unit: 'g/dL',
        targetMean: target,
        standardDeviation: sd,
        measuredValue: measured,
        zScore: z,
        status,
        runDate: `Today ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        technologist: activeStaffName || 'Dr. Kamrul Hasan'
      },
      ...prev
    ]);
  };

  const handleAdvanceHomeVisit = (visit: HomeVisitTask) => {
    const seq: HomeVisitTask['stage'][] = ['Assigned', 'En Route', 'Collected', 'Received in Lab'];
    const idx = seq.indexOf(visit.stage);
    const nextStage = seq[Math.min(seq.length - 1, idx + 1)];

    if (homeVisits.some(h => h.id === visit.id)) {
      setHomeVisits(prev =>
        prev.map(h => (h.id === visit.id ? { ...h, stage: nextStage, barcodeScanned: nextStage === 'Collected' || nextStage === 'Received in Lab' ? true : h.barcodeScanned } : h))
      );
    } else {
      // It came from a real labOrder with homeCollection; update order status in backend!
      const mappedStatus: LabOrderItem['status'] =
        nextStage === 'Received in Lab' ? 'processing' : nextStage === 'Collected' ? 'sample_collected' : 'ordered';
      onUpdateOrderStatus(visit.id, mappedStatus);
    }
  };

  const handleIssueBloodUnit = (group: BloodBankUnit['bloodGroup']) => {
    if (onIssueBloodUnit) {
      onIssueBloodUnit(group);
      showToast(`✓ Crossmatched 1 PRBC unit (${group}) issued from Blood Bank.`, 'success');
      return;
    }
    setLocalBloodBank(prev =>
      prev.map(b => {
        if (b.bloodGroup !== group || b.prbcUnits <= 0) return b;
        const nextUnits = b.prbcUnits - 1;
        return { ...b, prbcUnits: nextUnits, status: nextUnits <= 2 ? 'Critical Shortage' : 'Optimal' };
      })
    );
  };

  if (!authenticated) {
    return (
      <SectorAccessGate
        sectorKey="lab"
        sectorBadge="Vitality-OS • Diagnostics & Blood Bank"
        sectorTitle="Laboratory (LIS / LIMS), Home Phlebotomy & Blood Bank"
        sectorSubtitle="Manage accessioning, specimen barcodes, middleware result import, pathologist e-signatures, LIMS batches, reagents, and home collection."
        hueShift={250}
        glowColor="255 75 58"
        icon={<FlaskConical className="w-6 h-6" />}
        staffProfiles={LAB_STAFF}
        kpis={[
          { label: 'Active Orders', value: labOrders.length, sub: 'LIS Queue' },
          { label: 'Home Visits', value: mergedHomeVisits.length, sub: 'Phlebotomy Dispatch' },
          { label: 'LIMS Batches', value: limsBatches.length, sub: 'ISO 15189' },
          { label: 'Blood Units', value: bloodBank.reduce((s, b) => s + b.prbcUnits, 0), sub: 'Ready in stock' }
        ]}
        shortcuts={[
          { id: 'worklist', label: 'LIS Worklist & E-Sign', badge: 'LIS' },
          { id: 'home_collection', label: 'Home Collection App', badge: 'Field' },
          { id: 'lims', label: 'LIMS Batch & Audit', badge: 'LIMS' },
          { id: 'qc', label: 'QC & Reagent Stock', badge: 'Quality' },
          { id: 'bloodbank', label: 'Blood Bank & Crossmatch', badge: 'Blood' }
        ]}
        onUnlock={(staff, tab) => {
          unlock(staff.name);
          if (tab) setActiveTab(tab as LabTabId);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F5FB] text-slate-800 p-4 md:p-8 pb-28 transition-colors relative overflow-hidden">
      <div data-vt-ignore="true" className="fixed inset-0 pointer-events-none opacity-30 z-0">
        <DarkVeil color="#8B75D7" speed={0.4} />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <div className="max-w-7xl mx-auto mb-6">
          <BorderGlow backgroundColor="#0b1120" glowColor="255 75 58" borderRadius={20} glowIntensity={0.6} className="p-4 sm:p-5 text-slate-100">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white flex items-center justify-center shadow-lg">
                  <FlaskConical className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-500/20 text-violet-300 border border-violet-500/30">
                      Vitality-OS Lab • {activeStaffName || 'Dr. Kamrul Hasan'}
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                    LIS, LIMS, Home Phlebotomy &amp; Blood Bank
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setIsOrderModalOpen(true)}
                  className="px-3.5 py-2 bg-[#8B75D7] hover:bg-[#7a64c4] text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Lab Order</span>
                </button>
                <button
                  onClick={onNavigateToDoctor}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
                >
                  <span>Vitality MD</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={lock}
                  className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-rose-950/70 border border-slate-700 text-slate-300 hover:text-rose-300 text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Lock Lab</span>
                </button>
              </div>
            </div>
          </BorderGlow>

          {/* 7 Laboratory Tabs */}
          <div className="flex items-center gap-2 mt-4 overflow-x-auto pb-2 border-b border-indigo-200/60">
            <button
              onClick={() => setActiveTab('worklist')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                activeTab === 'worklist' ? 'bg-[#34466F] text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <FlaskConical className="w-4 h-4 text-[#8B75D7]" />
              <span>1. LIS Worklist ({labOrders.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('home_collection')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                activeTab === 'home_collection' ? 'bg-emerald-700 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Truck className="w-4 h-4 text-emerald-500" />
              <span>2. Home Collection App ({mergedHomeVisits.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('lims')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                activeTab === 'lims' ? 'bg-[#34466F] text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Layers className="w-4 h-4 text-indigo-500" />
              <span>3. LIMS Batches &amp; Compliance ({limsBatches.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('qc')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                activeTab === 'qc' ? 'bg-[#34466F] text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              <span>4. QC &amp; Reagents ({reagents.filter(r => r.testsRemaining < r.minThreshold).length} Low)</span>
            </button>

            <button
              onClick={() => setActiveTab('panic')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                activeTab === 'panic' ? 'bg-rose-700 text-white shadow-sm' : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
              }`}
            >
              <Phone className="w-4 h-4 text-rose-600" />
              <span>5. Panic Log &amp; Rejections ({panicLogs.length + rejections.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('bloodbank')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                activeTab === 'bloodbank' ? 'bg-[#34466F] text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Droplet className="w-4 h-4 text-rose-600" />
              <span>6. Blood Bank &amp; Crossmatch</span>
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto">
          {/* ======================================================== */}
          {/* TAB 1: LIS ORDER ACCESSIONING, MIDDLEWARE & E-SIGNATURE  */}
          {/* ======================================================== */}
          {activeTab === 'worklist' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left 5 Columns: Order & Accessioning Queue */}
              <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-sm border border-indigo-100 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#34466F]">LIS Order &amp; Accessioning Queue</h2>
                  <span className="text-xs font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full border border-indigo-200">
                    {filteredWorklist.length} Orders
                  </span>
                </div>

                {/* Search + Filter Pills */}
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Search order ID, patient, or test..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-indigo-400"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {([
                      { id: 'all', label: 'All' },
                      { id: 'urgent', label: 'STAT / Urgent' },
                      { id: 'home', label: 'Home Pickup' },
                      { id: 'verified', label: 'Verified' }
                    ] as const).map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setWorklistFilter(f.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                          worklistFilter === f.id ? 'bg-[#34466F] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
                  {filteredWorklist.map(order => {
                    const isSelected = order.orderId === activeOrder?.orderId;
                    const tatTarget = order.priority === 'urgent' ? '30m STAT' : '2h Standard';
                    return (
                      <div
                        key={order.orderId}
                        onClick={() => setSelectedOrderId(order.orderId)}
                        className={`p-4 rounded-2xl cursor-pointer transition border text-left ${
                          isSelected ? 'bg-[#34466F] text-white shadow-md border-[#34466F]' : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200/80'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-xs font-mono font-extrabold px-2 py-0.5 rounded ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
                              {order.orderId}
                            </span>
                            {order.homeCollection && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                                Home Visit
                              </span>
                            )}
                          </div>
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                              order.status === 'verified'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : order.priority === 'urgent'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {order.status.replace('_', ' ')}
                          </span>
                        </div>

                        <div className="font-extrabold text-sm">{order.testName}</div>
                        <div className={`text-xs mt-0.5 ${isSelected ? 'text-indigo-200' : 'text-slate-500'}`}>
                          {order.patientName} ({order.patientMrin})
                        </div>

                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200/30 text-[11px]">
                          <span className={`flex items-center gap-1 ${isSelected ? 'text-indigo-100' : 'text-slate-500'}`}>
                            <Clock className="w-3 h-3" />
                            {tatTarget} • {order.department}
                          </span>
                          <span className={`font-bold ${isSelected ? 'text-white' : 'text-slate-800'}`}>৳{order.priceBDT}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right 7 Columns: LIS Processing, Middleware, Delta Check & E-Sign */}
              <div className="lg:col-span-7 bg-white rounded-3xl p-6 md:p-7 shadow-sm border border-indigo-100 space-y-5">
                {activeOrder ? (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="font-mono text-xs font-bold text-[#8B75D7] bg-indigo-50 px-2 py-0.5 rounded">
                            {activeOrder.orderId}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">{activeOrder.department}</span>
                          <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                            TAT SLA: {activeOrder.priority === 'urgent' ? '30 mins' : '2 hours'}
                          </span>
                        </div>
                        <h2 className="text-xl font-black text-[#34466F]">{activeOrder.testName}</h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Patient: <strong className="text-slate-800">{activeOrder.patientName}</strong> ({activeOrder.patientMrin}) • Ordered by {activeOrder.doctorName}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            const steps: LabOrderItem['status'][] = ['ordered', 'sample_collected', 'processing', 'verified'];
                            const idx = steps.indexOf(activeOrder.status);
                            const nextStatus = idx >= 0 && idx < steps.length - 1 ? steps[idx + 1] : 'verified';
                            if (nextStatus === 'verified') {
                              const s = computeSuggestedReadings(activeOrder.testName);
                              setResultParam1(s.p1);
                              setRefMin1(s.min);
                              setRefMax1(s.max);
                              setResultParam2(s.p2);
                              setIsCriticalDetected(s.abnormal);
                              const autoResults = [
                                {
                                  parameter: 'Primary Value',
                                  value: s.p1,
                                  unit: 'Lab Unit',
                                  normalRange: `${s.min} - ${s.max}`,
                                  isFlagged: s.abnormal
                                },
                                { parameter: 'Secondary Differential', value: s.p2, unit: 'Index', normalRange: 'Reference Check', isFlagged: false },
                                { parameter: 'Verified Via', value: 'Barcode Auto-Verify', unit: 'LIS', normalRange: 'ISO 15189', isFlagged: false }
                              ];
                              onUpdateOrderStatus(activeOrder.orderId, 'verified', autoResults, s.abnormal);
                              setLimsAuditTrail(prev => [
                                `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Barcode scan verified ${activeOrder.orderId} (${s.p1}${s.abnormal ? ' — ABNORMAL' : ''})`,
                                ...prev
                              ]);
                              setBarcodeLabelMessage(
                                `Barcode #BC-${activeOrder.orderId} verified with structured results (${s.p1}, ${s.p2}).`
                              );
                              showToast(`✓ Order ${activeOrder.orderId} verified & pushed to Doctor EMR + Patient App.`);
                            } else {
                              onUpdateOrderStatus(activeOrder.orderId, nextStatus);
                              setBarcodeLabelMessage(
                                `Barcode #BC-${activeOrder.orderId} scanned: status advanced to "${nextStatus.replace('_', ' ')}".`
                              );
                            }
                          }}
                          className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition"
                        >
                          <QrCode className="w-4 h-4" />
                          <span>
                            {activeOrder.status === 'verified' ? 'Verified ✓' : 'Simulate Barcode Scan'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setBarcodeLabelMessage(
                              `Barcode Label #BC-${activeOrder.orderId} generated for ${activeOrder.patientName} (${activeOrder.testName}).`
                            )
                          }
                          className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition"
                        >
                          <QrCode className="w-4 h-4 text-indigo-600" />
                          <span>Barcode Label</span>
                        </button>
                      </div>
                    </div>

                    {barcodeLabelMessage && (
                      <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-900 flex items-center justify-between">
                        <span>{barcodeLabelMessage}</span>
                        <button onClick={() => setBarcodeLabelMessage(null)} className="text-indigo-500 hover:text-indigo-800">✕</button>
                      </div>
                    )}

                    {/* Barcode Chain of Custody */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                        Sample Barcode Chain of Custody (Click stage to update)
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(['ordered', 'sample_collected', 'processing', 'verified'] as const).map((st, idx) => {
                          const isDone =
                            activeOrder.status === st ||
                            st === 'ordered' ||
                            (st === 'sample_collected' && (activeOrder.status === 'processing' || activeOrder.status === 'verified')) ||
                            (st === 'processing' && activeOrder.status === 'verified');
                          return (
                            <button
                              type="button"
                              key={st}
                              onClick={() => onUpdateOrderStatus(activeOrder.orderId, st)}
                              className={`p-2.5 rounded-xl text-center text-xs font-bold transition border ${
                                isDone ? 'bg-[#34466F] text-white border-[#34466F] shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <div className="text-[10px] opacity-75">Step {idx + 1}</div>
                              <div className="text-xs capitalize mt-0.5">{st.replace('_', ' ')}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Instrument Middleware Sync + Delta Check */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-extrabold">Instrument Middleware</div>
                          <p className="text-[11px] text-slate-400">Import readings automatically without manual typing.</p>
                        </div>
                        <button
                          type="button"
                          onClick={handlePullMiddlewareReading}
                          className="px-3.5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold shrink-0 flex items-center gap-1.5 transition"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Import Results</span>
                        </button>
                      </div>

                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs">
                        <div className="font-extrabold text-amber-950 flex items-center justify-between">
                          <span>Patient Delta Check</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-200/70 text-amber-900">Prior Baseline</span>
                        </div>
                        {priorLabReport ? (
                          <p className="text-[11px] text-amber-900 mt-1">
                            Last ({priorLabReport.date}): <strong>{priorLabReport.parameters[0]?.name}</strong> ={' '}
                            <span className="font-bold">{priorLabReport.parameters[0]?.value} {priorLabReport.parameters[0]?.unit}</span>
                          </p>
                        ) : (
                          <p className="text-[11px] text-amber-800 mt-1">No prior baseline report on file for this patient.</p>
                        )}
                      </div>
                    </div>

                    {/* Reference Range Comparison & Automated Flagging */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Result Entry &amp; Auto-Flagging
                        </h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                            autoFlagStatus === 'Critical'
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : autoFlagStatus === 'High' || autoFlagStatus === 'Low'
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          }`}
                        >
                          Auto-Flag: {autoFlagStatus}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                          <label className="font-bold text-slate-700 block mb-1">Primary Value</label>
                          <input
                            type="text"
                            value={resultParam1}
                            onChange={e => setResultParam1(e.target.value)}
                            className="w-full p-2 bg-white rounded-xl border border-slate-200 font-extrabold text-[#34466F] text-sm"
                          />
                          <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-500">
                            <span>Ref Range:</span>
                            <input
                              type="number"
                              step="0.1"
                              value={refMin1}
                              onChange={e => setRefMin1(parseFloat(e.target.value) || 0)}
                              className="w-14 px-1.5 py-0.5 bg-white border border-slate-200 rounded"
                            />
                            <span>to</span>
                            <input
                              type="number"
                              step="0.1"
                              value={refMax1}
                              onChange={e => setRefMax1(parseFloat(e.target.value) || 0)}
                              className="w-14 px-1.5 py-0.5 bg-white border border-slate-200 rounded"
                            />
                          </div>
                        </div>

                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                          <label className="font-bold text-slate-700 block mb-1">Secondary Parameter</label>
                          <input
                            type="text"
                            value={resultParam2}
                            onChange={e => setResultParam2(e.target.value)}
                            className="w-full p-2 bg-white rounded-xl border border-slate-200 font-extrabold text-[#34466F] text-sm"
                          />
                          <span className="text-[10px] text-slate-400 block mt-2">Included in released EMR &amp; patient report</span>
                        </div>
                      </div>

                      {/* Pathologist E-Signature & Multi-Channel Dispatch */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-2">
                          <label className="flex items-center justify-between font-extrabold text-indigo-950 cursor-pointer">
                            <span className="flex items-center gap-1.5">
                              <FileCheck2 className="w-4 h-4 text-indigo-600" />
                              Pathologist E-Signature
                            </span>
                            <input
                              type="checkbox"
                              checked={pathologistSigned}
                              onChange={e => setPathologistSigned(e.target.checked)}
                              className="w-4 h-4 accent-indigo-600"
                            />
                          </label>
                          <input
                            type="text"
                            value={pathologistName}
                            onChange={e => setPathologistName(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white rounded-xl border border-indigo-200 font-semibold text-slate-800 text-[11px]"
                          />
                        </div>

                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                          <div className="font-extrabold text-slate-800 flex items-center gap-1.5">
                            <Send className="w-3.5 h-3.5 text-teal-600" />
                            <span>Multi-Channel Report Dispatch</span>
                          </div>
                          <div className="flex flex-wrap gap-2 text-[11px]">
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input type="checkbox" checked={dispatchEmr} onChange={e => setDispatchEmr(e.target.checked)} className="accent-teal-600" />
                              <span>Vitality MD (EMR)</span>
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input type="checkbox" checked={dispatchPatientApp} onChange={e => setDispatchPatientApp(e.target.checked)} className="accent-teal-600" />
                              <span>Vitality Care</span>
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input type="checkbox" checked={dispatchWhatsapp} onChange={e => setDispatchWhatsapp(e.target.checked)} className="accent-teal-600" />
                              <span>PDF / WhatsApp</span>
                            </label>
                          </div>
                        </div>
                      </div>

                      {/* Critical Panic Trigger & Sample Rejection */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <label className="p-3 bg-rose-50 rounded-2xl border border-rose-200 flex items-center justify-between cursor-pointer">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                            <span className="font-bold text-rose-900">Flag Critical Panic Value</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={isCriticalDetected}
                            onChange={e => setIsCriticalDetected(e.target.checked)}
                            className="w-4 h-4 accent-rose-600"
                          />
                        </label>

                        <div className="p-2.5 bg-slate-100 rounded-2xl border border-slate-200 flex items-center gap-2">
                          <select
                            value={rejectionReason}
                            onChange={e => setRejectionReason(e.target.value as any)}
                            className="flex-1 bg-white px-2 py-1.5 rounded-xl border border-slate-200 text-[11px] font-semibold"
                          >
                            <option>Hemolyzed Specimen</option>
                            <option>Clotted EDTA Sample</option>
                            <option>Insufficient Volume (QNS)</option>
                            <option>Unlabeled Vial</option>
                          </select>
                          <button
                            type="button"
                            onClick={handleFlagRejection}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold shrink-0 transition"
                          >
                            Reject Vial
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={handleVerifyResults}
                      className="w-full py-3.5 bg-[#8B75D7] hover:bg-[#7a64c4] text-white font-extrabold text-sm rounded-2xl shadow-lg flex items-center justify-center gap-2 transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Authorize E-Signature &amp; Dispatch Report</span>
                    </button>
                  </>
                ) : (
                  <div className="py-12 text-center text-slate-400 text-xs">Select an order from the LIS queue to process results.</div>
                )}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: PHLEBOTOMY MOBILE & HOME SAMPLE COLLECTION        */}
          {/* ======================================================== */}
          {activeTab === 'home_collection' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-black text-slate-900">Phlebotomist Home-Collection App</h2>
                  <p className="text-xs text-slate-500">
                    Live doorstep collection dispatches, patient addresses, barcode scans, and specimen draw guide.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  {mergedHomeVisits.filter(v => v.stage !== 'Received in Lab').length} Active Field Stops
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {mergedHomeVisits.map(visit => (
                  <div key={visit.id} className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 flex flex-col justify-between space-y-4">
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">{visit.id}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            visit.stage === 'Received in Lab'
                              ? 'bg-emerald-100 text-emerald-800'
                              : visit.stage === 'Collected'
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {visit.stage}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900">{visit.patientName}</h3>
                      <p className="font-semibold text-indigo-700">{visit.testName}</p>
                      <div className="flex items-start gap-1.5 text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{visit.address}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                        <span>Slot: {visit.slot}</span>
                        <span>{visit.barcodeScanned ? '✓ Barcode Scanned' : 'Barcode Pending'}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={visit.stage === 'Received in Lab'}
                      onClick={() => handleAdvanceHomeVisit(visit)}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-extrabold transition"
                    >
                      {visit.stage === 'Assigned'
                        ? 'Start Route'
                        : visit.stage === 'En Route'
                          ? 'Scan Barcode & Collect'
                          : visit.stage === 'Collected'
                            ? 'Mark Received in Lab'
                            : 'Delivered to Lab'}
                    </button>
                  </div>
                ))}
              </div>

              {/* Phlebotomy Draw Order & Vacuum Tube Guide */}
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-indigo-100">
                <h3 className="text-sm font-extrabold text-[#34466F] mb-1">Standard Phlebotomy Tube Order of Draw</h3>
                <p className="text-xs text-slate-500 mb-4">Follow exact draw sequence to avoid additive cross-contamination during field and bedside collections.</p>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-center">
                    <div className="w-7 h-7 rounded-full bg-amber-400 mx-auto mb-1.5 shadow" />
                    <span className="font-extrabold text-amber-950 block">1. Blood Culture</span>
                    <span className="text-[11px] text-amber-800 block">SPS Broth Bottle</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-center">
                    <div className="w-7 h-7 rounded-full bg-sky-400 mx-auto mb-1.5 shadow" />
                    <span className="font-extrabold text-blue-950 block">2. Light Blue</span>
                    <span className="text-[11px] text-blue-800 block">PT/INR, D-Dimer</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-center">
                    <div className="w-7 h-7 rounded-full bg-rose-500 mx-auto mb-1.5 shadow" />
                    <span className="font-extrabold text-rose-950 block">3. Red / Gold Gel</span>
                    <span className="text-[11px] text-rose-800 block">Chemistry &amp; Troponin</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-purple-50 border border-purple-200 text-center">
                    <div className="w-7 h-7 rounded-full bg-purple-500 mx-auto mb-1.5 shadow" />
                    <span className="font-extrabold text-purple-950 block">4. Lavender (EDTA)</span>
                    <span className="text-[11px] text-purple-800 block">CBC, ESR, HbA1c</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-100 border border-slate-300 text-center">
                    <div className="w-7 h-7 rounded-full bg-slate-400 mx-auto mb-1.5 shadow" />
                    <span className="font-extrabold text-slate-900 block">5. Grey (Fluoride)</span>
                    <span className="text-[11px] text-slate-700 block">Fasting Glucose</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: LIMS BATCH LIFECYCLE & ISO COMPLIANCE AUDIT TRAIL */}
          {/* ======================================================== */}
          {activeTab === 'lims' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-black text-[#34466F]">LIMS High-Volume Batch &amp; Sample Lifecycle</h2>
                    <p className="text-xs text-slate-500">Manage multi-sample batches, instrument channels, and full chain of custody.</p>
                  </div>
                  <form onSubmit={handleCreateBatch} className="flex items-center gap-2">
                    <select
                      value={newBatchDept}
                      onChange={e => setNewBatchDept(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                    >
                      <option>Immunoassay &amp; Endocrinology</option>
                      <option>High-Volume Hematology</option>
                      <option>Clinical Microbiology</option>
                    </select>
                    <button type="submit" className="px-3.5 py-2 rounded-xl bg-[#34466F] hover:bg-indigo-800 text-white text-xs font-bold shrink-0">
                      + New Batch
                    </button>
                  </form>
                </div>

                <div className="space-y-3">
                  {limsBatches.map(b => (
                    <div key={b.batchId} className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-extrabold px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700">{b.batchId}</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                            {b.isoStandard}
                          </span>
                          <span className="text-slate-400">Started {b.startedAt}</span>
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-900">{b.department}</h3>
                        <p className="text-slate-600">
                          <strong>{b.sampleCount} specimens</strong> • {b.instrumentChannel} • Lead: {b.operator}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-800 font-bold">{b.stage}</span>
                        {b.stage !== 'QC Passed & Released' && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceBatch(b.batchId)}
                            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition"
                          >
                            Next Stage
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-sm border border-indigo-100 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-sm font-extrabold text-[#34466F]">ISO 15189 / NABL Compliance Audit Log</h3>
                  </div>
                </div>
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto text-xs">
                  {limsAuditTrail.map((entry, idx) => (
                    <div key={idx} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 font-medium">
                      {entry}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 4: QUALITY CONTROL (QC) & REAGENT INVENTORY          */}
          {/* ======================================================== */}
          {activeTab === 'qc' && (
            <div className="space-y-6">
              {/* Reagent & Kit Inventory Section */}
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-indigo-100 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-[#34466F] flex items-center gap-2">
                      <Package className="w-5 h-5 text-indigo-600" />
                      Reagent, Test Kit &amp; Consumable Inventory
                    </h2>
                    <p className="text-xs text-slate-500">Live lot tracking, test capacity remaining, and expiry alerts.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  {reagents.map(r => {
                    const isLow = r.testsRemaining < r.minThreshold;
                    return (
                      <div key={r.id} className={`p-4 rounded-2xl border space-y-2 ${isLow ? 'bg-amber-50 border-amber-300' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] text-slate-500">{r.lotNumber}</span>
                          {isLow && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800">
                              Low Stock
                            </span>
                          )}
                        </div>
                        <div className="font-extrabold text-slate-900">{r.name}</div>
                        <div className="flex justify-between text-[11px] text-slate-600">
                          <span>Remaining: <strong>{r.testsRemaining} tests</strong></span>
                          <span>Exp: {r.expiryDate}</span>
                        </div>
                        <button
                          type="button"
                          disabled={r.reorderRequested}
                          onClick={() =>
                            setReagents(prev => prev.map(item => (item.id === r.id ? { ...item, reorderRequested: true } : item)))
                          }
                          className="w-full py-1.5 rounded-xl bg-slate-900 hover:bg-indigo-700 disabled:bg-emerald-100 disabled:text-emerald-800 text-white font-bold transition"
                        >
                          {r.reorderRequested ? '✓ Reorder Sent to Procurement' : 'Request Restock'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Daily Calibration QC Runs + Add Form */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 space-y-4">
                  <div className="bg-white rounded-3xl p-5 shadow-sm border border-indigo-100 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#34466F]">Levey-Jennings Quality Control Checks</h3>
                      <p className="text-xs text-slate-500">Daily calibration runs and Westgard Z-score evaluation.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {qcRuns.map(qc => (
                      <div key={qc.id} className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 text-xs space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="font-mono text-[10px] text-slate-400 block">{qc.instrumentName}</span>
                            <h4 className="font-extrabold text-[#34466F] text-sm">{qc.analyte}</h4>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {qc.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl text-center">
                          <div>
                            <span className="text-[10px] text-slate-400 block">Target</span>
                            <span className="font-bold text-slate-800">{qc.targetMean} {qc.unit}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">Measured</span>
                            <span className="font-extrabold text-emerald-700">{qc.measuredValue} {qc.unit}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">Z-Score</span>
                            <span className="font-mono font-bold text-indigo-700">{qc.zScore > 0 ? `+${qc.zScore}` : qc.zScore} SD</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-slate-400 text-[10px]">
                          <span>Run: {qc.runDate}</span>
                          <span>Operator: {qc.technologist}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleAddQcRun} className="lg:col-span-4 bg-white rounded-3xl p-6 shadow-sm border border-indigo-100 space-y-3.5 text-xs h-fit">
                  <h3 className="text-sm font-extrabold text-[#34466F]">Log Daily QC Check</h3>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Channel / Bench</label>
                    <input value={newQcInstrument} onChange={e => setNewQcInstrument(e.target.value)} className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Control Analyte</label>
                    <input value={newQcAnalyte} onChange={e => setNewQcAnalyte(e.target.value)} className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Target Mean</label>
                      <input type="number" step="0.1" value={newQcTarget} onChange={e => setNewQcTarget(e.target.value)} className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50" />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Measured</label>
                      <input type="number" step="0.1" value={newQcMeasured} onChange={e => setNewQcMeasured(e.target.value)} className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50" />
                    </div>
                  </div>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold transition">
                    Record QC Calibration Run
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 5: CRITICAL PANIC REGISTER & REJECTION RECOLLECTIONS */}
          {/* ======================================================== */}
          {activeTab === 'panic' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-sm border border-rose-200">
                  <h2 className="text-base font-extrabold text-rose-900 mb-1 flex items-center gap-2">
                    <Phone className="w-5 h-5 text-rose-600" />
                    Critical Panic Telephone Log
                  </h2>
                  <p className="text-xs text-rose-700 mb-4">
                    Document verbal read-back when critical laboratory thresholds are exceeded.
                  </p>

                  <form onSubmit={handleLogPanicCall} className="space-y-3.5 text-xs">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Select Patient Order</label>
                      <select
                        value={panicSelectedOrderId || activeOrder?.orderId || ''}
                        onChange={e => {
                          setPanicSelectedOrderId(e.target.value);
                          setSelectedOrderId(e.target.value);
                        }}
                        className="w-full p-2.5 bg-slate-50 rounded-xl border border-rose-300 font-bold text-slate-900 outline-none"
                      >
                        {labOrders.map(order => (
                          <option key={order.orderId} value={order.orderId}>
                            {order.patientName} ({order.patientMrin}) • {order.testName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Notified Nurse / Physician</label>
                      <input
                        type="text"
                        required
                        value={newNurseName}
                        onChange={e => setNewNurseName(e.target.value)}
                        className="w-full p-2 bg-slate-50 rounded-xl border border-slate-200"
                      />
                    </div>

                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between">
                      <span className="font-bold text-amber-900">Verbal Read-Back Confirmed</span>
                      <input
                        type="checkbox"
                        checked={newReadBackConfirmed}
                        onChange={e => setNewReadBackConfirmed(e.target.checked)}
                        className="w-4 h-4 accent-amber-600"
                      />
                    </div>

                    <button type="submit" className="w-full py-3 bg-rose-700 hover:bg-rose-800 text-white font-extrabold rounded-xl shadow transition">
                      Record Critical Panic Call
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-7 bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
                  <h3 className="text-sm font-extrabold text-[#34466F] mb-3">Panic Read-Back &amp; Rejected Specimen Log</h3>
                  <div className="space-y-2.5 overflow-y-auto max-h-[380px] text-xs">
                    {panicLogs.map(log => (
                      <div key={log.id} className="p-3.5 rounded-2xl bg-rose-50/50 border border-rose-200 flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-extrabold text-rose-900">{log.id}</span>
                            <span className="font-bold text-slate-900">{log.testName}</span>
                          </div>
                          <div className="text-rose-700 font-black mt-0.5">{log.panicValue}</div>
                          <div className="text-slate-600 mt-1">Notified: <strong>{log.notifiedStaff}</strong></div>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full block mb-1">
                            ✓ Read-Back Confirmed
                          </span>
                          <span className="text-slate-500 font-mono text-[10px]">{log.notifiedAt}</span>
                        </div>
                      </div>
                    ))}

                    {rejections.map(rej => (
                      <div key={rej.id} className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <XCircle className="w-4 h-4 text-amber-700" />
                            <span className="font-bold text-slate-900">{rej.patientName} • {rej.testName}</span>
                          </div>
                          <div className="text-amber-900 font-bold mt-0.5">Rejected: {rej.reason}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setRejections(prev =>
                              prev.map(r => (r.id === rej.id ? { ...r, recollectionStatus: 'Recollected' } : r))
                            )
                          }
                          className="px-3 py-1 rounded-xl bg-white border border-amber-300 text-amber-900 font-bold text-[11px]"
                        >
                          {rej.recollectionStatus}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 6: BLOOD BANK & CROSSMATCH INVENTORY                 */}
          {/* ======================================================== */}
          {activeTab === 'bloodbank' && (
            <div className="space-y-4">
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-indigo-100 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-[#34466F]">Blood Bank &amp; Crossmatch Inventory</h2>
                  <p className="text-xs text-slate-500">Live Packed Red Cells (PRBC), Fresh Frozen Plasma (FFP), and Platelets</p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200">
                  Crossmatch Ready
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {bloodBank.map(b => (
                  <div key={b.bloodGroup} className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 text-xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-black text-rose-700">{b.bloodGroup}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${b.status === 'Optimal' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                        {b.status}
                      </span>
                    </div>

                    <div className="space-y-1 pt-1 border-t border-slate-100">
                      <div className="flex justify-between">
                        <span className="text-slate-500">PRBC Units:</span>
                        <span className="font-extrabold text-slate-800">{b.prbcUnits} Units</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">FFP Plasma:</span>
                        <span className="font-bold text-slate-700">{b.ffpUnits} Units</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Platelets:</span>
                        <span className="font-bold text-slate-700">{b.plateletConcentrateUnits} Units</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={b.prbcUnits <= 0}
                      onClick={() => handleIssueBloodUnit(b.bloodGroup)}
                      className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-500 text-white font-bold transition"
                    >
                      Crossmatch &amp; Issue 1 Unit
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {isOrderModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div className="bg-white rounded-3xl p-6 md:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                <h2 className="text-lg font-black text-[#34466F]">Order Diagnostic Test to Lab Worklist</h2>
                <button onClick={() => setIsOrderModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Target Patient</label>
                  <select
                    value={selectedPatientMrin}
                    onChange={e => setSelectedPatientMrin(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                  >
                    {patients.map(p => (
                      <option key={p.mrin} value={p.mrin}>{p.fullName} ({p.mrin})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Department Filter</label>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {departments.map(dept => (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => setSelectedDepartment(dept)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          selectedDepartment === dept ? 'bg-[#34466F] text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {dept}
                      </button>
                    ))}
                  </div>

                  <label className="text-xs font-bold text-slate-700 block mb-1">Filter Test Catalog</label>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Type test name (e.g. Troponin, CBC, HbA1c)..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs mb-2"
                  />
                  <div className="max-h-60 overflow-y-auto space-y-1.5 border border-slate-100 rounded-xl p-2">
                    {filteredCatalog.slice(0, 8).map(t => (
                      <div
                        key={t.id}
                        onClick={() => {
                          onOrderNewTest(t, selectedPatientMrin);
                          setIsOrderModalOpen(false);
                        }}
                        className="p-2.5 hover:bg-indigo-50 rounded-lg cursor-pointer transition flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-800">{t.name}</span>
                          <span className="text-[10px] text-slate-400 ml-2">({t.department})</span>
                        </div>
                        <span className="font-mono font-bold text-[#8B75D7]">৳{t.priceBDT} BDT</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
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
            { icon: <FlaskConical className="w-5 h-5 text-violet-400" />, label: 'LIS Worklist', active: activeTab === 'worklist', badge: labOrders.length, onClick: () => setActiveTab('worklist') },
            { icon: <Truck className="w-5 h-5 text-emerald-400" />, label: 'Home Collection', active: activeTab === 'home_collection', badge: mergedHomeVisits.length, onClick: () => setActiveTab('home_collection') },
            { icon: <Layers className="w-5 h-5 text-indigo-400" />, label: 'LIMS Batches', active: activeTab === 'lims', onClick: () => setActiveTab('lims') },
            { icon: <BarChart3 className="w-5 h-5 text-teal-400" />, label: 'QC & Reagents', active: activeTab === 'qc', onClick: () => setActiveTab('qc') },
            { icon: <Phone className="w-5 h-5 text-rose-400" />, label: 'Panic & Rejections', active: activeTab === 'panic', onClick: () => setActiveTab('panic') },
            { icon: <Droplet className="w-5 h-5 text-red-400" />, label: 'Blood Bank', active: activeTab === 'bloodbank', onClick: () => setActiveTab('bloodbank') },
            { separator: true },
            { icon: <Lock className="w-5 h-5 text-rose-300" />, label: 'Lock Lab', onClick: lock }
          ]}
        />
      </div>
    </div>
  );
}
