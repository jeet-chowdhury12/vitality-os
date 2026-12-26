import React, { useState, useEffect, useLayoutEffect, useRef, Suspense } from 'react';
import { flushSync } from 'react-dom';
import {
  ShieldCheck, Heart, Smartphone, ExternalLink, Database, Maximize2, Minimize2
} from 'lucide-react';
import { AppSidebar, AppRoleId } from './components/common/AppSidebar';
import { CommandMenu } from './components/common/CommandMenu';
import { NotificationsPopover } from './components/common/NotificationsPopover';
import { PwaExtensionBanner } from './components/common/PwaExtensionBanner';
import { DataTransferModal } from './components/common/DataTransferModal';
import { CentralLaunchpad } from './components/launchpad/CentralLaunchpad';
import { AuthModal } from './components/common/AuthModal';
import { ApiKeyModal } from './components/ApiKeyModal';
import { LanguageSwitcher } from './components/common/LanguageSwitcher';
import { AppToastContainer } from './components/common/AppToast';

const lazyNamed = <T extends React.ComponentType<any>>(
  loader: () => Promise<Record<string, any>>,
  exportName: string
) => React.lazy(() => loader().then(m => ({ default: m[exportName] as T })));

const loadReceptionistPortal = () => import('./components/receptionist/ReceptionistPortal');
const loadAssistantPortal = () => import('./components/assistant/AssistantPortal');
const loadDoctorPortal = () => import('./components/doctor/DoctorPortal');
const loadDiagnosticLabPortal = () => import('./components/lab/DiagnosticLabPortal');
const loadPatientPortal = () => import('./components/patient/PatientPortal');
const loadMaintenancePortal = () => import('./components/maintenance/MaintenancePortal');
const loadCentralHubSystem = () => import('./components/central/CentralHubSystem');
const loadPharmacyPortal = () => import('./components/pharmacy/PharmacyPortal');

const ROLE_LOADERS: Partial<Record<AppRoleId, () => Promise<any>>> = {
  receptionist: loadReceptionistPortal,
  assistant: loadAssistantPortal,
  doctor: loadDoctorPortal,
  lab: loadDiagnosticLabPortal,
  patient: loadPatientPortal,
  maintenance: loadMaintenancePortal,
  central_hub: loadCentralHubSystem,
  pharmacy: loadPharmacyPortal
};

const loadedRoleChunks = new Set<AppRoleId>(['launchpad']);

function preloadRoleChunk(role: AppRoleId): Promise<void> {
  const loader = ROLE_LOADERS[role];
  if (!loader || loadedRoleChunks.has(role)) return Promise.resolve();
  return loader().then(() => {
    loadedRoleChunks.add(role);
  });
}

const ReceptionistPortal = lazyNamed(loadReceptionistPortal, 'ReceptionistPortal');
const AssistantPortal = lazyNamed(loadAssistantPortal, 'AssistantPortal');
const DoctorPortal = lazyNamed(loadDoctorPortal, 'DoctorPortal');
const DiagnosticLabPortal = lazyNamed(loadDiagnosticLabPortal, 'DiagnosticLabPortal');
const PatientPortal = lazyNamed(loadPatientPortal, 'PatientPortal');
const MaintenancePortal = lazyNamed(loadMaintenancePortal, 'MaintenancePortal');
const CentralHubSystem = lazyNamed(loadCentralHubSystem, 'CentralHubSystem');
const PharmacyPortal = lazyNamed(loadPharmacyPortal, 'PharmacyPortal');

const EmergencyFirstAidSuite = lazyNamed(() => import('./components/emergency/EmergencyFirstAidSuite'), 'EmergencyFirstAidSuite');
const EmergencyTurjumanModal = lazyNamed(() => import('./components/emergency/EmergencyTurjumanModal'), 'EmergencyTurjumanModal');
const ClinicSenseModal = lazyNamed(() => import('./components/triage/ClinicSenseModal'), 'ClinicSenseModal');
const HospitalBedGeoDispatchModal = lazyNamed(() => import('./components/dispatch/HospitalBedGeoDispatchModal'), 'HospitalBedGeoDispatchModal');
const AiAppointmentSchedulerModal = lazyNamed(() => import('./components/operations/AiAppointmentSchedulerModal'), 'AiAppointmentSchedulerModal');
const SmartBedsideMonitorModal = lazyNamed(() => import('./components/maintenance/SmartBedsideMonitorModal'), 'SmartBedsideMonitorModal');
const CodeBlueCopilotModal = lazyNamed(() => import('./components/emergency/CodeBlueCopilotModal'), 'CodeBlueCopilotModal');
const MedicineInteractionCheckerModal = lazyNamed(() => import('./components/doctor/MedicineInteractionCheckerModal'), 'MedicineInteractionCheckerModal');
const AiDiagnosticScreeningModal = lazyNamed(() => import('./components/diagnostics/AiDiagnosticScreeningModal'), 'AiDiagnosticScreeningModal');
const DischargeSummaryGeneratorModal = lazyNamed(() => import('./components/doctor/DischargeSummaryGeneratorModal'), 'DischargeSummaryGeneratorModal');
const AdvocateGptCaregiverModal = lazyNamed(() => import('./components/patient/AdvocateGptCaregiverModal'), 'AdvocateGptCaregiverModal');
const MentalHealthChatbotModal = lazyNamed(() => import('./components/mental/MentalHealthChatbotModal'), 'MentalHealthChatbotModal');
const AmbulanceRouteOptimizerModal = lazyNamed(() => import('./components/emergency/AmbulanceRouteOptimizerModal'), 'AmbulanceRouteOptimizerModal');
const RemotePatientMonitoringModal = lazyNamed(() => import('./components/patient/RemotePatientMonitoringModal'), 'RemotePatientMonitoringModal');
const SmartPillReminderModal = lazyNamed(() => import('./components/patient/SmartPillReminderModal'), 'SmartPillReminderModal');
const DiseaseOutbreakPredictorModal = lazyNamed(() => import('./components/epidemiology/DiseaseOutbreakPredictorModal'), 'DiseaseOutbreakPredictorModal');
const BloodBankConnectorModal = lazyNamed(() => import('./components/blood/BloodBankConnectorModal'), 'BloodBankConnectorModal');
const HealthcareFraudDetectionModal = lazyNamed(() => import('./components/finance/HealthcareFraudDetectionModal'), 'HealthcareFraudDetectionModal');
const AiArchitecturePipelineModal = lazyNamed(() => import('./components/studio/AiArchitecturePipelineModal'), 'AiArchitecturePipelineModal');
const ClinicalImpactModal = lazyNamed(() => import('./components/studio/ClinicalImpactModal'), 'ClinicalImpactModal');

import { INITIAL_PATIENTS, PatientRecord, ClinicLabReport } from './data/patientsDatabase';
import { 
  INITIAL_TRIAGE_DOSSIERS, TriageDossier,
  INITIAL_LAB_ORDERS, LabOrderItem,
  INITIAL_BEDS, HospitalBed,
  INITIAL_NOTIFICATIONS, HospitalNotification,
  INITIAL_AUDIT_LOGS, AuditLogItem,
  INITIAL_PHARMACY_INVENTORY, PharmacyMedicineItem,
  INITIAL_STAT_REQUESTS, StatMedicationRequest,
  INITIAL_NARCOTICS_LEDGER, NarcoticsLedgerItem,
  INITIAL_COLD_CHAIN_LOGS, ColdChainLogEntry,
  INITIAL_VISITOR_PASSES, VisitorGatePass,
  INITIAL_CASHIER_DEPOSITS, CashierDepositSlip,
  INITIAL_PANIC_CALLS, CriticalPanicCallLog,
  INITIAL_BLOOD_BANK, BloodBankUnit,
  PharmacyInvoice,
  loadStoredData, saveStoredData
} from './data/hospitalStore';
import { DiagnosticTestItem } from './data/diagnosticTestDatabase';
import {
  HospitalFullState,
  PatientAppointment,
  PatientDocument,
  WardTelemetryItem,
  WardAlertRequest,
  OtSuiteCase,
  ClinicalIncidentItem,
  bootstrapBackend,
  fetchHospitalState,
  subscribeHospitalEvents,
  createPatientApi,
  updatePatientApi,
  saveDoctorPrescriptionApi,
  deletePatientApi,
  completeTriageApi,
  createLabOrderApi,
  updateLabOrderApi,
  admitBedApi,
  dischargeBedApi,
  pharmacyCheckoutApi,
  createStatRequestApi,
  updateStatRequestApi,
  createNarcoticsEntryApi,
  createCashierDepositApi,
  createVisitorPassApi,
  markNotificationsReadApi,
  triggerWardAnomalyApi,
  resolveWardAlertApi,
  saveOtCaseApi,
  saveIncidentApi,
  createPanicLogApi,
  issueBloodUnitApi
} from './services/hospitalApi';

const ROLE_PATH_MAP: Record<AppRoleId, string> = {
  launchpad: '/',
  receptionist: '/reception',
  assistant: '/triage',
  doctor: '/doctor',
  lab: '/lab',
  patient: '/patient',
  maintenance: '/ops',
  central_hub: '/hub',
  pharmacy: '/pharmacy'
};

function resolveRoleFromLocation(): AppRoleId {
  if (typeof window === 'undefined') return 'launchpad';
  const params = new URLSearchParams(window.location.search);
  const sectorParam = params.get('sector');
  const pathname = window.location.pathname.toLowerCase();
  const lookup = (sectorParam || pathname).replace(/^\/+/, '').toLowerCase();
  switch (lookup) {
    case 'reception':
    case 'receptionist':
      return 'receptionist';
    case 'triage':
    case 'assistant':
      return 'assistant';
    case 'doctor':
      return 'doctor';
    case 'lab':
      return 'lab';
    case 'patient':
      return 'patient';
    case 'ops':
    case 'maintenance':
      return 'maintenance';
    case 'hub':
    case 'central_hub':
      return 'central_hub';
    case 'pharmacy':
      return 'pharmacy';
    default:
      return 'launchpad';
  }
}

const ROLE_ACCENT_MAP: Record<AppRoleId, string> = {
  launchpad: '#0d9488',
  patient: '#059669',
  assistant: '#0891b2',
  doctor: '#4f46e5',
  lab: '#7c3aed',
  receptionist: '#0284c7',
  pharmacy: '#15803d',
  maintenance: '#b45309',
  central_hub: '#0369a1'
};

export function App() {
  // Current active role across decoupled Vitality-OS sectors (URL-driven)
  const [activeRole, setActiveRoleState] = useState<AppRoleId>(() => resolveRoleFromLocation());
  const [activeDoctorName, setActiveDoctorName] = useState<string>('Dr. Marcus Vance (Cardiologist)');
  const [backendConnected, setBackendConnected] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const handleToggleFullscreen = async () => {
    if (typeof document === 'undefined') return;
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen request may be blocked if user gesture is lost or unsupported
    }
  };

  const mainRef = useRef<HTMLElement | null>(null);
  const pendingTabAnimationRef = useRef(false);
  const navSeqRef = useRef(0);
  const cardCleanupTimerRef = useRef<number | null>(null);

  const switchRoleWithTransition = (role: AppRoleId, pushHistory = true) => {
    if (role === activeRole) return;
    pendingTabAnimationRef.current = true;
    const seq = ++navSeqRef.current;

    if (pushHistory && typeof window !== 'undefined') {
      const targetPath = ROLE_PATH_MAP[role] || '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ role }, '', targetPath);
      }
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const docWithVt = document as Document & {
      startViewTransition?: (cb: () => void | Promise<void>) => { finished: Promise<void> };
    };

    if (prefersReducedMotion || typeof docWithVt.startViewTransition !== 'function') {
      setActiveRoleState(role);
      return;
    }

    if (loadedRoleChunks.has(role)) {
      docWithVt.startViewTransition(() => {
        if (seq !== navSeqRef.current) return;
        flushSync(() => {
          setActiveRoleState(role);
        });
      });
    } else {
      docWithVt.startViewTransition(async () => {
        await preloadRoleChunk(role);
        if (seq !== navSeqRef.current) return;
        flushSync(() => {
          setActiveRoleState(role);
        });
      });
    }
  };

  const setActiveRole = (role: AppRoleId) => {
    switchRoleWithTransition(role, true);
  };

  const switchRoleRef = useRef(switchRoleWithTransition);
  switchRoleRef.current = switchRoleWithTransition;

  useEffect(() => {
    const onPopState = () => switchRoleRef.current(resolveRoleFromLocation(), false);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Preload lazy portal chunks on idle so View Transitions render synchronously without Suspense flash
  useEffect(() => {
    const timer = window.setTimeout(() => {
      (Object.keys(ROLE_LOADERS) as AppRoleId[]).forEach(role => {
        preloadRoleChunk(role);
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, []);

  // Stagger card entrances ONLY when the active tab changes
  useLayoutEffect(() => {
    if (!pendingTabAnimationRef.current) return;
    pendingTabAnimationRef.current = false;

    const mainEl = mainRef.current;
    if (!mainEl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    if (cardCleanupTimerRef.current !== null) {
      window.clearTimeout(cardCleanupTimerRef.current);
      cardCleanupTimerRef.current = null;
    }

    mainEl.querySelectorAll<HTMLElement>('.vt-card-enter').forEach(el => {
      el.classList.remove('vt-card-enter');
      el.style.removeProperty('--vt-delay');
    });

    const rawCandidates = Array.from(
      mainEl.querySelectorAll<HTMLElement>('.rounded-2xl, .rounded-3xl, .glass-card, .glass-card-dark')
    ).filter(el => {
      if (el.hasAttribute('data-vt-shell') || el.closest('[data-vt-ignore="true"]')) return false;
      const tag = el.tagName;
      if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width >= 120 && rect.height >= 64;
    });

    const leafCards: HTMLElement[] = [];
    for (const el of rawCandidates) {
      const childCardCount = rawCandidates.reduce(
        (count, other) => (other !== el && el.contains(other) ? count + 1 : count),
        0
      );
      if (childCardCount >= 2) continue;
      if (leafCards.some(parent => parent.contains(el))) continue;
      leafCards.push(el);
    }

    leafCards.forEach((card, index) => {
      const delay = Math.min(index * 0.05, 0.2);
      card.style.setProperty('--vt-delay', `${delay.toFixed(2)}s`);
      card.classList.add('vt-card-enter');
    });

    cardCleanupTimerRef.current = window.setTimeout(() => {
      leafCards.forEach(card => {
        card.classList.remove('vt-card-enter');
        card.style.removeProperty('--vt-delay');
      });
      cardCleanupTimerRef.current = null;
    }, 950);
  }, [activeRole]);

  // Master Data State (Local SQLite Primary + LocalStorage Fallback)
  const [patients, setPatients] = useState<PatientRecord[]>(() => 
    loadStoredData('vitality_patients', INITIAL_PATIENTS)
  );
  const [activePatientMrin, setActivePatientMrin] = useState<string>(() => {
    const pts = loadStoredData('vitality_patients', INITIAL_PATIENTS);
    return pts[0]?.mrin || 'HS-2026-00421';
  });
  const [triageQueue, setTriageQueue] = useState<TriageDossier[]>(() => 
    loadStoredData('vitality_triage_queue', INITIAL_TRIAGE_DOSSIERS)
  );
  const [labOrders, setLabOrders] = useState<LabOrderItem[]>(() => 
    loadStoredData('vitality_lab_orders', INITIAL_LAB_ORDERS)
  );
  const [beds, setBeds] = useState<HospitalBed[]>(() => 
    loadStoredData('vitality_beds', INITIAL_BEDS)
  );
  const [notifications, setNotifications] = useState<HospitalNotification[]>(INITIAL_NOTIFICATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(() => 
    loadStoredData('vitality_audit_logs', INITIAL_AUDIT_LOGS)
  );
  const [pharmacyInventory, setPharmacyInventory] = useState<PharmacyMedicineItem[]>(INITIAL_PHARMACY_INVENTORY);
  const [statRequests, setStatRequests] = useState<StatMedicationRequest[]>(INITIAL_STAT_REQUESTS);
  const [narcoticsLedger, setNarcoticsLedger] = useState<NarcoticsLedgerItem[]>(INITIAL_NARCOTICS_LEDGER);
  const [coldChainLogs, setColdChainLogs] = useState<ColdChainLogEntry[]>(INITIAL_COLD_CHAIN_LOGS);
  const [visitorPasses, setVisitorPasses] = useState<VisitorGatePass[]>(INITIAL_VISITOR_PASSES);
  const [cashierDeposits, setCashierDeposits] = useState<CashierDepositSlip[]>(INITIAL_CASHIER_DEPOSITS);
  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const [sharedDocuments, setSharedDocuments] = useState<PatientDocument[]>([]);
  const [wardTelemetry, setWardTelemetry] = useState<WardTelemetryItem[]>([]);
  const [wardAlerts, setWardAlerts] = useState<WardAlertRequest[]>([]);
  const [otCases, setOtCases] = useState<OtSuiteCase[]>([]);
  const [incidents, setIncidents] = useState<ClinicalIncidentItem[]>([]);
  const [panicLogs, setPanicLogs] = useState<CriticalPanicCallLog[]>(INITIAL_PANIC_CALLS);
  const [bloodBank, setBloodBank] = useState<BloodBankUnit[]>(INITIAL_BLOOD_BANK);

  const applyServerState = (state: HospitalFullState | null) => {
    if (!state) return;
    if (Array.isArray(state.patients) && state.patients.length > 0) setPatients(state.patients);
    if (Array.isArray(state.triageQueue)) setTriageQueue(state.triageQueue);
    if (Array.isArray(state.labOrders)) setLabOrders(state.labOrders);
    if (Array.isArray(state.beds)) setBeds(state.beds);
    if (Array.isArray(state.notifications)) setNotifications(state.notifications);
    if (Array.isArray(state.auditLogs)) setAuditLogs(state.auditLogs);
    if (Array.isArray(state.pharmacyInventory) && state.pharmacyInventory.length > 0) setPharmacyInventory(state.pharmacyInventory);
    if (Array.isArray(state.statRequests)) setStatRequests(state.statRequests);
    if (Array.isArray(state.narcoticsLedger)) setNarcoticsLedger(state.narcoticsLedger);
    if (Array.isArray(state.coldChainLogs) && state.coldChainLogs.length > 0) setColdChainLogs(state.coldChainLogs);
    if (Array.isArray(state.visitorPasses)) setVisitorPasses(state.visitorPasses);
    if (Array.isArray(state.cashierDeposits)) setCashierDeposits(state.cashierDeposits);
    if (Array.isArray(state.appointments)) setAppointments(state.appointments);
    if (Array.isArray(state.sharedDocuments)) setSharedDocuments(state.sharedDocuments);
    if (Array.isArray(state.wardTelemetry)) setWardTelemetry(state.wardTelemetry);
    if (Array.isArray(state.wardAlerts)) setWardAlerts(state.wardAlerts);
    if (Array.isArray(state.otCases) && state.otCases.length > 0) setOtCases(state.otCases);
    if (Array.isArray(state.incidents) && state.incidents.length > 0) setIncidents(state.incidents);
    if (Array.isArray(state.panicLogs) && state.panicLogs.length > 0) setPanicLogs(state.panicLogs);
    if (Array.isArray(state.bloodBank) && state.bloodBank.length > 0) setBloodBank(state.bloodBank);
    setBackendConnected(true);
  };

  // Boot & Real-Time SSE Synchronization against Local SQLite Server
  useEffect(() => {
    let active = true;

    bootstrapBackend({
      triageQueue: INITIAL_TRIAGE_DOSSIERS,
      labOrders: INITIAL_LAB_ORDERS,
      beds: INITIAL_BEDS,
      notifications: INITIAL_NOTIFICATIONS,
      auditLogs: INITIAL_AUDIT_LOGS,
      pharmacyInventory: INITIAL_PHARMACY_INVENTORY,
      statRequests: INITIAL_STAT_REQUESTS,
      narcoticsLedger: INITIAL_NARCOTICS_LEDGER,
      coldChainLogs: INITIAL_COLD_CHAIN_LOGS,
      visitorPasses: INITIAL_VISITOR_PASSES,
      cashierDeposits: INITIAL_CASHIER_DEPOSITS,
      panicLogs: INITIAL_PANIC_CALLS,
      bloodBank: INITIAL_BLOOD_BANK
    }).then((state) => {
      if (active && state) applyServerState(state);
    });

    const unsubscribe = subscribeHospitalEvents(
      (evt) => {
        if (!active || !evt.type || evt.type === 'connected') return;
        if (evt.type === 'ward:telemetry') {
          const payload = evt.payload as { telemetry?: WardTelemetryItem[]; alerts?: WardAlertRequest[] } | undefined;
          if (payload?.telemetry) setWardTelemetry(payload.telemetry);
          if (payload?.alerts) setWardAlerts(payload.alerts);
          return;
        }
        fetchHospitalState().then((fresh) => {
          if (active && fresh) applyServerState(fresh);
        });
      },
      (connected) => {
        if (active) setBackendConnected(connected);
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Sync state changes to LocalStorage
  useEffect(() => {
    saveStoredData('vitality_patients', patients);
  }, [patients]);

  useEffect(() => {
    saveStoredData('vitality_triage_queue', triageQueue);
  }, [triageQueue]);

  useEffect(() => {
    saveStoredData('vitality_lab_orders', labOrders);
  }, [labOrders]);

  useEffect(() => {
    saveStoredData('vitality_beds', beds);
  }, [beds]);

  useEffect(() => {
    saveStoredData('vitality_audit_logs', auditLogs);
  }, [auditLogs]);

  // Modals & Overlays
  const [isCommandMenuOpen, setIsCommandMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isPwaModalOpen, setIsPwaModalOpen] = useState(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isEmergencySuiteOpen, setIsEmergencySuiteOpen] = useState(false);
  
  // Next-Gen Strategic Clinical AI Modals (4 Pillars)
  const [isTurjumanOpen, setIsTurjumanOpen] = useState(false);
  const [isClinicSenseOpen, setIsClinicSenseOpen] = useState(false);
  const [isGeoDispatchOpen, setIsGeoDispatchOpen] = useState(false);
  const [isAiSchedulerOpen, setIsAiSchedulerOpen] = useState(false);
  const [isBedsideMonitorOpen, setIsBedsideMonitorOpen] = useState(false);
  const [isCodeBlueOpen, setIsCodeBlueOpen] = useState(false);
  const [isInteractionCheckerOpen, setIsInteractionCheckerOpen] = useState(false);
  const [isDiagnosticScreeningOpen, setIsDiagnosticScreeningOpen] = useState(false);
  const [isDischargeSummaryOpen, setIsDischargeSummaryOpen] = useState(false);
  const [isAdvocateGptOpen, setIsAdvocateGptOpen] = useState(false);
  const [isMentalHealthOpen, setIsMentalHealthOpen] = useState(false);
  const [isAmbulanceRouteOpen, setIsAmbulanceRouteOpen] = useState(false);
  const [isRpmOpen, setIsRpmOpen] = useState(false);
  const [isSmartPillOpen, setIsSmartPillOpen] = useState(false);
  const [isOutbreakPredictorOpen, setIsOutbreakPredictorOpen] = useState(false);
  const [isBloodBankOpen, setIsBloodBankOpen] = useState(false);
  const [isFraudDetectionOpen, setIsFraudDetectionOpen] = useState(false);
  const [isXrayOpen, setIsXrayOpen] = useState(false);
  const [isVirtualConsultationOpen, setIsVirtualConsultationOpen] = useState(false);
  const [isAiArchitectureOpen, setIsAiArchitectureOpen] = useState(false);
  const [isClinicalImpactOpen, setIsClinicalImpactOpen] = useState(false);
  
  const [notificationBanner, setNotificationBanner] = useState<string | null>(null);
  const [sectorSubTabs, setSectorSubTabs] = useState<{
    reception?: 'registration' | 'cashier' | 'visitors' | 'doctors' | 'emergency';
    lab?: 'worklist' | 'home_collection' | 'lims' | 'qc' | 'panic' | 'bloodbank';
    ops?: 'beds' | 'ot' | 'incidents' | 'codes';
    pharmacy?: 'pos' | 'dispenser' | 'stat' | 'inventory' | 'narcotics' | 'coldchain' | 'po';
  }>({});

  const openModuleRoute = (role: AppRoleId, subTab?: string) => {
    if (subTab) {
      setSectorSubTabs(prev => ({
        ...prev,
        ...(role === 'receptionist' ? { reception: subTab as any } : {}),
        ...(role === 'lab' ? { lab: subTab as any } : {}),
        ...(role === 'maintenance' ? { ops: subTab as any } : {}),
        ...(role === 'pharmacy' ? { pharmacy: subTab as any } : {})
      }));
    }
    setActiveRole(role);
  };

  const activePatient = patients.find(p => p.mrin === activePatientMrin) || patients[0];

  // 1. Receptionist Registers Patient -> persists in SQLite & queues in Assistant Triage
  const handleRegisterPatient = (newPatient: PatientRecord, initialDossier: TriageDossier) => {
    setPatients(prev => [newPatient, ...prev]);
    setTriageQueue(prev => [initialDossier, ...prev]);
    setActivePatientMrin(newPatient.mrin);

    createPatientApi(newPatient, initialDossier).then(state => {
      if (state) {
        applyServerState(state);
      } else {
        const newNotif: HospitalNotification = {
          id: `notif-${Date.now()}`,
          title: `New Patient Registered: ${newPatient.fullName}`,
          message: `Token ${initialDossier.tokenNumber} waiting for vitals intake in Anteroom.`,
          type: 'triage',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read: false,
          targetRole: 'assistant'
        };
        setNotifications(prev => [newNotif, ...prev]);
      }
    });
  };

  // 2. Assistant Completes Triage -> persists vitals & dispatches to Doctor Chamber
  const handleCompleteTriage = (completedDossier: TriageDossier) => {
    setTriageQueue(prev => prev.map(d => d.id === completedDossier.id ? completedDossier : d));

    setPatients(prev => prev.map(p => {
      if (p.mrin === completedDossier.patientMrin) {
        return {
          ...p,
          vitals: {
            ...p.vitals,
            bloodPressure: `${completedDossier.vitals.bloodPressureSys}/${completedDossier.vitals.bloodPressureDia} mmHg`,
            heartRate: completedDossier.vitals.pulseRate,
            temperature: `${completedDossier.vitals.temperatureF} °F`,
            spO2: completedDossier.vitals.spo2,
            weightKg: completedDossier.vitals.weightKg,
            heightCm: completedDossier.vitals.heightCm,
            bmi: completedDossier.vitals.bmi
          }
        };
      }
      return p;
    }));

    setActivePatientMrin(completedDossier.patientMrin);
    if (completedDossier.assignedDoctorName) {
      setActiveDoctorName(completedDossier.assignedDoctorName);
    }

    completeTriageApi(completedDossier).then(state => {
      if (state) applyServerState(state);
    });
  };

  // 3. Doctor / Staff updates patient record & syncs prescriptions to SQLite + all terminals
  const handleUpdatePatient = (updated: PatientRecord) => {
    const existing = patients.find(p => p.mrin === updated.mrin);
    const rxChanged =
      !existing ||
      JSON.stringify(existing.activePrescription) !== JSON.stringify(updated.activePrescription);

    setPatients(prev => prev.map(p => (p.mrin === updated.mrin ? updated : p)));

    if (rxChanged && updated.activePrescription) {
      saveDoctorPrescriptionApi(updated.mrin, updated.activePrescription, activeDoctorName).then(res => {
        if (res?.state) applyServerState(res.state);
      });
    } else {
      updatePatientApi(updated).then(state => {
        if (state) applyServerState(state);
      });
    }
  };

  // Delete patient record
  const handleDeletePatient = (mrin: string) => {
    setPatients(prev => prev.filter(p => p.mrin !== mrin));
    setTriageQueue(prev => prev.filter(d => d.patientMrin !== mrin));
    setLabOrders(prev => prev.filter(o => o.patientMrin !== mrin));
    deletePatientApi(mrin).then(state => {
      if (state) applyServerState(state);
    });
    setNotificationBanner(`Patient record ${mrin} deleted from hospital registry.`);
    setTimeout(() => setNotificationBanner(null), 3000);
  };

  // 4. Lab orders new test or updates test status
  const handleOrderNewTest = (test: DiagnosticTestItem, patientMrin: string) => {
    const targetPatient = patients.find(p => p.mrin === patientMrin) || activePatient;
    const newOrder: LabOrderItem = {
      orderId: `ORD-${Date.now().toString().slice(-4)}`,
      testId: test.id,
      testCode: test.code,
      testName: test.name,
      department: test.department,
      patientMrin: targetPatient.mrin,
      patientName: targetPatient.fullName,
      doctorName: activeDoctorName,
      priority: 'urgent',
      orderedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'ordered',
      priceBDT: test.priceBDT
    };
    setLabOrders(prev => [newOrder, ...prev]);
    createLabOrderApi(newOrder).then(state => {
      if (state) applyServerState(state);
    });
  };

  const handleUpdateLabOrderStatus = (
    orderId: string, 
    status: LabOrderItem['status'], 
    results?: any, 
    isPanic?: boolean
  ) => {
    const targetOrder = labOrders.find(o => o.orderId === orderId);

    setLabOrders(prev => prev.map(o => {
      if (o.orderId === orderId) {
        return {
          ...o,
          status,
          results,
          isCriticalPanic: isPanic,
          criticalAlertMessage: isPanic ? `CRITICAL PANIC: Abnormal value detected on ${o.testName}` : undefined,
          verifiedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
      }
      return o;
    }));

    updateLabOrderApi(orderId, status, results, isPanic).then(state => {
      if (state) applyServerState(state);
    });

    if (status === 'verified' && targetOrder && !backendConnected) {
      const newReport: ClinicLabReport = {
        id: `rep-${Date.now()}`,
        title: targetOrder.testName,
        date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        laboratoryName: 'Vitality Diagnostic Network • ISO 15189 Certified Reference Lab',
        status: 'completed',
        summaryNote: isPanic ? 'CRITICAL PANIC: Value outside biological reference limits.' : 'Specimen verified. Values within physiological baseline.',
        parameters: results && Array.isArray(results) ? results.map((r: any) => ({
          name: r.parameter,
          value: r.value,
          unit: r.unit,
          referenceRange: r.normalRange,
          status: r.isFlagged ? 'critical_high' : 'normal'
        })) : [
          { name: 'Primary Index', value: '7.6', unit: 'U/L', referenceRange: 'Normal', status: 'normal' }
        ]
      };

      setPatients(prev => prev.map(p => {
        if (p.mrin === targetOrder.patientMrin) {
          return {
            ...p,
            clinicLabReports: [newReport, ...(p.clinicLabReports || [])]
          };
        }
        return p;
      }));
    }
  };

  // 5. Maintenance Bed Admission and Discharge
  const handleAdmitPatientToBed = (bedId: string, patient: PatientRecord, diagnosis: string, oxygenMode: HospitalBed['oxygenMode']) => {
    setBeds(prev => prev.map(b => {
      if (b.id === bedId) {
        return {
          ...b,
          status: 'occupied',
          patientName: patient.fullName,
          patientMrin: patient.mrin,
          diagnosis,
          admittedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          oxygenMode
        };
      }
      return b;
    }));
    admitBedApi(bedId, patient, diagnosis, oxygenMode).then(state => {
      if (state) applyServerState(state);
    });
  };

  const handleDischargeBed = (bedId: string) => {
    setBeds(prev => prev.map(b => {
      if (b.id === bedId) {
        return {
          ...b,
          status: 'available',
          patientName: undefined,
          patientMrin: undefined,
          diagnosis: undefined,
          admittedAt: undefined,
          oxygenMode: 'Room Air'
        };
      }
      return b;
    }));
    dischargeBedApi(bedId).then(state => {
      if (state) applyServerState(state);
    });
  };

  // 6. Doctor Orders Test Directly to Lab
  const handleDoctorOrderTestToLab = (testName: string, patientMrin: string, priority: 'Routine' | 'Urgent') => {
    const targetPatient = patients.find(p => p.mrin === patientMrin) || activePatient;
    const newOrder: LabOrderItem = {
      orderId: `ORD-${Date.now().toString().slice(-4)}`,
      testId: `TEST-${Date.now().toString().slice(-4)}`,
      testCode: 'VTL-LAB',
      testName,
      department: 'Clinical Pathology & Diagnostics',
      patientMrin: targetPatient.mrin,
      patientName: targetPatient.fullName,
      doctorName: activeDoctorName,
      priority: priority === 'Urgent' ? 'stat' : 'routine',
      orderedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'ordered',
      priceBDT: 850
    };
    setLabOrders(prev => [newOrder, ...prev]);
    createLabOrderApi(newOrder).then(state => {
      if (state) applyServerState(state);
    });
  };

  // Pharmacy & Receptionist Connected Handlers
  const handlePharmacyCheckout = (invoice: PharmacyInvoice, cartItems: { id: string; quantity: number }[]) => {
    setPharmacyInventory(prev => prev.map(med => {
      const bought = cartItems.find(c => c.id === med.id);
      return bought ? { ...med, stockUnits: Math.max(0, med.stockUnits - bought.quantity) } : med;
    }));
    pharmacyCheckoutApi(invoice, cartItems).then(state => {
      if (state) applyServerState(state);
    });
  };

  const handleCreateStatRequest = (reqItem: StatMedicationRequest) => {
    setStatRequests(prev => [reqItem, ...prev]);
    createStatRequestApi(reqItem).then(state => {
      if (state) applyServerState(state);
    });
  };

  const handleDispenseStat = (id: string) => {
    setStatRequests(prev => prev.map(s => s.id === id ? { ...s, status: 'dispensed' } : s));
    updateStatRequestApi(id, 'dispensed').then(state => {
      if (state) applyServerState(state);
    });
  };

  const handleAddNarcoticsEntry = (entry: NarcoticsLedgerItem) => {
    setNarcoticsLedger(prev => [entry, ...prev]);
    createNarcoticsEntryApi(entry).then(state => {
      if (state) applyServerState(state);
    });
  };

  const handleAddCashierDeposit = (deposit: CashierDepositSlip) => {
    setCashierDeposits(prev => [deposit, ...prev]);
    createCashierDepositApi(deposit).then(state => {
      if (state) applyServerState(state);
    });
  };

  const handleAddVisitorPass = (pass: VisitorGatePass) => {
    setVisitorPasses(prev => [pass, ...prev]);
    createVisitorPassApi(pass).then(state => {
      if (state) applyServerState(state);
    });
  };

  // 7. Role Authentication / Switching
  const handleLoginAsRole = (role: AppRoleId, doctorName?: string, patientMrin?: string) => {
    if (patientMrin) {
      setActivePatientMrin(patientMrin);
    }
    if (doctorName) {
      setActiveDoctorName(doctorName);
    }
    setActiveRole(role);
    setIsAuthModalOpen(false);
    setNotificationBanner(`✓ Direct Login: Active as ${role.toUpperCase()} (${role === 'patient' ? patientMrin : role === 'doctor' ? (doctorName || activeDoctorName) : role})`);
    setTimeout(() => setNotificationBanner(null), 4000);
  };

  // 8. Import Prescription from Doctor to Patient Portal
  const handleImportToPatientPortal = (patient: PatientRecord) => {
    setActivePatientMrin(patient.mrin);
    setActiveRole('patient');
    setNotificationBanner(`✓ Scanned & Loaded Prescription for ${patient.fullName} (${patient.mrin})! All reminders populated.`);
    setTimeout(() => setNotificationBanner(null), 5000);
  };

  const unreadNotifCount = notifications.filter(n => !n.read).length;
  const hasWardDistress = wardTelemetry.some(b => b.anomalyActive || b.news2Score >= 5);

  const handleTriggerAnomaly = (bedCode = 'B-102', active?: boolean) => {
    const nextActive = typeof active === 'boolean' ? active : !hasWardDistress;
    triggerWardAnomalyApi(bedCode, nextActive).then((res) => {
      if (!res) return;
      setWardTelemetry(res.telemetry);
      setWardAlerts(res.alerts);
      setNotificationBanner(
        nextActive
          ? `Demo Alert Active: Bed ${bedCode} in distress (NEWS2 critical).`
          : `All Smart Ward beds stabilized.`
      );
      setTimeout(() => setNotificationBanner(null), 4000);
    });
  };

  const handleResolveWardAlert = (id: string) => {
    resolveWardAlertApi(id).then((res) => {
      if (!res) return;
      if (Array.isArray(res.alerts)) setWardAlerts(res.alerts);
      if (Array.isArray(res.telemetry)) setWardTelemetry(res.telemetry);
      setNotificationBanner(
        `Resolved ${res.alert.bedCode} alert in ${res.alert.responseSeconds ?? 0}s.`
      );
      setTimeout(() => setNotificationBanner(null), 3500);
    });
  };

  const handleSaveOtCase = (item: OtSuiteCase) => {
    setOtCases(prev => (prev.some(c => c.id === item.id) ? prev.map(c => (c.id === item.id ? item : c)) : [item, ...prev]));
    saveOtCaseApi(item).then(state => {
      if (state) applyServerState(state);
    });
  };

  const handleSaveIncident = (item: ClinicalIncidentItem) => {
    setIncidents(prev => (prev.some(i => i.id === item.id) ? prev.map(i => (i.id === item.id ? item : i)) : [item, ...prev]));
    saveIncidentApi(item).then(state => {
      if (state) applyServerState(state);
    });
  };

  const handleAddPanicLog = (log: CriticalPanicCallLog) => {
    setPanicLogs(prev => [log, ...prev]);
    createPanicLogApi(log).then(state => {
      if (state) applyServerState(state);
    });
  };

  const handleIssueBloodUnit = (bloodGroup: BloodBankUnit['bloodGroup']) => {
    setBloodBank(prev =>
      prev.map(b => {
        if (b.bloodGroup !== bloodGroup || b.prbcUnits <= 0) return b;
        const nextUnits = b.prbcUnits - 1;
        return { ...b, prbcUnits: nextUnits, status: nextUnits <= 2 ? 'Critical Shortage' : 'Optimal' };
      })
    );
    issueBloodUnitApi(bloodGroup).then(state => {
      if (state) applyServerState(state);
    });
  };

  const triggerAnomalyRef = useRef(handleTriggerAnomaly);
  triggerAnomalyRef.current = handleTriggerAnomaly;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        triggerAnomalyRef.current('B-102');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navRolePills: { id: AppRoleId; label: string }[] = [
    { id: 'launchpad', label: 'Hub' },
    { id: 'patient', label: 'Patient' },
    { id: 'assistant', label: 'Nurse Ward' },
    { id: 'doctor', label: 'Doctor' },
    { id: 'lab', label: 'Smart Lab' },
    { id: 'receptionist', label: 'Front Desk' },
    { id: 'pharmacy', label: 'Pharmacy' },
    { id: 'maintenance', label: 'Ops' }
  ];

  return (
    <div
      className="vitality-shell min-h-screen bg-[#0b0f17] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
      style={{ '--a': ROLE_ACCENT_MAP[activeRole] } as React.CSSProperties}
    >
      {/* App Sidebar 2 Block (Fixed on left) */}
      <AppSidebar
        currentRole={activeRole}
        onSelectRole={role => setActiveRole(role)}
        unreadCount={unreadNotifCount}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenCommandMenu={() => setIsCommandMenuOpen(true)}
        onOpenPwaInstall={() => setIsPwaModalOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
      />

      {/* Quick Notification Toast Banner */}
      {notificationBanner && (
        <div className="fixed top-4 right-4 z-50 p-4 bg-emerald-600 text-white rounded-2xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <ShieldCheck className="w-5 h-5 shrink-0" />
          <span className="text-xs font-bold">{notificationBanner}</span>
        </div>
      )}

      {/* Top Clinical Integrity & Hospital Navigation Ribbon */}
      <div className="vt-top-ribbon pl-4 pr-4 md:pl-20 md:pr-6 bg-slate-950/95 backdrop-blur border-b border-slate-800/80 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 z-30 relative">
        <div className="flex items-center gap-2 min-w-0 max-w-full">
          <button
            type="button"
            onClick={() => setActiveRole('launchpad')}
            className="vt-brand-pill px-2.5 py-1 rounded-lg border font-black text-xs tracking-tight hover:opacity-90 transition shrink-0 flex items-center gap-1.5"
          >
            <span className={`w-2 h-2 rounded-full ${backendConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            <span>Vitality-OS</span>
          </button>

          {/* Instant Role Switcher Pills */}
          <div className="flex items-center gap-1 bg-slate-900/90 border border-slate-800 rounded-xl p-1 overflow-x-auto max-w-full">
            {navRolePills.map(pill => {
              const isCurrent = activeRole === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setActiveRole(pill.id)}
                  onMouseEnter={() => preloadRoleChunk(pill.id)}
                  onFocus={() => preloadRoleChunk(pill.id)}
                  data-nav-tab={pill.id}
                  data-active={isCurrent ? 'true' : 'false'}
                  style={isCurrent ? { backgroundColor: ROLE_ACCENT_MAP[pill.id] } : undefined}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors shrink-0 ${
                    isCurrent
                      ? 'vt-active-tab text-white font-black shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setIsTransferModalOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-teal-300 font-bold text-[11px] flex items-center gap-1.5 transition"
            title="Export, import, or reset preloaded connected data"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Data Sheet</span>
          </button>

          <button
            type="button"
            onClick={() => handleTriggerAnomaly('B-102')}
            title="Toggle B-102 Distress Demo (Alt+D)"
            className={`px-2.5 py-1.5 rounded-xl font-extrabold text-[11px] border transition flex items-center gap-1.5 ${
              hasWardDistress
                ? 'bg-rose-600 text-white border-rose-400 animate-pulse shadow-md'
                : 'bg-slate-900 hover:bg-rose-950/60 text-rose-300 border-rose-500/40'
            }`}
          >
            <span>{hasWardDistress ? 'Stabilize B-102' : 'Demo: B-102 Distress'}</span>
          </button>

          <a
            href={`/patient-portal-app/index.html?mrin=${encodeURIComponent(activePatient.mrin)}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-bold text-[11px] transition shadow-sm bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-500/40 text-emerald-300"
            title="Open Vitality Care Patient App"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span>Vitality Care</span>
            <ExternalLink className="w-3 h-3 opacity-75" />
          </a>

          <LanguageSwitcher variant="ribbon" />

          <button
            type="button"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Go Full Screen'}
            aria-label={isFullscreen ? 'Exit Full Screen' : 'Go Full Screen'}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-bold text-[11px] border transition shadow-sm ${
              isFullscreen
                ? 'bg-teal-600 text-white border-teal-400'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200 hover:text-white'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? 'Exit Full' : 'Full Screen'}</span>
          </button>

          <button
            onClick={() => setIsEmergencySuiteOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/40 text-rose-300 font-bold text-[11px] transition shadow-sm"
          >
            <Heart className="w-3.5 h-3.5 text-rose-400" />
            <span>999</span>
          </button>
        </div>
      </div>

      {/* Main View Router */}
      <main ref={mainRef} className="vt-page flex-1 w-full md:pl-16">
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center text-xs font-bold text-slate-400">
              Loading clinical workspace...
            </div>
          }
        >
        {activeRole === 'launchpad' && (
          <CentralLaunchpad
            onSelectRole={setActiveRole}
            onOpenModule={openModuleRoute}
            onOpenPwaModal={() => setIsPwaModalOpen(true)}
            onOpenTurjuman={() => setIsTurjumanOpen(true)}
            onOpenClinicSense={() => setIsClinicSenseOpen(true)}
            onOpenGeoDispatch={() => setIsGeoDispatchOpen(true)}
            onOpenAiScheduler={() => setIsAiSchedulerOpen(true)}
            onOpenBedsideMonitor={() => setIsBedsideMonitorOpen(true)}
            onOpenCodeBlue={() => setIsCodeBlueOpen(true)}
            onOpenInteractionChecker={() => setIsInteractionCheckerOpen(true)}
            onOpenDiagnosticScreening={() => setIsDiagnosticScreeningOpen(true)}
            onOpenDischargeSummary={() => setIsDischargeSummaryOpen(true)}
            onOpenAdvocateGpt={() => setIsAdvocateGptOpen(true)}
            onOpenMentalHealth={() => setIsMentalHealthOpen(true)}
            onOpenAmbulanceRoute={() => setIsAmbulanceRouteOpen(true)}
            onOpenRpm={() => setIsRpmOpen(true)}
            onOpenSmartPill={() => setIsSmartPillOpen(true)}
            onOpenOutbreakPredictor={() => setIsOutbreakPredictorOpen(true)}
            onOpenBloodBank={() => setIsBloodBankOpen(true)}
            onOpenFraudDetection={() => setIsFraudDetectionOpen(true)}
            onOpenXrayDiagnostic={() => setIsXrayOpen(true)}
          />
        )}

        {/* Receptionist, ADT & Billing */}
        {activeRole === 'receptionist' && (
          <ReceptionistPortal
            patients={patients}
            onRegisterPatient={handleRegisterPatient}
            onNavigateToAssistant={() => setActiveRole('assistant')}
            onUpdatePatient={handleUpdatePatient}
            onDeletePatient={handleDeletePatient}
            labOrders={labOrders}
            beds={beds}
            cashierDeposits={cashierDeposits}
            visitorPasses={visitorPasses}
            onAddCashierDeposit={handleAddCashierDeposit}
            onAddVisitorPass={handleAddVisitorPass}
            initialTab={sectorSubTabs.reception}
          />
        )}

        {/* Vitality Nurse (Triage, Smart Ward & Nursing) */}
        {activeRole === 'assistant' && (
          <AssistantPortal
            triageQueue={triageQueue}
            onCompleteTriage={handleCompleteTriage}
            onNavigateToDoctor={() => setActiveRole('doctor')}
            wardTelemetry={wardTelemetry}
            wardAlerts={wardAlerts}
            onTriggerAnomaly={handleTriggerAnomaly}
            onResolveAlert={handleResolveWardAlert}
          />
        )}

        {/* Vitality MD (Doctor Consultation) */}
        {activeRole === 'doctor' && (
          <div>
            <DoctorPortal
              patients={patients}
              onUpdatePatient={handleUpdatePatient}
              onImportToPatientPortal={handleImportToPatientPortal}
              onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
              onOrderTestToLab={handleDoctorOrderTestToLab}
              activeDoctorName={activeDoctorName}
              onSelectDoctorName={setActiveDoctorName}
              selectedPatientMrin={activePatientMrin}
              onSelectPatientMrin={setActivePatientMrin}
              appointments={appointments}
              sharedDocuments={sharedDocuments}
              wardTelemetry={wardTelemetry}
              onNavigateToNurse={() => setActiveRole('assistant')}
            />
          </div>
        )}

        {/* LIS, RIS & Blood Bank */}
        {activeRole === 'lab' && (
          <DiagnosticLabPortal
            labOrders={labOrders}
            onUpdateOrderStatus={handleUpdateLabOrderStatus}
            onOrderNewTest={handleOrderNewTest}
            patients={patients}
            onNavigateToDoctor={() => setActiveRole('doctor')}
            initialTab={sectorSubTabs.lab}
            panicLogs={panicLogs}
            bloodBank={bloodBank}
            onAddPanicLog={handleAddPanicLog}
            onIssueBloodUnit={handleIssueBloodUnit}
          />
        )}

        {/* Vitality Care Patient App */}
        {activeRole === 'patient' && (
          <div className="p-6 max-w-6xl mx-auto space-y-6">
            <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-teal-500/20 text-teal-300 flex items-center justify-center mx-auto border border-teal-500/30">
                <Smartphone className="w-7 h-7 text-teal-400" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300 bg-teal-500/10 px-3 py-1 rounded-full border border-teal-500/30">
                  Vitality-OS Mobile • Patient App
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-white mt-2">
                  Vitality Care — Skip the queue: take charge of your health.
                </h2>
                <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
                  Sign in with patient email and PIN to view lab reports, prescriptions, medicine reminders, and book doctor or home lab visits.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <a
                  href={`/patient-portal-app/index.html?mrin=${encodeURIComponent(activePatient.mrin)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold text-xs shadow-lg shadow-teal-950 flex items-center gap-2 transition hover:scale-105"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Vitality Care</span>
                </a>

                <button
                  onClick={() => setActiveRole('launchpad')}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition"
                >
                  Back to Vitality-OS Hub
                </button>
              </div>
            </div>

            {/* Embedded Patient Preview */}
            <div data-vt-shell="true" className="rounded-3xl border border-slate-800 shadow-2xl overflow-hidden bg-slate-950">
              <div className="p-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300 font-bold">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Vitality Care Preview ({activePatient.fullName})
                </span>
                <span className="text-[11px] text-emerald-400 font-semibold">Connected Patient Record</span>
              </div>
              <PatientPortal
                patient={activePatient}
                onUpdatePatient={handleUpdatePatient}
                onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
              />
            </div>
          </div>
        )}

        {/* Vitality Flow Admin, OT, Beds & Incidents */}
        {activeRole === 'maintenance' && (
          <MaintenancePortal
            beds={beds}
            patients={patients}
            onAdmitPatientToBed={handleAdmitPatientToBed}
            onDischargeBed={handleDischargeBed}
            onNavigateToHub={() => setActiveRole('central_hub')}
            initialTab={sectorSubTabs.ops}
            otCases={otCases}
            incidents={incidents}
            onSaveOtCase={handleSaveOtCase}
            onSaveIncident={handleSaveIncident}
          />
        )}

        {/* Pharmacy, Inventory & Procurement */}
        {activeRole === 'pharmacy' && (
          <PharmacyPortal
            patients={patients}
            onNavigateToLaunchpad={() => setActiveRole('launchpad')}
            onNavigateToDoctor={() => setActiveRole('doctor')}
            inventory={pharmacyInventory}
            statRequests={statRequests}
            narcoticsLedger={narcoticsLedger}
            coldChainLogs={coldChainLogs}
            onCheckoutInvoice={handlePharmacyCheckout}
            onCreateStatRequest={handleCreateStatRequest}
            onDispenseStat={handleDispenseStat}
            onAddNarcoticsEntry={handleAddNarcoticsEntry}
            initialTab={sectorSubTabs.pharmacy}
          />
        )}

        {/* Hub 8: Master Data Backbone & Patient Registry */}
        {activeRole === 'central_hub' && (
          <CentralHubSystem
            patients={patients}
            labOrders={labOrders}
            beds={beds}
            auditLogs={auditLogs}
            onNavigateToLaunchpad={() => setActiveRole('launchpad')}
            onUpdatePatient={handleUpdatePatient}
          />
        )}
        </Suspense>
      </main>

      {/* 1-Click Role Login & Identity Switcher Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginAsRole={handleLoginAsRole}
        patients={patients}
      />

      {/* Global Command Palette (Ctrl+K) */}
      <CommandMenu
        isOpen={isCommandMenuOpen}
        onClose={() => setIsCommandMenuOpen(false)}
        patients={patients}
        onSelectPatient={mrin => setActivePatientMrin(mrin)}
        onNavigateApp={role => setActiveRole(role)}
        onSelectTest={test => {
          handleOrderNewTest(test, activePatientMrin);
          setActiveRole('lab');
        }}
      />

      {/* Notifications Popover */}
      <NotificationsPopover
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        onMarkAllRead={() => {
          setNotifications(prev => prev.map(n => ({ ...n, read: true })));
          markNotificationsReadApi();
        }}
        onSelectNotification={notif => {
          if (notif.type === 'lab_panic' || notif.type === 'triage') {
            setActiveRole('doctor');
          } else if (notif.type === 'bed') {
            setActiveRole('maintenance');
          }
          setIsNotificationsOpen(false);
        }}
        onNavigateApp={role => setActiveRole(role)}
      />

      {/* PWA & Browser Extension Download Hero */}
      <PwaExtensionBanner
        isOpen={isPwaModalOpen}
        onClose={() => setIsPwaModalOpen(false)}
      />

      {/* Gemini API Key Configuration Modal */}
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
      />

      {/* Emergency First Aid & CPR Suite & Lazy Clinical AI Modals */}
      <Suspense fallback={null}>
        {isEmergencySuiteOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
            <div className="max-w-4xl w-full my-8">
              <EmergencyFirstAidSuite 
                patient={activePatient} 
                onClose={() => setIsEmergencySuiteOpen(false)} 
              />
            </div>
          </div>
        )}

        {isTurjumanOpen && (
          <EmergencyTurjumanModal
            isOpen={isTurjumanOpen}
            onClose={() => setIsTurjumanOpen(false)}
            onTranslateToTriage={(complaint, pain) => {
              setActiveRole('assistant');
              setNotificationBanner(`Emergency Turjuman: "${complaint}" (Pain: ${pain}/10) routed to Triage!`);
              setTimeout(() => setNotificationBanner(null), 4000);
            }}
          />
        )}

        {isClinicSenseOpen && (
          <ClinicSenseModal
            isOpen={isClinicSenseOpen}
            onClose={() => setIsClinicSenseOpen(false)}
            onConfirmTriageRoute={(result) => {
              setActiveRole('assistant');
              setNotificationBanner(`Clinic Sense: ${result.level} -> ${result.routeDestination}`);
              setTimeout(() => setNotificationBanner(null), 4000);
            }}
          />
        )}

        {isGeoDispatchOpen && (
          <HospitalBedGeoDispatchModal
            isOpen={isGeoDispatchOpen}
            onClose={() => setIsGeoDispatchOpen(false)}
            onBedReserved={(hospital, bed) => {
              setNotificationBanner(`Emergency Geo-Dispatch: ${bed} locked at ${hospital}!`);
              setTimeout(() => setNotificationBanner(null), 5000);
            }}
          />
        )}

        {isAiSchedulerOpen && (
          <AiAppointmentSchedulerModal
            isOpen={isAiSchedulerOpen}
            onClose={() => setIsAiSchedulerOpen(false)}
          />
        )}

        {isBedsideMonitorOpen && (
          <SmartBedsideMonitorModal
            isOpen={isBedsideMonitorOpen}
            onClose={() => setIsBedsideMonitorOpen(false)}
            patientName={activePatient?.fullName}
          />
        )}

        {isCodeBlueOpen && (
          <CodeBlueCopilotModal
            isOpen={isCodeBlueOpen}
            onClose={() => setIsCodeBlueOpen(false)}
            patientName={activePatient?.fullName}
            patientMrin={activePatient?.mrin}
          />
        )}

        {isInteractionCheckerOpen && (
          <MedicineInteractionCheckerModal
            isOpen={isInteractionCheckerOpen}
            onClose={() => setIsInteractionCheckerOpen(false)}
            patientAllergies={activePatient?.knownDrugAllergies || ['Penicillins']}
            onApplyPrescriptionWarning={(count) => {
              setNotificationBanner(`Pharmacological Sentinel: ${count} potential interactions audited.`);
              setTimeout(() => setNotificationBanner(null), 4000);
            }}
          />
        )}

        {isDiagnosticScreeningOpen && (
          <AiDiagnosticScreeningModal
            isOpen={isDiagnosticScreeningOpen}
            onClose={() => setIsDiagnosticScreeningOpen(false)}
            patientName={activePatient?.fullName}
            patientMrin={activePatient?.mrin}
          />
        )}

        {isDischargeSummaryOpen && (
          <DischargeSummaryGeneratorModal
            isOpen={isDischargeSummaryOpen}
            onClose={() => setIsDischargeSummaryOpen(false)}
            patientName={activePatient?.fullName}
            patientMrin={activePatient?.mrin}
          />
        )}

        {isAdvocateGptOpen && (
          <AdvocateGptCaregiverModal
            isOpen={isAdvocateGptOpen}
            onClose={() => setIsAdvocateGptOpen(false)}
            patientName={activePatient?.fullName}
          />
        )}

        {isMentalHealthOpen && (
          <MentalHealthChatbotModal
            isOpen={isMentalHealthOpen}
            onClose={() => setIsMentalHealthOpen(false)}
            patientName={activePatient?.fullName}
          />
        )}

        {isAmbulanceRouteOpen && (
          <AmbulanceRouteOptimizerModal
            isOpen={isAmbulanceRouteOpen}
            onClose={() => setIsAmbulanceRouteOpen(false)}
            patientName={activePatient?.fullName}
          />
        )}

        {isRpmOpen && (
          <RemotePatientMonitoringModal
            isOpen={isRpmOpen}
            onClose={() => setIsRpmOpen(false)}
            patientName={activePatient?.fullName}
            patientMrin={activePatient?.mrin}
          />
        )}

        {isSmartPillOpen && (
          <SmartPillReminderModal
            isOpen={isSmartPillOpen}
            onClose={() => setIsSmartPillOpen(false)}
            patientName={activePatient?.fullName}
          />
        )}

        {isOutbreakPredictorOpen && (
          <DiseaseOutbreakPredictorModal
            isOpen={isOutbreakPredictorOpen}
            onClose={() => setIsOutbreakPredictorOpen(false)}
          />
        )}

        {isBloodBankOpen && (
          <BloodBankConnectorModal
            isOpen={isBloodBankOpen}
            onClose={() => setIsBloodBankOpen(false)}
            patientName={activePatient?.fullName}
          />
        )}

        {isFraudDetectionOpen && (
          <HealthcareFraudDetectionModal
            isOpen={isFraudDetectionOpen}
            onClose={() => setIsFraudDetectionOpen(false)}
          />
        )}

        {isAiArchitectureOpen && (
          <AiArchitecturePipelineModal
            isOpen={isAiArchitectureOpen}
            onClose={() => setIsAiArchitectureOpen(false)}
          />
        )}

        {isClinicalImpactOpen && (
          <ClinicalImpactModal
            isOpen={isClinicalImpactOpen}
            onClose={() => setIsClinicalImpactOpen(false)}
          />
        )}
      </Suspense>

      <DataTransferModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        onApplyState={state => applyServerState(state)}
      />
      <AppToastContainer />
    </div>
  );
}

export default App;
