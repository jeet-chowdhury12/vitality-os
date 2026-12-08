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

async function apiRequest<T>(path: string, options?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {})
      }
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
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
  return res?.state || null;
}

export async function fetchHospitalState(): Promise<HospitalFullState | null> {
  return apiRequest<HospitalFullState>('/api/state');
}

export async function searchPatientsApi(query: string): Promise<PatientRecord[] | null> {
  const res = await apiRequest<{ patients: PatientRecord[] }>(
    `/api/patients?q=${encodeURIComponent(query)}`
  );
  return res?.patients || null;
}

export async function fetchPatientWithPrescriptions(mrin: string): Promise<{
  patient: PatientRecord | null;
  prescriptionHistory: PatientRecord['activePrescription'][];
} | null> {
  return apiRequest(`/api/patients/${encodeURIComponent(mrin)}`);
}

export async function createPatientApi(
  patient: PatientRecord,
  initialDossier: TriageDossier
): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/patients', {
    method: 'POST',
    body: JSON.stringify({ patient, initialDossier })
  });
  return res?.state || null;
}

export async function updatePatientApi(patient: PatientRecord): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>(
    `/api/patients/${encodeURIComponent(patient.mrin)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ patient })
    }
  );
  return res?.state || null;
}

export async function saveDoctorPrescriptionApi(
  mrin: string,
  activePrescription: PatientRecord['activePrescription'],
  doctorName?: string
): Promise<{ patient: PatientRecord; state: HospitalFullState } | null> {
  return apiRequest(`/api/patients/${encodeURIComponent(mrin)}/prescription`, {
    method: 'PUT',
    body: JSON.stringify({ activePrescription, doctorName })
  });
}

export async function deletePatientApi(mrin: string): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>(
    `/api/patients/${encodeURIComponent(mrin)}`,
    { method: 'DELETE' }
  );
  return res?.state || null;
}

export async function completeTriageApi(dossier: TriageDossier): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>(
    `/api/triage/${encodeURIComponent(dossier.id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ dossier })
    }
  );
  return res?.state || null;
}

export async function createLabOrderApi(order: LabOrderItem): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/lab-orders', {
    method: 'POST',
    body: JSON.stringify({ order })
  });
  return res?.state || null;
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
  return res?.state || null;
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
  return res?.state || null;
}

export async function dischargeBedApi(bedId: string): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>(
    `/api/beds/${encodeURIComponent(bedId)}/discharge`,
    { method: 'PUT' }
  );
  return res?.state || null;
}

export async function pharmacyCheckoutApi(
  invoice: PharmacyInvoice,
  cartItems: { id: string; quantity: number }[]
): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/pharmacy/checkout', {
    method: 'POST',
    body: JSON.stringify({ invoice, cartItems })
  });
  return res?.state || null;
}

export async function createStatRequestApi(statRequest: StatMedicationRequest): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/pharmacy/stat', {
    method: 'POST',
    body: JSON.stringify({ statRequest })
  });
  return res?.state || null;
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
  return res?.state || null;
}

export async function createNarcoticsEntryApi(entry: NarcoticsLedgerItem): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/pharmacy/narcotics', {
    method: 'POST',
    body: JSON.stringify({ entry })
  });
  return res?.state || null;
}

export async function createCashierDepositApi(deposit: CashierDepositSlip): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/reception/deposits', {
    method: 'POST',
    body: JSON.stringify({ deposit })
  });
  return res?.state || null;
}

export async function createVisitorPassApi(pass: VisitorGatePass): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/reception/visitors', {
    method: 'POST',
    body: JSON.stringify({ pass })
  });
  return res?.state || null;
}

export async function markNotificationsReadApi(): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/notifications/read-all', {
    method: 'POST'
  });
  return res?.state || null;
}

// Isolated Patient App endpoints
export interface PatientLoginAccountHint {
  mrin: string;
  fullName: string;
  email: string;
}

export async function fetchPatientLoginAccounts(): Promise<PatientLoginAccountHint[] | null> {
  const res = await apiRequest<{ accounts: PatientLoginAccountHint[] }>('/api/patient-portal/accounts');
  return res?.accounts || null;
}

export async function loginPatientPortalApi(
  identifier: string,
  password: string
): Promise<{ bundle: PatientPortalBundle } | { error: string }> {
  try {
    const res = await fetch('/api/patient-portal/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password })
    });
    const payload = await res.json();
    if (!res.ok) {
      return { error: payload?.error || 'Invalid credentials' };
    }
    return { bundle: payload.bundle as PatientPortalBundle };
  } catch {
    return { error: 'Cannot reach local hospital backend server' };
  }
}

export async function fetchPatientPortalBundle(mrin?: string): Promise<PatientPortalBundle | null> {
  const target = mrin ? `/api/patient-portal/${encodeURIComponent(mrin)}` : '/api/patient-portal';
  return apiRequest<PatientPortalBundle>(target);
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
  return res?.bundle || null;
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
  return res?.bundle || null;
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
  return res?.bundle || null;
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
  return res?.bundle || null;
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
  return res?.bundle || null;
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
  return res?.bundle || null;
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
  return res?.bundle || null;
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
  return res?.bundle || null;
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
  return res?.bundle || null;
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
  return res?.bundle || null;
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
  return res?.bundle || null;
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
  return res?.bundle || null;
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
  return res?.bundle || null;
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
  return res?.bundle || null;
}

// Real-Time Server-Sent Events Subscription (with connection status callback)
export function subscribeHospitalEvents(
  onEvent: (event: HospitalStreamEvent) => void,
  onConnectionChange?: (connected: boolean) => void
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }

  let closed = false;
  let source: EventSource | null = null;

  const connect = () => {
    if (closed) return;
    source = new EventSource('/api/events');

    source.addEventListener('hospital', (msg) => {
      onConnectionChange?.(true);
      try {
        const parsed = JSON.parse((msg as MessageEvent).data) as HospitalStreamEvent;
        onEvent(parsed);
      } catch {
        // ignore malformed event payload
      }
    });

    source.onopen = () => {
      onConnectionChange?.(true);
    };

    source.onerror = () => {
      onConnectionChange?.(false);
    };
  };

  connect();

  return () => {
    closed = true;
    source?.close();
  };
}

// Virtual Ward Telemetry & Bedside Actions
export async function fetchWardLiveApi(): Promise<{ telemetry: WardTelemetryItem[]; alerts: WardAlertRequest[] } | null> {
  return apiRequest<{ telemetry: WardTelemetryItem[]; alerts: WardAlertRequest[] }>('/api/ward/live');
}

export async function triggerWardAnomalyApi(
  bedCode: string = 'B-102',
  active: boolean = true
): Promise<{ telemetry: WardTelemetryItem[]; alerts: WardAlertRequest[] } | null> {
  return apiRequest('/api/ward/anomaly', {
    method: 'POST',
    body: JSON.stringify({ bedCode, active })
  });
}

export async function sendBedsideRequestApi(payload: {
  bedCode?: string;
  patientMrin: string;
  category: WardAlertRequest['category'];
  note?: string;
}): Promise<{ alert: WardAlertRequest; alerts: WardAlertRequest[] } | null> {
  return apiRequest('/api/ward/requests', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function resolveWardAlertApi(
  id: string
): Promise<{ alert: WardAlertRequest; alerts: WardAlertRequest[]; telemetry: WardTelemetryItem[] } | null> {
  return apiRequest(`/api/ward/requests/${encodeURIComponent(id)}/resolve`, {
    method: 'PUT',
    body: JSON.stringify({})
  });
}

// Ops OT Cases, Safety Incidents & Lab Panic / Blood Bank Persistence
export async function saveOtCaseApi(item: OtSuiteCase): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/ops/ot', {
    method: 'POST',
    body: JSON.stringify({ item })
  });
  return res?.state || null;
}

export async function saveIncidentApi(item: ClinicalIncidentItem): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/ops/incidents', {
    method: 'POST',
    body: JSON.stringify({ item })
  });
  return res?.state || null;
}

export async function createPanicLogApi(log: CriticalPanicCallLog): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/lab/panic-logs', {
    method: 'POST',
    body: JSON.stringify({ log })
  });
  return res?.state || null;
}

export async function issueBloodUnitApi(bloodGroup: BloodBankUnit['bloodGroup']): Promise<HospitalFullState | null> {
  const res = await apiRequest<{ state: HospitalFullState }>('/api/lab/blood-bank/issue', {
    method: 'PUT',
    body: JSON.stringify({ bloodGroup })
  });
  return res?.state || null;
}
