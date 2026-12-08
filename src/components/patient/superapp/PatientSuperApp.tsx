import React, { useCallback, useEffect, useState } from 'react';
import {
  Pill, Stethoscope, FlaskConical, FileText, ShoppingBag, Crown,
  Languages, PhoneCall, LogOut, Sun, Moon
} from 'lucide-react';
import confetti from 'canvas-confetti';
import DarkVeil from '../../reactbits/DarkVeil';
import BorderGlow from '../../reactbits/BorderGlow';
import Dock from '../../reactbits/Dock';
import { INITIAL_PATIENTS, PatientRecord } from '../../../data/patientsDatabase';
import { INITIAL_PHARMACY_INVENTORY } from '../../../data/hospitalStore';
import { EmergencyFirstAidSuite } from '../../emergency/EmergencyFirstAidSuite';
import {
  PatientPortalBundle,
  fetchPatientPortalBundle,
  logPatientDoseApi,
  createPatientAppointmentApi,
  updatePatientAppointmentStatusApi,
  bookPatientLabOrPackageApi,
  uploadPatientDocumentApi,
  togglePatientDocumentShareApi,
  addPatientDependentApi,
  savePatientMembershipApi,
  bookDoorstepServiceApi,
  placePatientPharmacyOrderApi,
  createPatientTransactionApi,
  settlePatientTransactionApi,
  saveFaceConsentApi,
  registerExternalPatientApi,
  sendBedsideRequestApi,
  subscribeHospitalEvents,
  WardTelemetryItem,
  WardAlertRequest,
  PatientAppointment,
  PatientDocument,
  PatientDependent,
  PatientMembership,
  DoorstepBooking,
  FaceRegistrationConsent
} from '../../../services/hospitalApi';
import { MedEChatAndMedsView } from './MedEChatAndMedsView';
import { AppointmentsAndDoctorsView } from './AppointmentsAndDoctorsView';
import { DiagnosticsAndPackagesView } from './DiagnosticsAndPackagesView';
import { HealthRecordsAndFamilyView } from './HealthRecordsAndFamilyView';
import { PharmacyAndVaccinesView } from './PharmacyAndVaccinesView';
import { BillingMembershipAndProfileView } from './BillingMembershipAndProfileView';
import { PatientLoginGate } from './PatientLoginGate';
import { AppToastContainer } from '../../common/AppToast';
import {
  PatientLang,
  PatientTheme,
  getPatientTheme,
  loadSavedPatientLang,
  loadSavedPatientTheme,
  savePatientLang,
  savePatientTheme,
  tx
} from './patientI18nAndTheme';

type PatientSuperTab = 'home' | 'doctors' | 'diagnostics' | 'records' | 'pharmacy' | 'membership';

const PATIENT_SESSION_KEY = 'vitality_patient_logged_in_mrin';

interface PatientSuperAppProps {
  initialMrin?: string;
}

export const PatientSuperApp: React.FC<PatientSuperAppProps> = ({ initialMrin }) => {
  const [authenticatedMrin, setAuthenticatedMrin] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(PATIENT_SESSION_KEY) || null;
    } catch {
      return null;
    }
  });
  const [selectedMrin, setSelectedMrin] = useState<string>(
    () => authenticatedMrin || initialMrin || INITIAL_PATIENTS[0].mrin
  );
  const [bundle, setBundle] = useState<PatientPortalBundle | null>(null);
  const [, setBackendSynced] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<PatientSuperTab>('home');
  const [language, setLanguage] = useState<PatientLang>(() => loadSavedPatientLang());
  const [theme, setTheme] = useState<PatientTheme>(() => loadSavedPatientTheme());
  const [showEmergencySuite, setShowEmergencySuite] = useState(false);

  const th = getPatientTheme(theme);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.overflowX = 'clip';
      document.body.style.overflowX = 'clip';
      document.body.style.backgroundColor = th.isDark ? '#060911' : '#F3F8F7';
      document.body.style.color = th.isDark ? '#f1f5f9' : '#0f172a';
    }
  }, [th.isDark]);

  const handleToggleLanguage = () => {
    setLanguage(prev => {
      const next: PatientLang = prev === 'EN' ? 'BN' : 'EN';
      savePatientLang(next);
      return next;
    });
  };

  const handleToggleTheme = () => {
    setTheme(prev => {
      const next: PatientTheme = prev === 'dark' ? 'light' : 'dark';
      savePatientTheme(next);
      return next;
    });
  };

  const loadBundle = useCallback(async (mrin: string) => {
    const res = await fetchPatientPortalBundle(mrin);
    if (res?.patient) {
      setBundle(res);
      setBackendSynced(true);
    }
  }, []);

  useEffect(() => {
    if (authenticatedMrin) {
      setSelectedMrin(authenticatedMrin);
      loadBundle(authenticatedMrin);
    }
  }, [authenticatedMrin, loadBundle]);

  useEffect(() => {
    if (!authenticatedMrin) return;
    return subscribeHospitalEvents(
      evt => {
        if (evt.type === 'ward:telemetry' && Array.isArray(evt.payload?.telemetry)) {
          const mine = (evt.payload.telemetry as WardTelemetryItem[]).find(t => t.patientMrin === authenticatedMrin);
          const myReqs = Array.isArray(evt.payload?.alerts)
            ? (evt.payload.alerts as WardAlertRequest[]).filter(a => a.patientMrin === authenticatedMrin)
            : undefined;
          setBundle(prev => (prev ? { ...prev, bedsideTelemetry: mine || prev.bedsideTelemetry, ...(myReqs ? { bedsideRequests: myReqs } : {}) } : prev));
        } else if (evt.type && evt.type !== 'connected') {
          loadBundle(authenticatedMrin);
        }
      },
      connected => setBackendSynced(connected)
    );
  }, [authenticatedMrin, loadBundle]);

  const handlePatientSignOut = () => {
    try {
      sessionStorage.removeItem(PATIENT_SESSION_KEY);
      if (typeof window !== 'undefined' && window.location.search.includes('mrin=')) {
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, '', cleanUrl);
      }
    } catch {}
    setAuthenticatedMrin(null);
    setBundle(null);
    setActiveTab('home');
  };

  if (!authenticatedMrin) {
    const hint =
      initialMrin ||
      (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('mrin') || undefined : undefined);
    return (
      <PatientLoginGate
        preselectedIdentifier={hint}
        language={language}
        theme={theme}
        onToggleLanguage={handleToggleLanguage}
        onToggleTheme={handleToggleTheme}
        onAuthenticated={loggedBundle => {
          const mrin = loggedBundle.patient.mrin;
          try {
            sessionStorage.setItem(PATIENT_SESSION_KEY, mrin);
          } catch {}
          setBundle(loggedBundle);
          setBackendSynced(true);
          setSelectedMrin(mrin);
          setAuthenticatedMrin(mrin);
        }}
      />
    );
  }

  const patient: PatientRecord =
    bundle?.patient ||
    INITIAL_PATIENTS.find(p => p.mrin === selectedMrin) ||
    INITIAL_PATIENTS[0];

  const appointments = bundle?.appointments || [];
  const documents = bundle?.documents || [];
  const dependents = bundle?.dependents || [];
  const labOrders = bundle?.labOrders || [];
  const transactions = bundle?.transactions || [];
  const doorstepBookings = bundle?.doorstepBookings || [];
  const deposits = bundle?.deposits || [];
  const pharmacyInventory = bundle?.pharmacyInventory?.length ? bundle.pharmacyInventory : INITIAL_PHARMACY_INVENTORY;

  const membership: PatientMembership = bundle?.membership || {
    patientMrin: patient.mrin,
    enrolled: false,
    planId: 'none',
    planName: language === 'BN' ? 'সাধারণ প্ল্যান' : 'Standard Plan',
    autopayEnabled: false,
    autopayMethod: 'UPI AutoPay',
    autopayHandle: patient.email || patient.phone || '',
    lifetimeSavingsBDT: 0,
    memberSince: null,
    renewalDate: null
  };

  const faceConsent: FaceRegistrationConsent = bundle?.faceConsent || {
    patientMrin: patient.mrin,
    enrolled: false,
    consentOpdCheckin: true,
    consentEmergencyId: true,
    consentShareAudit: true,
    snapshotDataUrl: null,
    updatedAt: null
  };

  const applyUpdatedBundle = (next: PatientPortalBundle | null) => {
    if (next) {
      setBundle(next);
      if (next.patient?.mrin && next.patient.mrin !== selectedMrin) {
        setSelectedMrin(next.patient.mrin);
        setAuthenticatedMrin(next.patient.mrin);
        try {
          sessionStorage.setItem(PATIENT_SESSION_KEY, next.patient.mrin);
        } catch {}
      }
    }
  };

  const handleMarkTaken = async (medId: string) => {
    confetti({ particleCount: 65, spread: 60, origin: { y: 0.6 } });
    const next = await logPatientDoseApi(patient.mrin, medId, 'taken');
    applyUpdatedBundle(next);
  };

  const navButtons: { id: PatientSuperTab; label: string; shortLabel: string; badge?: number; icon: React.ReactNode }[] = [
    { id: 'home', label: tx(language, 'Meds & Chat', 'ওষুধ ও চ্যাট'), shortLabel: tx(language, 'Meds', 'ওষুধ'), icon: <Pill className="w-4 h-4" /> },
    { id: 'doctors', label: tx(language, 'Doctors & Video', 'ডাক্তার ও ভিডিও'), shortLabel: tx(language, 'Doctors', 'ডাক্তার'), badge: appointments.length || undefined, icon: <Stethoscope className="w-4 h-4" /> },
    { id: 'diagnostics', label: tx(language, 'Labs & Checkups', 'ল্যাব ও চেকআপ'), shortLabel: tx(language, 'Labs', 'ল্যাব'), badge: labOrders.length || undefined, icon: <FlaskConical className="w-4 h-4" /> },
    { id: 'records', label: tx(language, 'Records & Family', 'রিপোর্ট ও পরিবার'), shortLabel: tx(language, 'Records', 'রিপোর্ট'), icon: <FileText className="w-4 h-4" /> },
    { id: 'pharmacy', label: tx(language, 'Pharmacy & Vaccines', 'ফার্মেসি ও টিকা'), shortLabel: tx(language, 'Shop', 'ফার্মেসি'), icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'membership', label: tx(language, 'Billing & Plan', 'বিল ও প্ল্যান'), shortLabel: tx(language, 'Billing', 'বিলিং'), icon: <Crown className="w-4 h-4 text-amber-400" /> }
  ];

  return (
    <div
      style={{
        backgroundColor: th.isDark ? '#060911' : '#F3F8F7',
        color: th.isDark ? '#f1f5f9' : '#0f172a'
      }}
      className={`min-h-[100dvh] w-full max-w-full ${th.pageBg} relative pb-24 sm:pb-28 overflow-x-clip transition-colors`}
    >
      {th.isDark && (
        <div className={`fixed inset-x-0 top-0 h-72 ${th.veilOpacity} pointer-events-none z-0`}>
          <DarkVeil color="#0d9488" grain={0.02} speed={0.35} warp={0.18} />
        </div>
      )}

      <div className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-4 pt-3 sm:pt-5 space-y-4 sm:space-y-5">
        {/* Responsive Mobile & Desktop Header Card */}
        <BorderGlow
          backgroundColor={th.cardBgHex}
          glowColor="170 80 48"
          borderRadius={22}
          glowIntensity={th.glowIntensity}
          className={`p-3.5 sm:p-5 border ${th.border}`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-500 text-slate-950 font-black text-sm sm:text-base flex items-center justify-center shadow-md shrink-0">
                {patient.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className={`text-base sm:text-xl font-black truncate ${th.textPrimary}`}>
                    {tx(language, 'Vitality Care', 'ভাইটালিটি কেয়ার')}
                  </h1>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border bg-emerald-500/10 text-emerald-500 border-emerald-500/30">
                    Vitality-OS
                  </span>
                  {membership.enrolled && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-500 border border-amber-400/40 text-[10px] font-bold">
                      ★ {membership.planName}
                    </span>
                  )}
                </div>
                <p className={`text-xs mt-0.5 leading-relaxed break-words ${th.textMuted}`}>
                  <strong className={th.textPrimary}>{patient.fullName}</strong> ({patient.mrin}) •{' '}
                  {tx(language, 'Blood', 'রক্ত')}: <strong className="text-rose-500">{patient.bloodGroup}</strong> •{' '}
                  {tx(language, 'Saved', 'সাশ্রয়')}: <strong className="text-emerald-500">৳{membership.lifetimeSavingsBDT || 0}</strong>
                </p>
              </div>
            </div>

            {/* Mobile-Friendly Action Bar */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`hidden sm:inline-block px-3 py-1.5 rounded-xl border text-[11px] font-mono text-teal-500 ${th.subCardBg}`}>
                {patient.email}
              </span>

              <button
                type="button"
                onClick={handleToggleTheme}
                aria-label={tx(language, 'Toggle light/dark theme', 'থিম পরিবর্তন করুন')}
                className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${th.pillIdle}`}
              >
                {th.isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-600" />}
                <span>{th.isDark ? tx(language, 'Light', 'লাইট') : tx(language, 'Dark', 'ডার্ক')}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleLanguage}
                className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${th.pillIdle}`}
              >
                <Languages className="w-3.5 h-3.5 text-teal-500" />
                <span>{language === 'EN' ? 'বাংলা' : 'English'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowEmergencySuite(true)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 shadow"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>{tx(language, 'SOS 999', 'জরুরি ৯৯৯')}</span>
              </button>

              <button
                type="button"
                onClick={handlePatientSignOut}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${th.pillIdle}`}
                title={tx(language, 'Sign Out', 'সাইন আউট')}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{tx(language, 'Sign Out', 'লগআউট')}</span>
              </button>
            </div>
          </div>

          {/* Tablet / Desktop Top Nav Pills (Hidden on small phones because mobile uses Bottom Tab Bar) */}
          <div className={`hidden sm:flex mt-4 pt-3 border-t ${th.border} items-center gap-2 overflow-x-auto pb-1`}>
            {navButtons.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 border transition ${
                  activeTab === tab.id ? th.pillActive : th.pillIdle
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </BorderGlow>

        {/* Active View Content */}
        {activeTab === 'home' && (
          <MedEChatAndMedsView
            patient={patient}
            appointments={appointments}
            queueAheadCount={bundle?.queueAheadCount ?? 0}
            bedsideTelemetry={bundle?.bedsideTelemetry || null}
            bedsideRequests={bundle?.bedsideRequests || []}
            language={language}
            theme={theme}
            onMarkTaken={handleMarkTaken}
            onSendBedsideRequest={async category => {
              const res = await sendBedsideRequestApi({
                bedCode: bundle?.bedsideTelemetry?.bedCode,
                patientMrin: patient.mrin,
                category
              });
              if (res?.alerts) {
                setBundle(prev =>
                  prev
                    ? {
                        ...prev,
                        bedsideRequests: res.alerts.filter(a => a.patientMrin === patient.mrin)
                      }
                    : prev
                );
              }
            }}
          />
        )}

        {activeTab === 'doctors' && (
          <AppointmentsAndDoctorsView
            patient={patient}
            dependents={dependents}
            membership={membership}
            appointments={appointments}
            language={language}
            theme={theme}
            onBookAppointment={async (appt: PatientAppointment, savingsDelta: number) => {
              applyUpdatedBundle(await createPatientAppointmentApi(patient.mrin, appt, savingsDelta));
            }}
            onUpdateAppointmentStatus={async (id, status) => {
              applyUpdatedBundle(await updatePatientAppointmentStatusApi(id, status));
            }}
          />
        )}

        {activeTab === 'diagnostics' && (
          <DiagnosticsAndPackagesView
            patient={patient}
            membership={membership}
            labOrders={labOrders}
            language={language}
            theme={theme}
            onBookLabOrPackage={async payload => {
              applyUpdatedBundle(await bookPatientLabOrPackageApi(patient.mrin, { ...payload, bookedForName: patient.fullName }));
            }}
          />
        )}

        {activeTab === 'records' && (
          <HealthRecordsAndFamilyView
            patient={patient}
            documents={documents}
            dependents={dependents}
            language={language}
            theme={theme}
            onUploadDocument={async (doc: PatientDocument) => {
              applyUpdatedBundle(await uploadPatientDocumentApi(patient.mrin, doc));
            }}
            onToggleDocumentShare={async (id, shared) => {
              applyUpdatedBundle(await togglePatientDocumentShareApi(id, shared));
            }}
            onAddDependent={async (dep: PatientDependent) => {
              applyUpdatedBundle(await addPatientDependentApi(patient.mrin, dep));
            }}
            onRegisterExternalPatient={async payload => {
              applyUpdatedBundle(await registerExternalPatientApi(payload));
            }}
          />
        )}

        {activeTab === 'pharmacy' && (
          <PharmacyAndVaccinesView
            patient={patient}
            membership={membership}
            pharmacyInventory={pharmacyInventory}
            language={language}
            theme={theme}
            onPlacePharmacyOrder={async (invoice, cartItems) => {
              applyUpdatedBundle(await placePatientPharmacyOrderApi(patient.mrin, invoice, cartItems));
            }}
            onBookVaccineAppointment={async (appt, savingsDelta) => {
              applyUpdatedBundle(await createPatientAppointmentApi(patient.mrin, appt, savingsDelta));
            }}
          />
        )}

        {activeTab === 'membership' && (
          <BillingMembershipAndProfileView
            patient={patient}
            membership={membership}
            transactions={transactions}
            deposits={deposits}
            doorstepBookings={doorstepBookings}
            faceConsent={faceConsent}
            language={language}
            theme={theme}
            onSaveMembership={async nextMem => {
              applyUpdatedBundle(await savePatientMembershipApi(patient.mrin, nextMem));
            }}
            onPayTransaction={async (txId, method) => {
              applyUpdatedBundle(await settlePatientTransactionApi(txId, method));
            }}
            onCreateDeposit={async (amount, method) => {
              applyUpdatedBundle(
                await createPatientTransactionApi(patient.mrin, {
                  id: `DEP-${Date.now().toString().slice(-5)}`,
                  patientMrin: patient.mrin,
                  category: 'deposit',
                  description: `${tx(language, 'Advance Hospital Deposit via', 'অগ্রিম হাসপাতাল জমা')} ${method}`,
                  mrpBDT: amount,
                  paidBDT: amount,
                  dueBDT: 0,
                  paymentMethod: method,
                  status: 'paid',
                  createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                })
              );
            }}
            onBookDoorstepService={async (booking: DoorstepBooking, mrpBDT, paymentMethod, savingsDelta) => {
              applyUpdatedBundle(await bookDoorstepServiceApi(patient.mrin, booking, mrpBDT, true, paymentMethod, savingsDelta));
            }}
            onSaveFaceConsent={async nextConsent => {
              applyUpdatedBundle(await saveFaceConsentApi(patient.mrin, nextConsent));
            }}
          />
        )}
      </div>

      {/* Mobile Native Bottom Tab Bar (< md viewports; zero horizontal overflow on 320px-767px phones) */}
      <nav
        aria-label={tx(language, 'Mobile navigation', 'মোবাইল নেভিগেশন')}
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-xl px-1 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] ${th.bottomNavBg}`}
      >
        <div className="grid grid-cols-6 gap-0.5 max-w-md mx-auto">
          {navButtons.map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[46px] rounded-xl flex flex-col items-center justify-center gap-0.5 px-1 transition ${
                  active
                    ? th.isDark
                      ? 'bg-teal-500/20 text-teal-300'
                      : 'bg-teal-50 text-teal-700'
                    : th.textMuted
                }`}
              >
                {tab.icon}
                <span className="text-[10px] font-bold leading-tight truncate max-w-full">
                  {tab.shortLabel}
                </span>
                {tab.badge && (
                  <span className="absolute top-0.5 right-1.5 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Desktop Floating Dock (md+ viewports only so narrow phones never overflow) */}
      <div className="hidden md:block">
        <Dock
          style={{ position: 'fixed', bottom: 14, left: '50%' }}
          baseItemSize={42}
          magnification={58}
          panelHeight={56}
          items={[
            { icon: <Pill className="w-5 h-5 text-teal-400" />, label: tx(language, 'Meds & eCHAT', 'ওষুধ ও চ্যাট'), active: activeTab === 'home', onClick: () => setActiveTab('home') },
            { icon: <Stethoscope className="w-5 h-5 text-sky-400" />, label: tx(language, 'Doctors & Video', 'ডাক্তার ও ভিডিও'), active: activeTab === 'doctors', badge: appointments.length || undefined, onClick: () => setActiveTab('doctors') },
            { icon: <FlaskConical className="w-5 h-5 text-emerald-400" />, label: tx(language, 'Labs & Checkups', 'ল্যাব ও চেকআপ'), active: activeTab === 'diagnostics', badge: labOrders.length || undefined, onClick: () => setActiveTab('diagnostics') },
            { icon: <FileText className="w-5 h-5 text-indigo-400" />, label: tx(language, 'Records & Family', 'রিপোর্ট ও পরিবার'), active: activeTab === 'records', onClick: () => setActiveTab('records') },
            { icon: <ShoppingBag className="w-5 h-5 text-cyan-400" />, label: tx(language, 'Pharmacy & Vaccines', 'ফার্মেসি ও টিকা'), active: activeTab === 'pharmacy', onClick: () => setActiveTab('pharmacy') },
            { icon: <Crown className="w-5 h-5 text-amber-400" />, label: tx(language, 'Billing & Plan', 'বিল ও প্ল্যান'), active: activeTab === 'membership', onClick: () => setActiveTab('membership') },
            { separator: true },
            { icon: <LogOut className="w-5 h-5 text-rose-300" />, label: tx(language, 'Sign Out', 'লগআউট'), onClick: handlePatientSignOut }
          ]}
        />
      </div>

      {showEmergencySuite && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="max-w-4xl w-full my-4 max-h-[92dvh] overflow-y-auto">
            <EmergencyFirstAidSuite patient={patient} onClose={() => setShowEmergencySuite(false)} />
          </div>
        </div>
      )}
      <AppToastContainer />
    </div>
  );
};
