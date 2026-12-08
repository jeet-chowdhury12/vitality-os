import type { PatientRecord } from '../data/patientsDatabase';
import type {
  TriageDossier,
  LabOrderItem,
  HospitalBed,
  HospitalNotification,
  AuditLogItem,
  PharmacyMedicineItem,
  StatMedicationRequest,
  NarcoticsLedgerItem,
  ColdChainLogEntry,
  PharmacyInvoice,
  VisitorGatePass,
  CashierDepositSlip,
  CriticalPanicCallLog,
  BloodBankUnit
} from '../data/hospitalStore';
import {
  getLocalPatientBundle,
  getLocalLoginAccounts,
  authenticateLocalPatient,
  tickLocalWardTelemetry,
  subscribeLocalSheetEvents
} from './preloadedStore';
import {
  localBootstrap,
  localFetchHospitalState,
  localSearchPatients,
  localFetchPatientWithRx,
  localCreatePatient,
  localUpdatePatient,
  localSaveDoctorPrescription,
  localDeletePatient,
  localCompleteTriage,
  localCreateLabOrder,
  localUpdateLabOrder,
  localAdmitBed,
  localDischargeBed,
  localPharmacyCheckout,
  localCreateStatRequest,
  localUpdateStatRequest,
  localCreateNarcoticsEntry,
  localCreateCashierDeposit,
  localCreateVisitorPass,
  localMarkNotificationsRead,
  localLogDose,
  localCreateAppointment,
  localUpdateAppointmentStatus,
  localBookLabOrPackage,
  localUploadDocument,
  localToggleDocumentShare,
  localAddDependent,
  localSaveMembership,
  localBookDoorstep,
  localPlacePharmacyOrder,
  localCreateTransaction,
  localSettleTransaction,
  localSaveFaceConsent,
  localRegisterExternalPatient,
  localFetchWardLive,
  localTriggerWardAnomaly,
  localSendBedsideRequest,
  localResolveWardAlert,
  localSaveOtCase,
  localSaveIncident,
  localAddPanicLog,
  localIssueBloodUnit
} from './preloadedMutations';

export interface OtSuiteCase {
  id: string;
  theatre: string;
  procedure: string;
  surgeon: string;
  patientName: string;
  patientMrin: string;
  scheduledTime: string;
  stage: 'Preparing' | 'In Surgery' | 'Recovery' | 'Ready';
  whoChecklistSigned: boolean;
}

export interface ClinicalIncidentItem {
  id: string;
  title: string;
  department: string;
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  reportedBy: string;
  reportedAt: string;
  status: 'Open' | 'Investigating' | 'Resolved';
  notes: string;
}

export interface WardTelemetryItem {
  bedCode: string;
  wardName: string;
  patientMrin: string;
  patientName: string;
  heartRate: number;
  spo2: number;
  bpSystolic: number;
  bpDiastolic: number;
  tempF: number;
  respRate: number;
  news2Score: number;
  riskLevel: 'stable' | 'watch' | 'critical';
  anomalyActive: boolean;
  recordedAt: string;
}

export interface WardAlertRequest {
  id: string;
  bedCode: string;
  patientMrin: string;
  patientName: string;
  category: 'critical_vital' | 'nurse_call' | 'water' | 'housekeeping';
  priority: 'critical' | 'high' | 'normal';
  status: 'open' | 'resolved';
  note: string;
  createdAt: string;
  createdMs: number;
  resolvedAt?: string;
  responseSeconds?: number;
}

export interface HospitalFullState {
  patients: PatientRecord[];
  triageQueue: TriageDossier[];
  labOrders: LabOrderItem[];
  beds: HospitalBed[];
  notifications: HospitalNotification[];
  auditLogs: AuditLogItem[];
  pharmacyInventory: PharmacyMedicineItem[];
  statRequests: StatMedicationRequest[];
  narcoticsLedger: NarcoticsLedgerItem[];
  coldChainLogs: ColdChainLogEntry[];
  pharmacyInvoices: PharmacyInvoice[];
  visitorPasses: VisitorGatePass[];
  cashierDeposits: CashierDepositSlip[];
  appointments?: PatientAppointment[];
  sharedDocuments?: PatientDocument[];
  wardTelemetry?: WardTelemetryItem[];
  wardAlerts?: WardAlertRequest[];
  otCases?: OtSuiteCase[];
  incidents?: ClinicalIncidentItem[];
  panicLogs?: CriticalPanicCallLog[];
  bloodBank?: BloodBankUnit[];
}

export interface HospitalStreamEvent {
  type: string;
  payload?: Record<string, any>;
  timestamp?: string;
}

export interface PatientAppointment {
  id: string;
  patientMrin: string;
  bookedForName: string;
  doctorName: string;
  specialty: string;
  chamberRoom: string;
  consultationMode: 'in_hospital' | 'video';
  appointmentDate: string;
  timeSlot: string;
  reason?: string;
  status: 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  feeBDT: number;
  mrpBDT: number;
  paid: boolean;
  paymentMethod?: string;
  meetingLink?: string;
  category?: 'consultation' | 'vaccine';
  createdAt: string;
}

export interface PatientDocument {
  id: string;
  patientMrin: string;
  title: string;
  category: 'prescription' | 'lab_report' | 'radiology' | 'external' | 'vaccination';
  providerName: string;
  documentDate: string;
  isExternal: boolean;
  sharedWithDoctor: boolean;
  fileName: string;
  fileType: string;
  contentDataUrl?: string;
  notes?: string;
  uploadedAt: string;
}

export interface PatientDependent {
  id: string;
  ownerMrin: string;
  fullName: string;
  relation: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: string;
  caregiverName?: string;
  caregiverPhone?: string;
  caregiverCanViewRecords: boolean;
  caregiverCanBook: boolean;
  createdAt: string;
}

export interface PatientMembership {
  patientMrin: string;
  enrolled: boolean;
  planId: 'none' | 'individual' | 'family' | 'senior';
  planName: string;
  autopayEnabled: boolean;
  autopayMethod: 'UPI AutoPay' | 'bKash Auto-Debit' | 'Nagad Auto-Debit' | 'Visa/Mastercard';
  autopayHandle: string;
  lifetimeSavingsBDT: number;
  memberSince: string | null;
  renewalDate: string | null;
}

export interface DoorstepBooking {
  id: string;
  patientMrin: string;
  serviceType: 'nurse_visit' | 'physiotherapy' | 'home_sample' | 'express_medicine';
  serviceLabel: string;
  scheduledDate: string;
  timeSlot: string;
  address: string;
  distanceKm: number;
  status: 'scheduled' | 'en_route' | 'completed';
  feeBDT: number;
}

export interface PatientBillingTransaction {
  id: string;
  patientMrin: string;
  category: 'consultation' | 'lab' | 'package' | 'pharmacy' | 'deposit' | 'vaccine' | 'doorstep';
  description: string;
  mrpBDT: number;
  paidBDT: number;
  dueBDT: number;
  paymentMethod: string;
  status: 'paid' | 'pending';
  createdAt: string;
}

export interface FaceRegistrationConsent {
  patientMrin: string;
  enrolled: boolean;
  consentOpdCheckin: boolean;
  consentEmergencyId: boolean;
  consentShareAudit: boolean;
  snapshotDataUrl: string | null;
  updatedAt: string | null;
}

export interface PatientPortalBundle {
  patient: PatientRecord;
  prescriptionHistory: PatientRecord['activePrescription'][];
  patientDirectory: { mrin: string; fullName: string }[];
  appointments: PatientAppointment[];
  documents: PatientDocument[];
  dependents: PatientDependent[];
  membership: PatientMembership;
  doorstepBookings: DoorstepBooking[];
  transactions: PatientBillingTransaction[];
  faceConsent: FaceRegistrationConsent;
  labOrders: LabOrderItem[];
  pharmacyInventory: PharmacyMedicineItem[];
  deposits: CashierDepositSlip[];
  bedsideTelemetry?: WardTelemetryItem | null;
  bedsideRequests?: WardAlertRequest[];
  queueAheadCount?: number;
}

// Tracks whether a live Node backend is reachable; static deployments (e.g. Vercel) skip failing /api calls immediately
let staticOfflineMode = false;

export function isPreloadedOfflineMode(): boolean {
  return staticOfflineMode;
}

async function apiRequest<T>(path: string, options?: RequestInit): Promise<T | null> {
  if (staticOfflineMode) return null;
  try {
    const res = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {})
      }
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      if (contentType.includes('text/html') || res.status === 404) {
        staticOfflineMode = true;
      }
      return null;
    }
    return (await res.json()) as T;
  } catch {
    staticOfflineMode = true;
    return null;
  }
}

export async function checkBackendHealth(): Promise<{ ok: boolean; connectedTerminals?: number } | null> {
  return apiRequest('/api/health');
}

export async function bootstrapBackend(payload: Partial<HospitalFullState>): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ ok: boolean; state: HospitalFullState }>('/api/bootstrap', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return res?.state || localBootstrap();
}

export async function fetchHospitalState(): Promise<HospitalFullState | null> {
  return (await apiRequest<HospitalFullState>('/api/state')) || localFetchHospitalState();
}

export async function searchPatientsApi(query: string): Promise<PatientRecord[] | null> {
  const res = await apiRequest<{ patients: PatientRecord[] }>(
    `/api/patients?q=${encodeURIComponent(query)}`
  );
  return res?.patients || localSearchPatients(query);
}

export async function fetchPatientWithPrescriptions(mrin: string): Promise<{
  patient: PatientRecord | null;
  prescriptionHistory: PatientRecord['activePrescription'][];
} | null> {
  return (await apiRequest(`/api/patients/${encodeURIComponent(mrin)}`)) || localFetchPatientWithRx(mrin);
}

export async function createPatientApi(
  patient: PatientRecord,
  initialDossier: TriageDossier
): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/patients', {
    method: 'POST',
    body: JSON.stringify({ patient, initialDossier })
  });
  return res?.state || localCreatePatient(patient, initialDossier);
}

export async function updatePatientApi(patient: PatientRecord): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>(
    `/api/patients/${encodeURIComponent(patient.mrin)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ patient })
    }
  );
  return res?.state || localUpdatePatient(patient);
}

export async function saveDoctorPrescriptionApi(
  mrin: string,
  activePrescription: PatientRecord['activePrescription'],
  doctorName?: string
): Promise<{ patient: PatientRecord; state: HospitalFullState } | null> {
  const res = await apiRequest<{ patient: PatientRecord; state: HospitalFullState }>(
    `/api/patients/${encodeURIComponent(mrin)}/prescription`,
    {
      method: 'PUT',
      body: JSON.stringify({ activePrescription, doctorName })
    }
  );
  return res || localSaveDoctorPrescription(mrin, activePrescription, doctorName);
}

export async function deletePatientApi(mrin: string): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>(
    `/api/patients/${encodeURIComponent(mrin)}`,
    { method: 'DELETE' }
  );
  return res?.state || localDeletePatient(mrin);
}

export async function completeTriageApi(dossier: TriageDossier): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>(
    `/api/triage/${encodeURIComponent(dossier.id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ dossier })
    }
  );
  return res?.state || localCompleteTriage(dossier);
}

export async function createLabOrderApi(order: LabOrderItem): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/lab-orders', {
    method: 'POST',
    body: JSON.stringify({ order })
  });
  return res?.state || localCreateLabOrder(order);
}

export async function updateLabOrderApi(
  orderId: string,
  status: LabOrderItem['status'],
  results?: any,
  isPanic?: boolean
): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>(
    `/api/lab-orders/${encodeURIComponent(orderId)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ status, results, isPanic })
    }
  );
  return res?.state || localUpdateLabOrder(orderId, status, results, isPanic);
}

export async function admitBedApi(
  bedId: string,
  patient: PatientRecord,
  diagnosis: string,
  oxygenMode: HospitalBed['oxygenMode']
): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>(
    `/api/beds/${encodeURIComponent(bedId)}/admit`,
    {
      method: 'PUT',
      body: JSON.stringify({ patient, diagnosis, oxygenMode })
    }
  );
  return res?.state || localAdmitBed(bedId, patient, diagnosis, oxygenMode);
}

export async function dischargeBedApi(bedId: string): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>(
    `/api/beds/${encodeURIComponent(bedId)}/discharge`,
    { method: 'PUT' }
  );
  return res?.state || localDischargeBed(bedId);
}

export async function pharmacyCheckoutApi(
  invoice: PharmacyInvoice,
  cartItems: { id: string; quantity: number }[]
): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/pharmacy/checkout', {
    method: 'POST',
    body: JSON.stringify({ invoice, cartItems })
  });
  return res?.state || localPharmacyCheckout(invoice, cartItems);
}

export async function createStatRequestApi(statRequest: StatMedicationRequest): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/pharmacy/stat', {
    method: 'POST',
    body: JSON.stringify({ statRequest })
  });
  return res?.state || localCreateStatRequest(statRequest);
}

export async function updateStatRequestApi(
  id: string,
  status: StatMedicationRequest['status']
): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>(
    `/api/pharmacy/stat/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ status })
    }
  );
  return res?.state || localUpdateStatRequest(id, status);
}

export async function createNarcoticsEntryApi(entry: NarcoticsLedgerItem): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/pharmacy/narcotics', {
    method: 'POST',
    body: JSON.stringify({ entry })
  });
  return res?.state || localCreateNarcoticsEntry(entry);
}

export async function createCashierDepositApi(deposit: CashierDepositSlip): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/reception/deposits', {
    method: 'POST',
    body: JSON.stringify({ deposit })
  });
  return res?.state || localCreateCashierDeposit(deposit);
}

export async function createVisitorPassApi(pass: VisitorGatePass): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/reception/visitors', {
    method: 'POST',
    body: JSON.stringify({ pass })
  });
  return res?.state || localCreateVisitorPass(pass);
}

export async function markNotificationsReadApi(): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/notifications/read-all', {
    method: 'POST'
  });
  return res?.state || localMarkNotificationsRead();
}

// Isolated Patient App endpoints
export interface PatientLoginAccountHint {
  mrin: string;
  fullName: string;
  email: string;
}

export async function fetchPatientLoginAccounts(): Promise<PatientLoginAccountHint[] | null> {
  const res = await apiRequest<{ accounts: PatientLoginAccountHint[] }>('/api/patient-portal/accounts');
  return res?.accounts || getLocalLoginAccounts();
}

export async function loginPatientPortalApi(
  identifier: string,
  password: string
): Promise<{ bundle: PatientPortalBundle } | { error: string }> {
  if (!staticOfflineMode) {
    try {
      const res = await fetch('/api/patient-portal/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password })
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const payload = await res.json();
        if (!res.ok) {
          return { error: payload?.error || 'Invalid credentials' };
        }
        return { bundle: payload.bundle as PatientPortalBundle };
      }
      staticOfflineMode = true;
    } catch {
      staticOfflineMode = true;
    }
  }
  const localBundle = authenticateLocalPatient(identifier, password);
  if (!localBundle) {
    return { error: 'Invalid patient email/MRIN or password (use 0000).' };
  }
  return { bundle: localBundle };
}

export async function fetchPatientPortalBundle(mrin?: string): Promise<PatientPortalBundle | null> {
  const target = mrin ? `/api/patient-portal/${encodeURIComponent(mrin)}` : '/api/patient-portal';
  return (await apiRequest<PatientPortalBundle>(target)) || getLocalPatientBundle(mrin);
}

export async function logPatientDoseApi(
  mrin: string,
  medId: string,
  action: 'taken' | 'snoozed' | 'skipped',
  skipReason?: string
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/${encodeURIComponent(mrin)}/dose`,
    {
      method: 'POST',
      body: JSON.stringify({ medId, action, skipReason })
    }
  );
  return res?.bundle || localLogDose(mrin, medId, action, skipReason);
}

export async function createPatientAppointmentApi(
  mrin: string,
  appointment: PatientAppointment,
  savingsDelta = 0
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/${encodeURIComponent(mrin)}/appointments`,
    {
      method: 'POST',
      body: JSON.stringify({ appointment, savingsDelta })
    }
  );
  return res?.bundle || localCreateAppointment(mrin, appointment, savingsDelta);
}

export async function updatePatientAppointmentStatusApi(
  id: string,
  status: PatientAppointment['status']
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/appointments/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ status })
    }
  );
  return res?.bundle || localUpdateAppointmentStatus(id, status);
}

export async function bookPatientLabOrPackageApi(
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
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/${encodeURIComponent(mrin)}/lab-bookings`,
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  );
  return res?.bundle || localBookLabOrPackage(mrin, payload);
}

export async function uploadPatientDocumentApi(
  mrin: string,
  document: PatientDocument
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/${encodeURIComponent(mrin)}/documents`,
    {
      method: 'POST',
      body: JSON.stringify({ document })
    }
  );
  return res?.bundle || localUploadDocument(mrin, document);
}

export async function togglePatientDocumentShareApi(
  id: string,
  sharedWithDoctor: boolean
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/documents/${encodeURIComponent(id)}/share`,
    {
      method: 'PUT',
      body: JSON.stringify({ sharedWithDoctor })
    }
  );
  return res?.bundle || localToggleDocumentShare(id, sharedWithDoctor);
}

export async function addPatientDependentApi(
  mrin: string,
  dependent: PatientDependent
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/${encodeURIComponent(mrin)}/dependents`,
    {
      method: 'POST',
      body: JSON.stringify({ dependent })
    }
  );
  return res?.bundle || localAddDependent(mrin, dependent);
}

export async function savePatientMembershipApi(
  mrin: string,
  membership: PatientMembership
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/${encodeURIComponent(mrin)}/membership`,
    {
      method: 'PUT',
      body: JSON.stringify({ membership })
    }
  );
  return res?.bundle || localSaveMembership(mrin, membership);
}

export async function bookDoorstepServiceApi(
  mrin: string,
  booking: DoorstepBooking,
  mrpBDT: number,
  paid: boolean,
  paymentMethod: string,
  savingsDelta = 0
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/${encodeURIComponent(mrin)}/doorstep`,
    {
      method: 'POST',
      body: JSON.stringify({ booking, mrpBDT, paid, paymentMethod, savingsDelta })
    }
  );
  return res?.bundle || localBookDoorstep(mrin, booking, mrpBDT, paid, paymentMethod, savingsDelta);
}

export async function placePatientPharmacyOrderApi(
  mrin: string,
  invoice: PharmacyInvoice,
  cartItems: { id: string; quantity: number }[]
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/${encodeURIComponent(mrin)}/pharmacy-order`,
    {
      method: 'POST',
      body: JSON.stringify({ invoice, cartItems })
    }
  );
  return res?.bundle || localPlacePharmacyOrder(mrin, invoice, cartItems);
}

export async function createPatientTransactionApi(
  mrin: string,
  transaction: PatientBillingTransaction,
  savingsDelta = 0
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/${encodeURIComponent(mrin)}/transactions`,
    {
      method: 'POST',
      body: JSON.stringify({ transaction, savingsDelta })
    }
  );
  return res?.bundle || localCreateTransaction(mrin, transaction, savingsDelta);
}

export async function settlePatientTransactionApi(
  txId: string,
  paymentMethod: string
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/transactions/${encodeURIComponent(txId)}/pay`,
    {
      method: 'POST',
      body: JSON.stringify({ paymentMethod })
    }
  );
  return res?.bundle || localSettleTransaction(txId, paymentMethod);
}

export async function saveFaceConsentApi(
  mrin: string,
  consent: FaceRegistrationConsent
): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    `/api/patient-portal/${encodeURIComponent(mrin)}/face-consent`,
    {
      method: 'PUT',
      body: JSON.stringify({ consent })
    }
  );
  return res?.bundle || localSaveFaceConsent(mrin, consent);
}

export async function registerExternalPatientApi(payload: {
  fullName: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: string;
  phone: string;
  initialDocument?: PatientDocument;
}): Promise<PatientPortalBundle | null> {
  const res = await apiRequest<{ bundle: PatientPortalBundle }>(
    '/api/patient-portal/external-register',
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  );
  return res?.bundle || localRegisterExternalPatient(payload);
}

// Real-Time Server-Sent Events Subscription + Preloaded BroadcastChannel & Ward Loop Fallback
export function subscribeHospitalEvents(
  onEvent: (event: HospitalStreamEvent) => void,
  onConnectionChange?: (connected: boolean) => void
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  let closed = false;
  let source: EventSource | null = null;
  let wardTimer: ReturnType<typeof setInterval> | null = null;

  const startLocalFallback = () => {
    staticOfflineMode = true;
    onConnectionChange?.(true);
    if (!wardTimer) {
      wardTimer = setInterval(() => {
        if (!closed) tickLocalWardTelemetry();
      }, 2500);
    }
  };

  const unsubLocal = subscribeLocalSheetEvents(evt => {
    if (!closed) onEvent(evt);
  });

  if (staticOfflineMode || typeof EventSource === 'undefined') {
    startLocalFallback();
  } else {
    source = new EventSource('/api/events');

    source.addEventListener('hospital', (msg) => {
      onConnectionChange?.(true);
      try {
        const parsed = JSON.parse((msg as MessageEvent).data) as HospitalStreamEvent;
        onEvent(parsed);
      } catch {}
    });

    source.onopen = () => {
      onConnectionChange?.(true);
    };

    source.onerror = () => {
      source?.close();
      source = null;
      startLocalFallback();
    };
  }

  return () => {
    closed = true;
    unsubLocal();
    if (wardTimer) clearInterval(wardTimer);
    source?.close();
  };
}

// Virtual Ward Telemetry & Bedside Actions
export async function fetchWardLiveApi(): Promise<{ telemetry: WardTelemetryItem[]; alerts: WardAlertRequest[] } | null> {
  return (await apiRequest<{ telemetry: WardTelemetryItem[]; alerts: WardAlertRequest[] }>('/api/ward/live')) || localFetchWardLive();
}

export async function triggerWardAnomalyApi(
  bedCode: string = 'B-102',
  active: boolean = true
): Promise<{ telemetry: WardTelemetryItem[]; alerts: WardAlertRequest[] } | null> {
  const res = await apiRequest<{ telemetry: WardTelemetryItem[]; alerts: WardAlertRequest[] }>('/api/ward/anomaly', {
    method: 'POST',
    body: JSON.stringify({ bedCode, active })
  });
  return res || localTriggerWardAnomaly(bedCode, active);
}

export async function sendBedsideRequestApi(payload: {
  bedCode?: string;
  patientMrin: string;
  category: WardAlertRequest['category'];
  note?: string;
}): Promise<{ alert: WardAlertRequest; alerts: WardAlertRequest[] } | null> {
  const res = await apiRequest<{ alert: WardAlertRequest; alerts: WardAlertRequest[] }>('/api/ward/requests', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return res || localSendBedsideRequest(payload);
}

export async function resolveWardAlertApi(
  id: string
): Promise<{ alert: WardAlertRequest; alerts: WardAlertRequest[]; telemetry: WardTelemetryItem[] } | null> {
  const res = await apiRequest<{ alert: WardAlertRequest; alerts: WardAlertRequest[]; telemetry: WardTelemetryItem[] }>(
    `/api/ward/requests/${encodeURIComponent(id)}/resolve`,
    {
      method: 'PUT',
      body: JSON.stringify({})
    }
  );
  return res || localResolveWardAlert(id);
}

// Ops OT Cases, Safety Incidents & Lab Panic / Blood Bank Persistence
export async function saveOtCaseApi(item: OtSuiteCase): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/ops/ot', {
    method: 'POST',
    body: JSON.stringify({ item })
  });
  return res?.state || localSaveOtCase(item);
}

export async function saveIncidentApi(item: ClinicalIncidentItem): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/ops/incidents', {
    method: 'POST',
    body: JSON.stringify({ item })
  });
  return res?.state || localSaveIncident(item);
}

export async function createPanicLogApi(log: CriticalPanicCallLog): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/lab/panic-logs', {
    method: 'POST',
    body: JSON.stringify({ log })
  });
  return res?.state || localAddPanicLog(log);
}

export async function issueBloodUnitApi(bloodGroup: BloodBankUnit['bloodGroup']): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/lab/blood-bank/issue', {
    method: 'PUT',
    body: JSON.stringify({ bloodGroup })
  });
  return res?.state || localIssueBloodUnit(bloodGroup);
}
