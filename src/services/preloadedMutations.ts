import { PatientRecord } from '../data/patientsDatabase';
import {
  TriageDossier,
  LabOrderItem,
  HospitalBed,
  PharmacyInvoice,
  StatMedicationRequest,
  NarcoticsLedgerItem,
  CashierDepositSlip,
  VisitorGatePass,
  CriticalPanicCallLog,
  BloodBankUnit
} from '../data/hospitalStore';
import type {
  HospitalFullState,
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
  ClinicalIncidentItem
} from './hospitalApi';
import {
  loadSheet,
  saveSheet,
  toHospitalFullState,
  getLocalPatientBundle
} from './preloadedStore';

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function localBootstrap(): HospitalFullState {
  return toHospitalFullState(loadSheet());
}

export function localFetchHospitalState(): HospitalFullState {
  return toHospitalFullState(loadSheet());
}

export function localSearchPatients(q = ''): PatientRecord[] {
  const sheet = loadSheet();
  const s = q.trim().toLowerCase();
  if (!s) return sheet.patients;
  return sheet.patients.filter(
    p => p.fullName.toLowerCase().includes(s) || p.mrin.toLowerCase().includes(s) || p.phone.toLowerCase().includes(s)
  );
}

export function localFetchPatientWithRx(mrin: string) {
  const sheet = loadSheet();
  const patient = sheet.patients.find(p => p.mrin === mrin) || null;
  return { patient, prescriptionHistory: sheet.prescriptionHistory[mrin] || [] };
}

export function localCreatePatient(patient: PatientRecord, initialDossier: TriageDossier): HospitalFullState {
  const sheet = loadSheet();
  const nextPatients = [patient, ...sheet.patients.filter(p => p.mrin !== patient.mrin)];
  const nextTriage = [initialDossier, ...sheet.triageQueue.filter(t => t.id !== initialDossier.id)];
  if (patient.activePrescription) {
    sheet.prescriptionHistory[patient.mrin] = [patient.activePrescription];
  }
  sheet.patients = nextPatients;
  sheet.triageQueue = nextTriage;
  saveSheet(sheet, true, 'patient:created');
  return toHospitalFullState(sheet);
}

export function localUpdatePatient(patient: PatientRecord): HospitalFullState {
  const sheet = loadSheet();
  sheet.patients = sheet.patients.map(p => (p.mrin === patient.mrin ? patient : p));
  saveSheet(sheet, true, 'patient:updated');
  return toHospitalFullState(sheet);
}

export function localSaveDoctorPrescription(
  mrin: string,
  activePrescription: PatientRecord['activePrescription'],
  doctorName?: string
): { patient: PatientRecord; state: HospitalFullState } | null {
  const sheet = loadSheet();
  const existing = sheet.patients.find(p => p.mrin === mrin);
  if (!existing) return null;
  const nextRx = {
    ...activePrescription,
    doctorName: doctorName || activePrescription.doctorName
  };
  const updated: PatientRecord = { ...existing, activePrescription: nextRx };
  sheet.patients = sheet.patients.map(p => (p.mrin === mrin ? updated : p));
  sheet.prescriptionHistory[mrin] = [nextRx, ...(sheet.prescriptionHistory[mrin] || [])];
  saveSheet(sheet, true, 'prescription:updated');
  return { patient: updated, state: toHospitalFullState(sheet) };
}

export function localDeletePatient(mrin: string): HospitalFullState {
  const sheet = loadSheet();
  sheet.patients = sheet.patients.filter(p => p.mrin !== mrin);
  sheet.triageQueue = sheet.triageQueue.filter(t => t.patientMrin !== mrin);
  saveSheet(sheet, true, 'patient:deleted');
  return toHospitalFullState(sheet);
}

export function localCompleteTriage(dossier: TriageDossier): HospitalFullState {
  const sheet = loadSheet();
  const exists = sheet.triageQueue.some(d => d.id === dossier.id);
  sheet.triageQueue = exists
    ? sheet.triageQueue.map(d => (d.id === dossier.id ? dossier : d))
    : [dossier, ...sheet.triageQueue];
  sheet.patients = sheet.patients.map(p =>
    p.mrin === dossier.patientMrin
      ? {
          ...p,
          vitals: {
            ...p.vitals,
            bloodPressure: `${dossier.vitals.bloodPressureSys}/${dossier.vitals.bloodPressureDia} mmHg`,
            heartRate: dossier.vitals.pulseRate,
            spO2: dossier.vitals.spo2,
            temperature: `${dossier.vitals.temperatureF} F`,
            bmi: dossier.vitals.bmi || p.vitals.bmi
          }
        }
      : p
  );
  saveSheet(sheet, true, 'triage:completed');
  return toHospitalFullState(sheet);
}

export function localCreateLabOrder(order: LabOrderItem): HospitalFullState {
  const sheet = loadSheet();
  sheet.labOrders = [order, ...sheet.labOrders];
  saveSheet(sheet, true, 'lab:created');
  return toHospitalFullState(sheet);
}

export function localUpdateLabOrder(
  orderId: string,
  status: LabOrderItem['status'],
  results?: any,
  isPanic?: boolean
): HospitalFullState {
  const sheet = loadSheet();
  sheet.labOrders = sheet.labOrders.map(o =>
    o.orderId === orderId
      ? {
          ...o,
          status,
          ...(results ? { results } : {}),
          ...(typeof isPanic === 'boolean' ? { isCriticalPanic: isPanic } : {}),
          ...(status === 'verified' ? { verifiedAt: nowTime() } : {})
        }
      : o
  );
  saveSheet(sheet, true, 'lab:updated');
  return toHospitalFullState(sheet);
}

export function localAdmitBed(
  bedId: string,
  patient: PatientRecord,
  diagnosis: string,
  oxygenMode: HospitalBed['oxygenMode']
): HospitalFullState {
  const sheet = loadSheet();
  sheet.beds = sheet.beds.map(b =>
    b.id === bedId
      ? {
          ...b,
          status: 'occupied',
          patientMrin: patient.mrin,
          patientName: patient.fullName,
          diagnosis,
          oxygenMode,
          admittedAt: nowTime()
        }
      : b
  );
  saveSheet(sheet, true, 'bed:admitted');
  return toHospitalFullState(sheet);
}

export function localDischargeBed(bedId: string): HospitalFullState {
  const sheet = loadSheet();
  sheet.beds = sheet.beds.map(b =>
    b.id === bedId
      ? {
          ...b,
          status: 'available',
          patientMrin: undefined,
          patientName: undefined,
          diagnosis: undefined,
          admittedAt: undefined
        }
      : b
  );
  saveSheet(sheet, true, 'bed:discharged');
  return toHospitalFullState(sheet);
}

export function localPharmacyCheckout(
  invoice: PharmacyInvoice,
  cartItems: { id: string; quantity: number }[]
): HospitalFullState {
  const sheet = loadSheet();
  sheet.pharmacyInventory = sheet.pharmacyInventory.map(med => {
    const item = cartItems.find(c => c.id === med.id);
    return item ? { ...med, stockUnits: Math.max(0, med.stockUnits - item.quantity) } : med;
  });
  sheet.pharmacyInvoices = [invoice, ...(sheet.pharmacyInvoices || [])];
  saveSheet(sheet, true, 'pharmacy:checkout');
  return toHospitalFullState(sheet);
}

export function localCreateStatRequest(reqItem: StatMedicationRequest): HospitalFullState {
  const sheet = loadSheet();
  sheet.statRequests = [reqItem, ...sheet.statRequests];
  saveSheet(sheet, true, 'pharmacy:stat');
  return toHospitalFullState(sheet);
}

export function localUpdateStatRequest(id: string, status: StatMedicationRequest['status']): HospitalFullState {
  const sheet = loadSheet();
  sheet.statRequests = sheet.statRequests.map(s => (s.id === id ? { ...s, status } : s));
  saveSheet(sheet, true, 'pharmacy:stat');
  return toHospitalFullState(sheet);
}

export function localCreateNarcoticsEntry(entry: NarcoticsLedgerItem): HospitalFullState {
  const sheet = loadSheet();
  sheet.narcoticsLedger = [entry, ...sheet.narcoticsLedger];
  saveSheet(sheet, true, 'pharmacy:narcotics');
  return toHospitalFullState(sheet);
}

export function localCreateCashierDeposit(deposit: CashierDepositSlip): HospitalFullState {
  const sheet = loadSheet();
  sheet.cashierDeposits = [deposit, ...sheet.cashierDeposits];
  saveSheet(sheet, true, 'reception:updated');
  return toHospitalFullState(sheet);
}

export function localCreateVisitorPass(pass: VisitorGatePass): HospitalFullState {
  const sheet = loadSheet();
  sheet.visitorPasses = [pass, ...sheet.visitorPasses];
  saveSheet(sheet, true, 'reception:updated');
  return toHospitalFullState(sheet);
}

export function localMarkNotificationsRead(): HospitalFullState {
  const sheet = loadSheet();
  sheet.notifications = sheet.notifications.map(n => ({ ...n, read: true }));
  saveSheet(sheet, true, 'notification:read_all');
  return toHospitalFullState(sheet);
}

export function localLogDose(
  mrin: string,
  medId: string,
  action: 'taken' | 'snoozed' | 'skipped',
  skipReason?: string
): PatientPortalBundle | null {
  const sheet = loadSheet();
  const timeStr = nowTime();
  sheet.patients = sheet.patients.map(p => {
    if (p.mrin !== mrin) return p;
    return {
      ...p,
      activePrescription: {
        ...p.activePrescription,
        medicines: (p.activePrescription?.medicines || []).map(m => {
          if (m.id !== medId) return m;
          if (action === 'taken') return { ...m, takenToday: true, skipped: false, snoozed: false, takenTime: timeStr };
          if (action === 'snoozed') return { ...m, snoozed: true };
          return { ...m, skipped: true, takenToday: false, skipReason: skipReason || 'Patient deferred' };
        })
      }
    };
  });
  saveSheet(sheet, true, 'patient:dose_logged');
  return getLocalPatientBundle(mrin);
}

export function localCreateAppointment(
  mrin: string,
  appointment: PatientAppointment,
  savingsDelta = 0
): PatientPortalBundle | null {
  const sheet = loadSheet();
  sheet.appointments = [{ ...appointment, patientMrin: mrin }, ...sheet.appointments];
  if (savingsDelta && sheet.memberships[mrin]) {
    sheet.memberships[mrin] = {
      ...sheet.memberships[mrin],
      lifetimeSavingsBDT: (sheet.memberships[mrin].lifetimeSavingsBDT || 0) + savingsDelta
    };
  }
  saveSheet(sheet, true, 'appointment:updated');
  return getLocalPatientBundle(mrin);
}

export function localUpdateAppointmentStatus(id: string, status: PatientAppointment['status']): PatientPortalBundle | null {
  const sheet = loadSheet();
  const found = sheet.appointments.find(a => a.id === id);
  if (!found) return null;
  sheet.appointments = sheet.appointments.map(a => (a.id === id ? { ...a, status } : a));
  saveSheet(sheet, true, 'appointment:updated');
  return getLocalPatientBundle(found.patientMrin);
}

export function localBookLabOrPackage(
  mrin: string,
  payload: {
    testId?: string;
    testCode?: string;
    testName: string;
    department: string;
    bookedForName?: string;
    priority?: 'routine' | 'urgent' | 'stat';
    homeCollection: boolean;
    collectionAddress?: string;
    scheduledSlot?: string;
    category: 'lab' | 'package';
    mrpBDT: number;
    feeBDT: number;
    paid: boolean;
    paymentMethod?: string;
    savingsDelta?: number;
  }
): PatientPortalBundle | null {
  const sheet = loadSheet();
  const pat = sheet.patients.find(p => p.mrin === mrin);
  const newOrder: LabOrderItem = {
    orderId: `ORD-${Date.now().toString().slice(-6)}`,
    testId: payload.testId || 'PKG',
    testCode: payload.testCode || 'DIAG',
    testName: payload.testName,
    department: payload.department,
    patientMrin: mrin,
    patientName: payload.bookedForName || pat?.fullName || 'Patient',
    doctorName: 'Self / Vitality Care',
    priority: payload.priority || 'routine',
    orderedAt: nowTime(),
    status: 'ordered',
    priceBDT: payload.feeBDT,
    homeCollection: payload.homeCollection,
    collectionAddress: payload.collectionAddress,
    scheduledSlot: payload.scheduledSlot
  };
  sheet.labOrders = [newOrder, ...sheet.labOrders];
  sheet.transactions = [
    {
      id: `TX-${Date.now().toString().slice(-6)}`,
      patientMrin: mrin,
      category: payload.category,
      description: payload.testName,
      mrpBDT: payload.mrpBDT,
      paidBDT: payload.paid ? payload.feeBDT : 0,
      dueBDT: payload.paid ? 0 : payload.feeBDT,
      paymentMethod: payload.paymentMethod || 'Pay Later',
      status: payload.paid ? 'paid' : 'pending',
      createdAt: nowTime()
    },
    ...sheet.transactions
  ];
  if (payload.savingsDelta && sheet.memberships[mrin]) {
    sheet.memberships[mrin].lifetimeSavingsBDT += payload.savingsDelta;
  }
  saveSheet(sheet, true, 'lab:created');
  return getLocalPatientBundle(mrin);
}

export function localUploadDocument(mrin: string, doc: PatientDocument): PatientPortalBundle | null {
  const sheet = loadSheet();
  sheet.documents = [{ ...doc, patientMrin: mrin }, ...sheet.documents];
  saveSheet(sheet, true, 'document:uploaded');
  return getLocalPatientBundle(mrin);
}

export function localToggleDocumentShare(id: string, sharedWithDoctor: boolean): PatientPortalBundle | null {
  const sheet = loadSheet();
  const target = sheet.documents.find(d => d.id === id);
  if (!target) return null;
  sheet.documents = sheet.documents.map(d => (d.id === id ? { ...d, sharedWithDoctor } : d));
  saveSheet(sheet, true, 'document:shared');
  return getLocalPatientBundle(target.patientMrin);
}

export function localAddDependent(mrin: string, dep: PatientDependent): PatientPortalBundle | null {
  const sheet = loadSheet();
  sheet.dependents = [{ ...dep, ownerMrin: mrin }, ...sheet.dependents];
  saveSheet(sheet, true, 'dependent:added');
  return getLocalPatientBundle(mrin);
}

export function localSaveMembership(mrin: string, membership: PatientMembership): PatientPortalBundle | null {
  const sheet = loadSheet();
  sheet.memberships[mrin] = { ...membership, patientMrin: mrin };
  saveSheet(sheet, true, 'membership:updated');
  return getLocalPatientBundle(mrin);
}

export function localBookDoorstep(
  mrin: string,
  booking: DoorstepBooking,
  mrpBDT: number,
  paid: boolean,
  paymentMethod: string,
  savingsDelta = 0
): PatientPortalBundle | null {
  const sheet = loadSheet();
  sheet.doorstepBookings = [{ ...booking, patientMrin: mrin }, ...sheet.doorstepBookings];
  sheet.transactions = [
    {
      id: `TX-DS-${Date.now().toString().slice(-5)}`,
      patientMrin: mrin,
      category: 'doorstep',
      description: `${booking.serviceLabel} (${booking.scheduledDate} ${booking.timeSlot})`,
      mrpBDT,
      paidBDT: paid ? booking.feeBDT : 0,
      dueBDT: paid ? 0 : booking.feeBDT,
      paymentMethod,
      status: paid ? 'paid' : 'pending',
      createdAt: nowTime()
    },
    ...sheet.transactions
  ];
  if (savingsDelta && sheet.memberships[mrin]) {
    sheet.memberships[mrin].lifetimeSavingsBDT += savingsDelta;
  }
  saveSheet(sheet, true, 'doorstep:booked');
  return getLocalPatientBundle(mrin);
}

export function localPlacePharmacyOrder(
  mrin: string,
  invoice: PharmacyInvoice,
  cartItems: { id: string; quantity: number }[]
): PatientPortalBundle | null {
  const sheet = loadSheet();
  localPharmacyCheckout(invoice, cartItems);
  const refreshed = loadSheet();
  refreshed.transactions = [
    {
      id: `TX-RX-${Date.now().toString().slice(-5)}`,
      patientMrin: mrin,
      category: 'pharmacy',
      description: `Express Pharmacy Order (${invoice.items.length} items)`,
      mrpBDT: invoice.subtotal,
      paidBDT: invoice.total,
      dueBDT: 0,
      paymentMethod: invoice.paymentMethod,
      status: 'paid',
      createdAt: nowTime()
    },
    ...refreshed.transactions
  ];
  saveSheet(refreshed, true, 'pharmacy:checkout');
  return getLocalPatientBundle(mrin);
}

export function localCreateTransaction(
  mrin: string,
  transaction: PatientBillingTransaction,
  savingsDelta = 0
): PatientPortalBundle | null {
  const sheet = loadSheet();
  sheet.transactions = [{ ...transaction, patientMrin: mrin }, ...sheet.transactions];
  if (savingsDelta && sheet.memberships[mrin]) {
    sheet.memberships[mrin].lifetimeSavingsBDT += savingsDelta;
  }
  saveSheet(sheet, true, 'billing:updated');
  return getLocalPatientBundle(mrin);
}

export function localSettleTransaction(txId: string, paymentMethod: string): PatientPortalBundle | null {
  const sheet = loadSheet();
  const target = sheet.transactions.find(t => t.id === txId);
  if (!target) return null;
  sheet.transactions = sheet.transactions.map(t =>
    t.id === txId ? { ...t, status: 'paid', paidBDT: t.paidBDT + t.dueBDT, dueBDT: 0, paymentMethod } : t
  );
  saveSheet(sheet, true, 'billing:updated');
  return getLocalPatientBundle(target.patientMrin);
}

export function localSaveFaceConsent(mrin: string, consent: FaceRegistrationConsent): PatientPortalBundle | null {
  const sheet = loadSheet();
  sheet.faceConsents[mrin] = { ...consent, patientMrin: mrin, updatedAt: new Date().toISOString() };
  saveSheet(sheet, true, 'patient:updated');
  return getLocalPatientBundle(mrin);
}

export function localRegisterExternalPatient(payload: {
  fullName: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: string;
  phone: string;
  initialDocument?: PatientDocument;
}): PatientPortalBundle | null {
  const sheet = loadSheet();
  const newMrin = `MRIN-${Math.floor(60000 + Math.random() * 39000)}`;
  const email = `${payload.fullName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'guest'}@vitality.bd`;
  const todayDate = new Date().toISOString().split('T')[0];
  const patient: PatientRecord = {
    mrin: newMrin,
    fullName: payload.fullName,
    age: payload.age,
    gender: payload.gender,
    bloodGroup: payload.bloodGroup,
    phone: payload.phone,
    email,
    emergencyContact: {
      name: 'Family Caregiver',
      relation: 'Emergency Contact',
      phone: payload.phone
    },
    appointmentDate: todayDate,
    appointmentTime: nowTime(),
    isToday: true,
    vitals: {
      bloodPressure: '120/80 mmHg',
      heartRate: 76,
      spO2: 99,
      bmi: 22.8,
      temperature: '98.4 F'
    },
    chiefComplaints: ['External Health Records Follow-up'],
    pastMedicalHistory: [],
    knownDrugAllergies: [],
    clinicLabReports: [],
    activePrescription: {
      prescriptionId: `RX-${Date.now().toString().slice(-4)}`,
      prescribedDate: todayDate,
      doctorName: 'Self-Registered External Record',
      licenseNumber: 'EXT-PHR',
      clinicName: 'Vitality Care External PHR',
      diagnosis: 'External Health Records & Follow-up',
      medicines: [],
      clinicalAdvice: ['Registered via Vitality Care external profile.']
    },
    orderedDiagnosticTests: []
  };
  sheet.patients = [patient, ...sheet.patients];
  if (payload.initialDocument) {
    sheet.documents = [{ ...payload.initialDocument, patientMrin: newMrin }, ...sheet.documents];
  }
  saveSheet(sheet, true, 'patient:created');
  return getLocalPatientBundle(newMrin);
}

export function localFetchWardLive(): { telemetry: WardTelemetryItem[]; alerts: WardAlertRequest[] } {
  const sheet = loadSheet();
  return { telemetry: sheet.wardTelemetry || [], alerts: sheet.wardAlerts || [] };
}

export function localTriggerWardAnomaly(
  bedCode = 'B-102',
  active = true
): { telemetry: WardTelemetryItem[]; alerts: WardAlertRequest[] } {
  const sheet = loadSheet();
  const ts = nowTime();
  const nowMs = Date.now();
  sheet.wardTelemetry = (sheet.wardTelemetry || []).map(bed => {
    if (bed.bedCode !== bedCode) return bed;
    return {
      ...bed,
      heartRate: active ? 138 : 74,
      spo2: active ? 86 : 98,
      bpSystolic: active ? 89 : 122,
      bpDiastolic: active ? 58 : 78,
      tempF: active ? 102.1 : 98.5,
      respRate: active ? 26 : 16,
      news2Score: active ? 13 : 0,
      riskLevel: active ? 'critical' : 'stable',
      anomalyActive: active,
      recordedAt: ts
    };
  });
  const bedTarget = sheet.wardTelemetry.find(b => b.bedCode === bedCode);
  if (active && bedTarget) {
    const hasOpen = (sheet.wardAlerts || []).some(a => a.bedCode === bedCode && a.category === 'critical_vital' && a.status === 'open');
    if (!hasOpen) {
      sheet.wardAlerts = [
        {
          id: `ALT-${nowMs}`,
          bedCode: bedTarget.bedCode,
          patientMrin: bedTarget.patientMrin,
          patientName: bedTarget.patientName,
          category: 'critical_vital',
          priority: 'critical',
          status: 'open',
          note: `CRITICAL NEWS2 ${bedTarget.news2Score}: HR ${bedTarget.heartRate} bpm, SpO2 ${bedTarget.spo2}%, BP ${bedTarget.bpSystolic}/${bedTarget.bpDiastolic}`,
          createdAt: ts,
          createdMs: nowMs
        },
        ...(sheet.wardAlerts || [])
      ];
    }
  } else {
    sheet.wardAlerts = (sheet.wardAlerts || []).map(a =>
      a.bedCode === bedCode && a.category === 'critical_vital' && a.status === 'open'
        ? { ...a, status: 'resolved', resolvedAt: ts, responseSeconds: Math.max(1, Math.round((nowMs - a.createdMs) / 1000)) }
        : a
    );
  }
  saveSheet(sheet, true, 'ward:telemetry');
  return { telemetry: sheet.wardTelemetry, alerts: sheet.wardAlerts || [] };
}

export function localSendBedsideRequest(payload: {
  bedCode?: string;
  patientMrin: string;
  category: WardAlertRequest['category'];
  note?: string;
}): { alert: WardAlertRequest; alerts: WardAlertRequest[] } {
  const sheet = loadSheet();
  const bed = (sheet.wardTelemetry || []).find(
    b => b.bedCode === payload.bedCode || b.patientMrin === payload.patientMrin
  );
  const pat = sheet.patients.find(p => p.mrin === payload.patientMrin);
  const ts = nowTime();
  const nowMs = Date.now();
  const labels = {
    nurse_call: 'Requested Nurse Assistance',
    water: 'Requested Drinking Water',
    housekeeping: 'Requested Room Cleaning',
    critical_vital: 'Critical Vital Distress'
  };
  const resolvedBed = bed?.bedCode || payload.bedCode || 'B-102';
  const alertItem: WardAlertRequest = {
    id: `REQ-${nowMs}-${Math.floor(Math.random() * 100)}`,
    bedCode: resolvedBed,
    patientMrin: payload.patientMrin,
    patientName: pat?.fullName || bed?.patientName || 'Inpatient',
    category: payload.category,
    priority: payload.category === 'critical_vital' ? 'critical' : payload.category === 'nurse_call' ? 'high' : 'normal',
    status: 'open',
    note: payload.note || `${resolvedBed} ${labels[payload.category]}`,
    createdAt: ts,
    createdMs: nowMs
  };
  sheet.wardAlerts = [alertItem, ...(sheet.wardAlerts || [])];
  saveSheet(sheet, true, 'ward:alert');
  return { alert: alertItem, alerts: sheet.wardAlerts };
}

export function localResolveWardAlert(id: string): {
  alert: WardAlertRequest;
  alerts: WardAlertRequest[];
  telemetry: WardTelemetryItem[];
} | null {
  const sheet = loadSheet();
  const found = (sheet.wardAlerts || []).find(a => a.id === id);
  if (!found) return null;
  const ts = nowTime();
  const nowMs = Date.now();
  const responseSeconds = Math.max(1, Math.round((nowMs - found.createdMs) / 1000));
  const resolved: WardAlertRequest = { ...found, status: 'resolved', resolvedAt: ts, responseSeconds };
  sheet.wardAlerts = (sheet.wardAlerts || []).map(a => (a.id === id ? resolved : a));
  if (found.category === 'critical_vital') {
    sheet.wardTelemetry = (sheet.wardTelemetry || []).map(b =>
      b.bedCode === found.bedCode ? { ...b, anomalyActive: false } : b
    );
  }
  saveSheet(sheet, true, 'ward:alert');
  return { alert: resolved, alerts: sheet.wardAlerts, telemetry: sheet.wardTelemetry || [] };
}

export function localSaveOtCase(item: OtSuiteCase): HospitalFullState {
  const sheet = loadSheet();
  const exists = sheet.otCases.some(c => c.id === item.id);
  sheet.otCases = exists ? sheet.otCases.map(c => (c.id === item.id ? item : c)) : [item, ...sheet.otCases];
  saveSheet(sheet, true, 'ops:updated');
  return toHospitalFullState(sheet);
}

export function localSaveIncident(item: ClinicalIncidentItem): HospitalFullState {
  const sheet = loadSheet();
  const exists = sheet.incidents.some(i => i.id === item.id);
  sheet.incidents = exists ? sheet.incidents.map(i => (i.id === item.id ? item : i)) : [item, ...sheet.incidents];
  saveSheet(sheet, true, 'ops:updated');
  return toHospitalFullState(sheet);
}

export function localAddPanicLog(log: CriticalPanicCallLog): HospitalFullState {
  const sheet = loadSheet();
  sheet.panicLogs = [log, ...sheet.panicLogs];
  saveSheet(sheet, true, 'lab:meta');
  return toHospitalFullState(sheet);
}

export function localIssueBloodUnit(bloodGroup: BloodBankUnit['bloodGroup']): HospitalFullState {
  const sheet = loadSheet();
  sheet.bloodBank = sheet.bloodBank.map(b => {
    if (b.bloodGroup !== bloodGroup || b.prbcUnits <= 0) return b;
    const nextUnits = b.prbcUnits - 1;
    return { ...b, prbcUnits: nextUnits, status: nextUnits <= 2 ? 'Critical Shortage' : 'Optimal' };
  });
  saveSheet(sheet, true, 'lab:meta');
  return toHospitalFullState(sheet);
}
