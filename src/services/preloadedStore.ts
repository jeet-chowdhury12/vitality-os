import { INITIAL_PATIENTS, PatientRecord } from '../data/patientsDatabase';
import {
  INITIAL_TRIAGE_DOSSIERS,
  INITIAL_LAB_ORDERS,
  INITIAL_BEDS,
  INITIAL_NOTIFICATIONS,
  INITIAL_AUDIT_LOGS,
  INITIAL_PHARMACY_INVENTORY,
  INITIAL_STAT_REQUESTS,
  INITIAL_NARCOTICS_LEDGER,
  INITIAL_COLD_CHAIN_LOGS,
  INITIAL_VISITOR_PASSES,
  INITIAL_CASHIER_DEPOSITS,
  INITIAL_PANIC_CALLS,
  INITIAL_BLOOD_BANK,
  TriageDossier,
  LabOrderItem,
  HospitalBed,
  HospitalNotification,
  AuditLogItem,
  PharmacyMedicineItem,
  StatMedicationRequest,
  NarcoticsLedgerItem,
  ColdChainLogEntry,
  VisitorGatePass,
  CashierDepositSlip,
  PharmacyInvoice,
  CriticalPanicCallLog,
  BloodBankUnit
} from '../data/hospitalStore';
import type {
  HospitalFullState,
  HospitalStreamEvent,
  PatientAppointment,
  PatientDocument,
  PatientDependent,
  PatientMembership,
  DoorstepBooking,
  PatientBillingTransaction,
  FaceRegistrationConsent,
  PatientPortalBundle,
  WardTelemetryItem,
  WardAlertRequest,
  OtSuiteCase,
  ClinicalIncidentItem,
  PatientLoginAccountHint
} from './hospitalApi';

export const PRELOADED_SHEET_KEY = 'vitality_os_connected_sheet_v1';
const SYNC_CHANNEL_NAME = 'vitality_os_sheet_sync';

export interface ConnectedHospitalSheet extends HospitalFullState {
  version: number;
  updatedAt: string;
  otCases: OtSuiteCase[];
  incidents: ClinicalIncidentItem[];
  panicLogs: CriticalPanicCallLog[];
  bloodBank: BloodBankUnit[];
  appointments: PatientAppointment[];
  documents: PatientDocument[];
  dependents: PatientDependent[];
  memberships: Record<string, PatientMembership>;
  doorstepBookings: DoorstepBooking[];
  transactions: PatientBillingTransaction[];
  faceConsents: Record<string, FaceRegistrationConsent>;
  prescriptionHistory: Record<string, PatientRecord['activePrescription'][]>;
}

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function todayIso(): string {
  return new Date().toISOString().split('T')[0];
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

function computeNews2(hr: number, spo2: number, sysBp: number, tempF: number, rr: number): {
  score: number;
  riskLevel: WardTelemetryItem['riskLevel'];
} {
  let score = 0;
  if (rr <= 8 || rr >= 25) score += 3;
  else if (rr >= 21) score += 2;
  else if (rr <= 11) score += 1;

  if (spo2 <= 91) score += 3;
  else if (spo2 <= 93) score += 2;
  else if (spo2 <= 95) score += 1;

  if (sysBp <= 90 || sysBp >= 220) score += 3;
  else if (sysBp <= 100) score += 2;
  else if (sysBp <= 110) score += 1;

  if (hr <= 40 || hr >= 131) score += 3;
  else if (hr >= 111) score += 2;
  else if (hr <= 50 || hr >= 91) score += 1;

  const tempC = (tempF - 32) * (5 / 9);
  if (tempC <= 35.0) score += 3;
  else if (tempC >= 39.1) score += 2;
  else if (tempC <= 36.0 || tempC >= 38.1) score += 1;

  const riskLevel: WardTelemetryItem['riskLevel'] = score >= 5 ? 'critical' : score >= 3 ? 'watch' : 'stable';
  return { score, riskLevel };
}

function buildInitialWardTelemetry(): WardTelemetryItem[] {
  const ts = nowTime();
  const seeds: Array<[string, string, string, string, number, number, number, number, number, number]> = [
    ['B-101', 'ICU', 'MRIN-89210', 'Arthur Pendelton', 76, 98, 128, 82, 98.4, 16],
    ['B-102', 'CCU', 'MRIN-50101', 'Rafiqul Islam', 74, 98, 118, 76, 98.6, 16],
    ['B-103', 'HDU', 'MRIN-44109', 'Elena Rostova', 72, 99, 116, 74, 98.2, 15],
    ['B-104', 'HDU', 'MRIN-50102', 'Farhana Begum', 82, 96, 126, 80, 98.7, 18],
    ['B-105', 'General-A', 'MRIN-50103', 'Mahmudul Hasan', 78, 97, 132, 84, 98.5, 17],
    ['B-106', 'General-B', 'MRIN-50107', 'Sadia Afrin', 80, 99, 122, 78, 98.4, 16]
  ];
  return seeds.map(([bedCode, wardName, patientMrin, patientName, heartRate, spo2, bpSystolic, bpDiastolic, tempF, respRate]) => {
    const { score, riskLevel } = computeNews2(heartRate, spo2, bpSystolic, tempF, respRate);
    return {
      bedCode,
      wardName,
      patientMrin,
      patientName,
      heartRate,
      spo2,
      bpSystolic,
      bpDiastolic,
      tempF,
      respRate,
      news2Score: score,
      riskLevel,
      anomalyActive: false,
      recordedAt: ts
    };
  });
}

function buildInitialAppointments(): PatientAppointment[] {
  const today = todayIso();
  return [
    {
      id: 'APT-PRE-50101',
      patientMrin: 'MRIN-50101',
      bookedForName: 'Rafiqul Islam',
      doctorName: 'Dr. Kazi Anisul Haque (Internal Medicine)',
      specialty: 'Internal Medicine',
      chamberRoom: 'Room 204',
      consultationMode: 'in_hospital',
      appointmentDate: today,
      timeSlot: '10:30 AM',
      reason: 'Daily platelet trend & dengue warning review',
      status: 'confirmed',
      feeBDT: 1000,
      mrpBDT: 1000,
      paid: true,
      paymentMethod: 'bKash',
      createdAt: '09:15 AM'
    },
    {
      id: 'APT-PRE-89210',
      patientMrin: 'MRIN-89210',
      bookedForName: 'Arthur Pendelton',
      doctorName: 'Dr. Marcus Vance, MD, FACP',
      specialty: 'Cardiology',
      chamberRoom: 'Chamber 304',
      consultationMode: 'in_hospital',
      appointmentDate: today,
      timeSlot: '11:00 AM',
      reason: 'HbA1c, hypertension & statin lipid follow-up',
      status: 'confirmed',
      feeBDT: 1500,
      mrpBDT: 1500,
      paid: true,
      paymentMethod: 'Card',
      createdAt: '08:50 AM'
    },
    {
      id: 'APT-PRE-50107',
      patientMrin: 'MRIN-50107',
      bookedForName: 'Sadia Afrin',
      doctorName: 'Dr. Samira Kabir (Obs & Gynecology)',
      specialty: 'Obstetrics & Gynecology',
      chamberRoom: 'Room 310',
      consultationMode: 'video',
      appointmentDate: today,
      timeSlot: '02:30 PM',
      reason: '30-week Gestational Diabetes & BP monitoring',
      status: 'confirmed',
      feeBDT: 1200,
      mrpBDT: 1200,
      paid: true,
      paymentMethod: 'Nagad',
      meetingLink: 'https://meet.vitality-os.local/visit-50107',
      createdAt: '09:30 AM'
    }
  ];
}

function buildInitialDocuments(): PatientDocument[] {
  const docs: PatientDocument[] = [];
  for (const p of INITIAL_PATIENTS) {
    (p.clinicLabReports || []).slice(0, 2).forEach((rep, idx) => {
      docs.push({
        id: `DOC-${p.mrin}-${idx + 1}`,
        patientMrin: p.mrin,
        title: `${rep.title} (${rep.status})`,
        category: 'lab_report',
        providerName: rep.laboratoryName || 'Vitality Hospital Lab',
        documentDate: rep.date || todayIso(),
        isExternal: false,
        sharedWithDoctor: true,
        fileName: `${rep.id || 'report'}.pdf`,
        fileType: 'application/pdf',
        notes: rep.summaryNote || `${p.activePrescription?.diagnosis || 'Clinical follow-up'}`,
        uploadedAt: rep.date || todayIso()
      });
    });
  }
  return docs;
}

export function createPreloadedSheet(): ConnectedHospitalSheet {
  const patients = clone(INITIAL_PATIENTS).map(p => ({ ...p, isToday: true }));
  const docs = buildInitialDocuments();
  const prescriptionHistory: Record<string, PatientRecord['activePrescription'][]> = {};
  const memberships: Record<string, PatientMembership> = {};
  const faceConsents: Record<string, FaceRegistrationConsent> = {};

  for (const p of patients) {
    if (p.activePrescription) {
      prescriptionHistory[p.mrin] = [clone(p.activePrescription)];
    }
    memberships[p.mrin] = {
      patientMrin: p.mrin,
      planId: p.mrin === 'MRIN-89210' || p.mrin === 'MRIN-50101' ? 'family' : 'none',
      planName: p.mrin === 'MRIN-89210' || p.mrin === 'MRIN-50101' ? 'Vitality Plus Family' : 'Vitality Standard',
      enrolled: p.mrin === 'MRIN-89210' || p.mrin === 'MRIN-50101',
      autopayEnabled: false,
      autopayMethod: 'bKash Auto-Debit',
      autopayHandle: p.phone,
      lifetimeSavingsBDT: p.mrin === 'MRIN-50101' ? 1450 : p.mrin === 'MRIN-89210' ? 2200 : 0,
      memberSince: '2026-01-15',
      renewalDate: '2027-01-15'
    };
    faceConsents[p.mrin] = {
      patientMrin: p.mrin,
      enrolled: false,
      consentOpdCheckin: true,
      consentEmergencyId: true,
      consentShareAudit: false,
      snapshotDataUrl: null,
      updatedAt: null
    };
  }

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    patients,
    triageQueue: clone(INITIAL_TRIAGE_DOSSIERS),
    labOrders: clone(INITIAL_LAB_ORDERS),
    beds: clone(INITIAL_BEDS),
    notifications: clone(INITIAL_NOTIFICATIONS),
    auditLogs: clone(INITIAL_AUDIT_LOGS),
    pharmacyInventory: clone(INITIAL_PHARMACY_INVENTORY),
    statRequests: clone(INITIAL_STAT_REQUESTS),
    narcoticsLedger: clone(INITIAL_NARCOTICS_LEDGER),
    coldChainLogs: clone(INITIAL_COLD_CHAIN_LOGS),
    pharmacyInvoices: [],
    visitorPasses: clone(INITIAL_VISITOR_PASSES),
    cashierDeposits: clone(INITIAL_CASHIER_DEPOSITS),
    wardTelemetry: buildInitialWardTelemetry(),
    wardAlerts: [],
    otCases: [
      { id: 'OT-101', theatre: 'OT Suite 1 • Cardiac & Vascular', procedure: 'Coronary Angiogram & Stent Review', surgeon: 'Dr. Marcus Vance, MD, FACP', patientName: 'Arthur Pendelton', patientMrin: 'MRIN-89210', scheduledTime: '09:30 AM', stage: 'In Surgery', whoChecklistSigned: true },
      { id: 'OT-102', theatre: 'OT Suite 2 • General & Urology', procedure: 'TURP Endoscopic Prostate Resection', surgeon: 'Dr. Ashraful Karim', patientName: 'Abul Kalam Azad', patientMrin: 'MRIN-50109', scheduledTime: '11:45 AM', stage: 'Preparing', whoChecklistSigned: true },
      { id: 'OT-103', theatre: 'OT Suite 3 • Obstetrics & Emergency', procedure: 'Elective Lower Segment Cesarean Standby', surgeon: 'Dr. Samira Kabir', patientName: 'Sadia Afrin', patientMrin: 'MRIN-50107', scheduledTime: '02:00 PM', stage: 'Ready', whoChecklistSigned: false }
    ],
    incidents: [
      { id: 'INC-204', title: 'Ward CCU bedside infusion pump check', department: 'CCU • Nursing', severity: 'Moderate', reportedBy: 'Sr. Nurse Farzana', reportedAt: '08:15 AM', status: 'Investigating', notes: 'Patient stable on primary line; secondary syringe pump inspected.' },
      { id: 'INC-205', title: 'Near-miss lookalike ampoule flagged prior to IV draw', department: 'Emergency Triage', severity: 'High', reportedBy: 'Md. Shahidul (PharmD)', reportedAt: '09:02 AM', status: 'Resolved', notes: 'Tall-man lettering labels applied on crash cart drawer.' }
    ],
    panicLogs: clone(INITIAL_PANIC_CALLS),
    bloodBank: clone(INITIAL_BLOOD_BANK),
    appointments: buildInitialAppointments(),
    documents: docs,
    sharedDocuments: docs.filter(d => d.sharedWithDoctor),
    dependents: [
      {
        id: 'DEP-50101-1',
        ownerMrin: 'MRIN-50101',
        fullName: 'Salma Islam',
        relation: 'Spouse',
        age: 30,
        gender: 'Female',
        bloodGroup: 'A+',
        caregiverName: 'Rafiqul Islam',
        caregiverCanViewRecords: true,
        caregiverCanBook: true,
        createdAt: todayIso()
      }
    ],
    memberships,
    doorstepBookings: [],
    transactions: [
      {
        id: 'TX-PRE-50101',
        patientMrin: 'MRIN-50101',
        category: 'lab',
        description: 'Complete Blood Count (CBC) & Platelet Trend — Home Collection',
        mrpBDT: 650,
        paidBDT: 650,
        dueBDT: 0,
        paymentMethod: 'bKash',
        status: 'paid',
        createdAt: '11:30 AM'
      }
    ],
    faceConsents,
    prescriptionHistory
  };
}

let channel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!channel) {
    channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
  }
  return channel;
}

const localListeners = new Set<(event: HospitalStreamEvent) => void>();

function emitSync(type: string, payload?: Record<string, any>) {
  const evt: HospitalStreamEvent = { type, payload, timestamp: new Date().toISOString() };
  localListeners.forEach(fn => {
    try {
      fn(evt);
    } catch {}
  });
  try {
    getChannel()?.postMessage(evt);
  } catch {}
}

export function loadSheet(): ConnectedHospitalSheet {
  if (typeof window === 'undefined') return createPreloadedSheet();
  try {
    const raw = localStorage.getItem(PRELOADED_SHEET_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ConnectedHospitalSheet;
      if (parsed && Array.isArray(parsed.patients) && parsed.patients.length > 0) {
        return parsed;
      }
    }
  } catch {}
  const fresh = createPreloadedSheet();
  saveSheet(fresh, false);
  return fresh;
}

export function saveSheet(sheet: ConnectedHospitalSheet, broadcast = true, eventType = 'sheet:updated'): ConnectedHospitalSheet {
  const next: ConnectedHospitalSheet = {
    ...sheet,
    updatedAt: new Date().toISOString(),
    sharedDocuments: (sheet.documents || []).filter(d => d.sharedWithDoctor)
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(PRELOADED_SHEET_KEY, JSON.stringify(next));
    } catch {}
  }
  if (broadcast) {
    emitSync(eventType, { updatedAt: next.updatedAt });
  }
  return next;
}

export function toHospitalFullState(sheet: ConnectedHospitalSheet): HospitalFullState {
  return {
    patients: sheet.patients,
    triageQueue: sheet.triageQueue,
    labOrders: sheet.labOrders,
    beds: sheet.beds,
    notifications: sheet.notifications,
    auditLogs: sheet.auditLogs,
    pharmacyInventory: sheet.pharmacyInventory,
    statRequests: sheet.statRequests,
    narcoticsLedger: sheet.narcoticsLedger,
    coldChainLogs: sheet.coldChainLogs,
    pharmacyInvoices: sheet.pharmacyInvoices,
    visitorPasses: sheet.visitorPasses,
    cashierDeposits: sheet.cashierDeposits,
    appointments: sheet.appointments,
    sharedDocuments: sheet.documents.filter(d => d.sharedWithDoctor),
    wardTelemetry: sheet.wardTelemetry || [],
    wardAlerts: sheet.wardAlerts || [],
    otCases: sheet.otCases,
    incidents: sheet.incidents,
    panicLogs: sheet.panicLogs,
    bloodBank: sheet.bloodBank
  };
}

export function getLocalPatientBundle(mrin?: string): PatientPortalBundle | null {
  const sheet = loadSheet();
  const target = (mrin ? sheet.patients.find(p => p.mrin === mrin) : sheet.patients[0]) || sheet.patients[0];
  if (!target) return null;
  const appts = sheet.appointments.filter(a => a.patientMrin === target.mrin);
  const docs = sheet.documents.filter(d => d.patientMrin === target.mrin);
  const deps = sheet.dependents.filter(d => d.ownerMrin === target.mrin);
  const membership: PatientMembership = sheet.memberships[target.mrin] || {
    patientMrin: target.mrin,
    planId: 'none',
    planName: 'Vitality Standard',
    enrolled: false,
    autopayEnabled: false,
    autopayMethod: 'bKash Auto-Debit',
    autopayHandle: target.phone,
    lifetimeSavingsBDT: 0,
    memberSince: null,
    renewalDate: null
  };
  const bedsideTelemetry = (sheet.wardTelemetry || []).find(w => w.patientMrin === target.mrin) || null;
  const bedsideRequests = (sheet.wardAlerts || []).filter(a => a.patientMrin === target.mrin);
  const activeAppts = appts.filter(a => a.status === 'confirmed' || a.status === 'in_progress');
  const queueAheadCount =
    activeAppts.length > 0
      ? Math.max(1, sheet.appointments.filter(a => a.doctorName === activeAppts[0].doctorName && a.status === 'confirmed').length)
      : target.isToday
        ? 2
        : 0;

  return {
    patient: target,
    prescriptionHistory: sheet.prescriptionHistory[target.mrin] || (target.activePrescription ? [target.activePrescription] : []),
    patientDirectory: sheet.patients.map(p => ({ mrin: p.mrin, fullName: p.fullName })),
    appointments: appts,
    documents: docs,
    dependents: deps,
    membership,
    doorstepBookings: sheet.doorstepBookings.filter(b => b.patientMrin === target.mrin),
    transactions: sheet.transactions.filter(t => t.patientMrin === target.mrin),
    faceConsent: sheet.faceConsents[target.mrin] || {
      patientMrin: target.mrin,
      enrolled: false,
      consentOpdCheckin: true,
      consentEmergencyId: true,
      consentShareAudit: false,
      snapshotDataUrl: null,
      updatedAt: null
    },
    labOrders: sheet.labOrders.filter(o => o.patientMrin === target.mrin),
    pharmacyInventory: sheet.pharmacyInventory,
    deposits: sheet.cashierDeposits.filter(d => d.patientMrin === target.mrin),
    bedsideTelemetry,
    bedsideRequests,
    queueAheadCount
  };
}

export function getLocalLoginAccounts(): PatientLoginAccountHint[] {
  const sheet = loadSheet();
  return sheet.patients.map(p => ({ mrin: p.mrin, fullName: p.fullName, email: p.email }));
}

export function authenticateLocalPatient(identifier: string, password: string): PatientPortalBundle | null {
  const idClean = String(identifier || '').trim().toLowerCase();
  const pwClean = String(password || '').trim();
  if (!idClean || pwClean !== '0000') return null;
  const sheet = loadSheet();
  const match = sheet.patients.find(
    p => p.email.toLowerCase() === idClean || p.mrin.toLowerCase() === idClean
  );
  return match ? getLocalPatientBundle(match.mrin) : null;
}

export function tickLocalWardTelemetry(): { telemetry: WardTelemetryItem[]; alerts: WardAlertRequest[] } {
  const sheet = loadSheet();
  const ts = nowTime();
  const telemetry = (sheet.wardTelemetry || []).map((bed) => {
    const deltaHr = Math.floor(Math.random() * 5) - 2;
    const deltaSpo2 = Math.floor(Math.random() * 3) - 1;
    const hr = bed.anomalyActive
      ? Math.max(128, Math.min(148, bed.heartRate + deltaHr))
      : Math.max(66, Math.min(92, 75 + deltaHr));
    const spo2 = bed.anomalyActive
      ? Math.max(82, Math.min(88, 86 + deltaSpo2))
      : Math.max(96, Math.min(100, 98 + deltaSpo2));
    const sys = bed.anomalyActive ? 88 + deltaHr : 120 + deltaHr;
    const dia = bed.anomalyActive ? 57 + Math.round(deltaHr / 2) : 78 + Math.round(deltaHr / 2);
    const temp = bed.anomalyActive ? 102.0 : Number((98.4 + (Math.random() * 0.4 - 0.2)).toFixed(1));
    const rr = bed.anomalyActive ? 26 + (deltaHr > 0 ? 1 : 0) : 16;
    const { score, riskLevel } = computeNews2(hr, spo2, sys, temp, rr);
    return { ...bed, heartRate: hr, spo2, bpSystolic: sys, bpDiastolic: dia, tempF: temp, respRate: rr, news2Score: score, riskLevel, recordedAt: ts };
  });
  sheet.wardTelemetry = telemetry;
  saveSheet(sheet, false);
  const payload = { telemetry, alerts: sheet.wardAlerts || [] };
  emitSync('ward:telemetry', payload);
  return payload;
}

export function subscribeLocalSheetEvents(onEvent: (event: HospitalStreamEvent) => void): () => void {
  localListeners.add(onEvent);
  const ch = getChannel();
  const onMsg = (msg: MessageEvent<HospitalStreamEvent>) => {
    if (msg?.data) onEvent(msg.data);
  };
  ch?.addEventListener('message', onMsg);

  const onStorage = (e: StorageEvent) => {
    if (e.key === PRELOADED_SHEET_KEY) {
      onEvent({ type: 'sheet:updated', timestamp: new Date().toISOString() });
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }

  return () => {
    localListeners.delete(onEvent);
    ch?.removeEventListener('message', onMsg);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

export function exportConnectedSheetJson(): string {
  return JSON.stringify(loadSheet(), null, 2);
}

export function importConnectedSheetJson(raw: string): HospitalFullState {
  const parsed = JSON.parse(raw) as Partial<ConnectedHospitalSheet>;
  if (!parsed || !Array.isArray(parsed.patients) || parsed.patients.length === 0) {
    throw new Error('Sheet file must include a non-empty "patients" list.');
  }
  const base = createPreloadedSheet();
  const merged: ConnectedHospitalSheet = {
    ...base,
    ...parsed,
    patients: parsed.patients,
    sharedDocuments: (parsed.documents || base.documents).filter(d => d.sharedWithDoctor),
    updatedAt: new Date().toISOString()
  };
  saveSheet(merged, true, 'sheet:imported');
  return toHospitalFullState(merged);
}

export function resetConnectedSheet(): HospitalFullState {
  const fresh = createPreloadedSheet();
  saveSheet(fresh, true, 'sheet:reset');
  return toHospitalFullState(fresh);
}
