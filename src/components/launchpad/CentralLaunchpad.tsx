import React, { useState } from 'react';
import {
  Building2,
  Stethoscope,
  FlaskConical,
  Pill,
  FileText,
  ShieldAlert,
  Droplet,
  Scan,
  ArrowRightLeft,
  Activity,
  HeartPulse,
  Users,
  Receipt,
  PackageCheck,
  Boxes,
  Smartphone,
  ChevronDown,
  ArrowRight,
  HeartHandshake,
  Download,
  ExternalLink,
  Ambulance,
  LayoutGrid
} from 'lucide-react';
import { AppRoleId } from '../common/AppSidebar';
import ShapeGrid from '../reactbits/ShapeGrid';
import Dock from '../reactbits/Dock';

interface CentralLaunchpadProps {
  onSelectRole: (role: AppRoleId) => void;
  onOpenModule?: (role: AppRoleId, subTab?: string) => void;
  onOpenPwaModal: () => void;
  onOpenTurjuman?: () => void;
  onOpenClinicSense?: () => void;
  onOpenGeoDispatch?: () => void;
  onOpenAiScheduler?: () => void;
  onOpenBedsideMonitor?: () => void;
  onOpenCodeBlue?: () => void;
  onOpenInteractionChecker?: () => void;
  onOpenDiagnosticScreening?: () => void;
  onOpenDischargeSummary?: () => void;
  onOpenAdvocateGpt?: () => void;
  onOpenMentalHealth?: () => void;
  onOpenAmbulanceRoute?: () => void;
  onOpenRpm?: () => void;
  onOpenSmartPill?: () => void;
  onOpenOutbreakPredictor?: () => void;
  onOpenBloodBank?: () => void;
  onOpenFraudDetection?: () => void;
  onOpenXrayDiagnostic?: () => void;
  onOpenVirtualConsultation?: () => void;
}

type SegmentId = 'hospitals' | 'clinics' | 'laboratories' | 'pharmacy';
type ProductPillar = 'clinical' | 'operational' | 'mobile';

interface ProductDefinition {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  workflowHint: string;
  icon: React.FC<{ className?: string }>;
  accentClass: string;
  badgeText?: string;
  onOpen: () => void;
}

export function CentralLaunchpad({
  onSelectRole,
  onOpenModule,
  onOpenPwaModal,
  onOpenAdvocateGpt,
  onOpenBloodBank,
  onOpenAiScheduler,
  onOpenVirtualConsultation,
  onOpenAmbulanceRoute,
  onOpenCodeBlue,
  onOpenXrayDiagnostic
}: CentralLaunchpadProps) {
  const [selectedSegment, setSelectedSegment] = useState<SegmentId>('hospitals');
  const [activePillar, setActivePillar] = useState<ProductPillar>('clinical');
  const [expandedCardId, setExpandedCardId] = useState<string | null>('emr');

  const launch = (role: AppRoleId, subTab?: string) => {
    if (onOpenModule) {
      onOpenModule(role, subTab);
    } else {
      onSelectRole(role);
    }
  };

  const segments: {
    id: SegmentId;
    title: string;
    description: string;
    icon: React.FC<{ className?: string }>;
    accent: string;
    modules: { label: string; action: () => void }[];
  }[] = [
    {
      id: 'hospitals',
      title: 'For hospitals',
      description: 'Supercharge your hospital operations with seamless, patient centric technology.',
      icon: Building2,
      accent: 'from-teal-600 to-cyan-700',
      modules: [
        { label: 'ADT', action: () => launch('receptionist', 'registration') },
        { label: 'Ambulance Bay', action: () => launch('receptionist', 'emergency') },
        { label: 'Nursing app', action: () => launch('assistant') },
        { label: 'Doctor app', action: () => launch('doctor') },
        { label: 'Ambulatory', action: () => launch('assistant') },
        { label: 'EMR', action: () => launch('central_hub') },
        { label: 'Patient app', action: () => window.open('/patient-portal-app/index.html', '_blank') }
      ]
    },
    {
      id: 'clinics',
      title: 'For clinics',
      description: 'Optimizing clinic workflows with intuitive solutions for better patients outcomes.',
      icon: Stethoscope,
      accent: 'from-indigo-600 to-blue-700',
      modules: [
        { label: 'Patient Management System', action: () => launch('receptionist', 'registration') },
        { label: 'EMR', action: () => launch('central_hub') }
      ]
    },
    {
      id: 'laboratories',
      title: 'For laboratories',
      description: 'Revolutionizing lab efficiency with precision-driven tech for quicker, accurate results.',
      icon: FlaskConical,
      accent: 'from-violet-600 to-purple-700',
      modules: [
        { label: 'Laboratory Information System', action: () => launch('lab', 'worklist') }
      ]
    },
    {
      id: 'pharmacy',
      title: 'For pharmacy',
      description: 'Streamlining inventory to ensure prompt and reliable service for every customer.',
      icon: Pill,
      accent: 'from-emerald-600 to-teal-700',
      modules: [
        { label: 'Pharmacy Management System', action: () => launch('pharmacy', 'pos') }
      ]
    }
  ];

  const clinicalProducts: ProductDefinition[] = [
    {
      id: 'emr',
      title: 'Electronic Medical Record (EMR)',
      description: 'Streamlined digital record-keeping for patient data and medical history.',
      workflowHint: 'Review allergies, vitals, past prescriptions, lab history, and update longitudinal patient profiles.',
      icon: FileText,
      accentClass: 'bg-sky-50 text-sky-700 border-sky-200',
      onOpen: () => launch('central_hub')
    },
    {
      id: 'lis',
      title: 'Lab Information System (LIS)',
      description: 'Transform laboratory operations with accurate results tracking.',
      workflowHint: 'Process specimen barcodes, log pathology & biochemistry results, and send urgent findings to doctors.',
      icon: FlaskConical,
      accentClass: 'bg-violet-50 text-violet-700 border-violet-200',
      onOpen: () => launch('lab', 'worklist')
    },
    {
      id: 'ris',
      title: 'Radiology Information System (RIS)',
      description: 'Enable seamless radiology process integration.',
      workflowHint: 'Review diagnostic imaging reports and coordinate radiology findings with doctors.',
      icon: Scan,
      accentClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      onOpen: () => (onOpenXrayDiagnostic ? onOpenXrayDiagnostic() : launch('lab', 'worklist'))
    },
    {
      id: 'adt',
      title: 'Admission Discharge Transfer (ADT)',
      description: 'Simplify patient admission and discharge processes with a user-friendly interface.',
      workflowHint: 'Register walk-in patients, assign ward or ICU beds, transfer rooms, and finalize discharge clearance.',
      icon: ArrowRightLeft,
      accentClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      onOpen: () => launch('receptionist', 'registration')
    },
    {
      id: 'ambulatory',
      title: 'Ambulatory',
      description: 'Enhancing healthcare agility and optimizing outpatient care.',
      workflowHint: 'Triage outpatient visits, capture vitals, review appointments, and send patients cleanly to specialist chambers.',
      icon: Activity,
      accentClass: 'bg-teal-50 text-teal-700 border-teal-200',
      onOpen: () => launch('assistant')
    },
    {
      id: 'ot',
      title: 'Operation Theatre (OT)',
      description: 'Enhance surgical workflows with a unified interface.',
      workflowHint: 'Coordinate operating room schedules, complete safety checklists, and track live surgical stages.',
      icon: HeartPulse,
      accentClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      onOpen: () => launch('maintenance', 'ot')
    },
    {
      id: 'incidents',
      title: 'Incident Management System',
      description: 'Track, manage, and resolve incidents with real-time visibility.',
      workflowHint: 'Report clinical or ward safety events, classify priority, and follow corrective resolution to closure.',
      icon: ShieldAlert,
      accentClass: 'bg-amber-50 text-amber-700 border-amber-200',
      onOpen: () => launch('maintenance', 'incidents')
    },
    {
      id: 'bloodbank',
      title: 'Blood Bank',
      description: 'Manage blood donations and distribution for optimal patient care.',
      workflowHint: 'Track available PRBC and platelet units across blood groups and match urgent hospital requests.',
      icon: Droplet,
      accentClass: 'bg-rose-50 text-rose-700 border-rose-200',
      onOpen: () => (onOpenBloodBank ? onOpenBloodBank() : launch('lab', 'bloodbank'))
    }
  ];

  const operationalProducts: ProductDefinition[] = [
    {
      id: 'prm',
      title: 'Patient Relationship Management',
      description: 'Enhance patient engagement with tailored communication and support.',
      workflowHint: 'Coordinate patient follow-ups, family caregiver explanations, and appointment confirmations.',
      icon: Users,
      accentClass: 'bg-teal-50 text-teal-700 border-teal-200',
      onOpen: () => (onOpenAdvocateGpt ? onOpenAdvocateGpt() : launch('receptionist', 'doctors'))
    },
    {
      id: 'billing',
      title: 'Billing',
      description: 'Simplify billing and refund processes with accurate, automated systems.',
      workflowHint: 'Collect consultation fees, inpatient advances, deposits, and issue clear itemized receipts or refunds.',
      icon: Receipt,
      accentClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      onOpen: () => launch('receptionist', 'cashier')
    },
    {
      id: 'pharmacy',
      title: 'Pharmacy',
      description: 'Optimize pharmacy operations with accurate management.',
      workflowHint: 'Dispense active doctor prescriptions, verify drug interactions, and process counter billing smoothly.',
      icon: Pill,
      accentClass: 'bg-green-50 text-green-700 border-green-200',
      onOpen: () => launch('pharmacy', 'pos')
    },
    {
      id: 'procurement',
      title: 'Procurement Module',
      description: 'Streamline the procurement process with automated workflow.',
      workflowHint: 'Create supplier purchase orders, approve reorders for low-stock items, and verify goods received.',
      icon: PackageCheck,
      accentClass: 'bg-amber-50 text-amber-700 border-amber-200',
      onOpen: () => launch('pharmacy', 'po')
    },
    {
      id: 'inventory',
      title: 'Inventory',
      description: 'Smart inventory solutions that empower patient care.',
      workflowHint: 'Monitor live batch quantities, expiry windows, cold-chain storage, and ward medication stock.',
      icon: Boxes,
      accentClass: 'bg-sky-50 text-sky-700 border-sky-200',
      onOpen: () => launch('pharmacy', 'inventory')
    }
  ];

  const mobileProducts: ProductDefinition[] = [
    {
      id: 'vitality-care',
      title: 'Vitality Care',
      badgeText: 'Patient App',
      description: 'Skip the queue: let your patients take charge.',
      workflowHint: 'Patients sign in with email and PIN 0000 to book visits, schedule home sample collection, and read lab reports.',
      icon: Smartphone,
      accentClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      onOpen: () => window.open('/patient-portal-app/index.html', '_blank')
    },
    {
      id: 'vitality-md',
      title: 'Vitality MD',
      badgeText: 'Doctor App',
      description: 'EMR on mobile for doctors to manage patient care on-the-go.',
      workflowHint: 'Inspect patient records, review booked consultations and shared reports, prescribe medicine, and order lab tests.',
      icon: Stethoscope,
      accentClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      onOpen: () => launch('doctor')
    },
    {
      id: 'vitality-flow',
      title: 'Vitality Flow',
      badgeText: 'Admin App',
      description: 'Manage hospital operations remotely without delays.',
      workflowHint: 'Oversee bed availability, Operation Theatre schedules, safety incidents, and facility equipment.',
      icon: Building2,
      accentClass: 'bg-amber-50 text-amber-700 border-amber-200',
      onOpen: () => launch('maintenance', 'beds')
    },
    {
      id: 'vitality-nurse',
      title: 'Vitality Nurse',
      badgeText: 'Nursing App',
      description: 'Nurses digital assistant for better care delivery.',
      workflowHint: 'Record vitals, compute bedside warning scores, and complete nursing handovers to attending physicians.',
      icon: HeartHandshake,
      accentClass: 'bg-teal-50 text-teal-700 border-teal-200',
      onOpen: () => launch('assistant')
    }
  ];

  const activeProducts =
    activePillar === 'clinical'
      ? clinicalProducts
      : activePillar === 'operational'
        ? operationalProducts
        : mobileProducts;

  const pillarHeadline =
    activePillar === 'clinical'
      ? { title: 'Clinical products', subtitle: 'Helping you deliver smarter, faster care' }
      : activePillar === 'operational'
        ? { title: 'Operational products', subtitle: 'Making your hospital run smoother every day' }
        : { title: 'Mobile products', subtitle: 'Healthcare in your hands anytime, anywhere' };

  const activeSegmentObj = segments.find(s => s.id === selectedSegment) || segments[0];

  return (
    <div className="min-h-screen bg-[#F7F9F8] text-slate-900 p-4 md:p-8 pb-28 relative overflow-hidden">
      {/* Background React Bits: ShapeGrid */}
      <div data-vt-ignore="true" className="fixed inset-0 pointer-events-none opacity-30 z-0">
        <ShapeGrid shape="hexagon" speed={0.25} lineColor="#99f6e4" hoverColor="#0d9488" />
      </div>
      <div className="max-w-7xl mx-auto space-y-8 relative z-10">
        {/* Clean Clinical Hero */}
        <section className="rounded-3xl bg-gradient-to-br from-[#102A3A] via-[#154259] to-[#137974] text-white p-6 md:p-9 shadow-lg relative overflow-hidden">
          <div className="max-w-3xl space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-extrabold tracking-wide text-teal-200">
                Vitality-OS
              </span>
              <span className="text-xs text-teal-100/80 font-medium">
                13 Linked Patients • 6 Smart Ward Beds • Instant Cross-Portal Sync
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight leading-tight">
              Connected Hospital &amp; Patient Care, Simplified.
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed max-w-2xl">
              Seamless workflows linking patient mobile care, nursing triage, doctors, diagnostics, pharmacy, and hospital operations.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                onClick={() => launch('doctor')}
                className="px-4 py-2.5 rounded-xl bg-white text-slate-900 font-extrabold text-xs shadow-sm hover:bg-slate-100 flex items-center gap-2 transition"
              >
                <Stethoscope className="w-4 h-4 text-teal-700" />
                <span>Open Vitality MD</span>
              </button>
              <a
                href="/patient-portal-app/index.html"
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-300/40 text-white font-bold text-xs flex items-center gap-2 transition"
              >
                <Smartphone className="w-4 h-4 text-teal-200" />
                <span>Open Vitality Care</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
              <button
                onClick={() => launch('assistant')}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-xs flex items-center gap-2 transition"
              >
                <HeartPulse className="w-4 h-4 text-emerald-300" />
                <span>Open Nurse Ward</span>
              </button>
              <button
                onClick={() => launch('receptionist', 'emergency')}
                className="px-4 py-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 border border-rose-300/40 text-white font-extrabold text-xs flex items-center gap-2 shadow-sm transition"
              >
                <Ambulance className="w-4 h-4 text-white" />
                <span>Ambulance Bay</span>
              </button>
            </div>
          </div>
        </section>

        {/* Care Settings: Hospitals, Clinics, Laboratories, Pharmacy */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">Care Settings</h2>
            <p className="text-xs sm:text-sm text-slate-500">Pick a department workflow to jump straight in.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {segments.map(seg => {
              const Icon = seg.icon;
              const isSelected = seg.id === selectedSegment;
              return (
                <div
                  key={seg.id}
                  onClick={() => setSelectedSegment(seg.id)}
                  className={`rounded-2xl p-5 border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-white border-teal-500 shadow-md ring-1 ring-teal-500/20'
                      : 'bg-white/95 border-slate-200 hover:border-slate-300 shadow-sm'
                  }`}
                >
                  <div>
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${seg.accent} text-white flex items-center justify-center shadow-sm mb-3`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 mb-1">{seg.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">{seg.description}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100">
                    {seg.modules.map(mod => (
                      <button
                        key={mod.label}
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          mod.action();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-600 hover:text-white text-slate-700 text-[11px] font-bold transition"
                      >
                        {mod.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Our Products: Clinical / Operational / Mobile */}
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <span className="text-xs font-bold text-teal-700">Our products</span>
              <h2 className="text-2xl md:text-3xl font-black text-slate-900 mt-0.5">
                {pillarHeadline.title}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">{pillarHeadline.subtitle}</p>
            </div>

            {/* 3 Pillar Switcher */}
            <div className="inline-flex p-1.5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              {(['clinical', 'operational', 'mobile'] as ProductPillar[]).map(pillar => {
                const active = activePillar === pillar;
                const label =
                  pillar === 'clinical'
                    ? `Clinical (${clinicalProducts.length})`
                    : pillar === 'operational'
                      ? `Operational (${operationalProducts.length})`
                      : `Mobile (${mobileProducts.length})`;
                return (
                  <button
                    key={pillar}
                    onClick={() => {
                      setActivePillar(pillar);
                      setExpandedCardId(null);
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                      active
                        ? 'bg-slate-900 text-white shadow'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Product Accordion & Launch Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeProducts.map(product => {
              const Icon = product.icon;
              const isExpanded = expandedCardId === product.id;
              return (
                <div
                  key={product.id}
                  className={`rounded-3xl bg-white border transition-all flex flex-col justify-between ${
                    isExpanded
                      ? 'border-teal-500 shadow-lg ring-1 ring-teal-500/20'
                      : 'border-slate-200 hover:border-slate-300 shadow-sm'
                  }`}
                >
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5">
                        <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${product.accentClass}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-extrabold text-slate-900">{product.title}</h3>
                            {product.badgeText && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                                {product.badgeText}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{product.description}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedCardId(isExpanded ? null : product.id)}
                        aria-label={`Toggle ${product.title} details`}
                        className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition shrink-0"
                      >
                        <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180 text-teal-700' : ''}`} />
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                        {product.workflowHint}
                      </div>
                    )}
                  </div>

                  <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-100 rounded-b-3xl flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setExpandedCardId(isExpanded ? null : product.id)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
                    >
                      {isExpanded ? 'Hide details' : 'How it helps'}
                    </button>
                    <button
                      type="button"
                      onClick={product.onOpen}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Clinical Links & Pillar Switch */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => launch('receptionist', 'emergency')}
                className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-600 hover:text-white text-xs font-extrabold text-rose-700 flex items-center gap-1.5 transition"
              >
                <Ambulance className="w-3.5 h-3.5" />
                <span>Emergency Ambulance Bay</span>
              </button>
              {onOpenAmbulanceRoute && (
                <button
                  type="button"
                  onClick={onOpenAmbulanceRoute}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-rose-400 text-xs font-bold text-slate-700 transition"
                >
                  Ambulance Dispatch Map
                </button>
              )}
              {onOpenAiScheduler && (
                <button
                  type="button"
                  onClick={onOpenAiScheduler}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-teal-400 text-xs font-bold text-slate-700 transition"
                >
                  Appointment Scheduler
                </button>
              )}
              {onOpenVirtualConsultation && (
                <button
                  type="button"
                  onClick={onOpenVirtualConsultation}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-teal-400 text-xs font-bold text-slate-700 transition"
                >
                  Video Consultation
                </button>
              )}
              {onOpenCodeBlue && (
                <button
                  type="button"
                  onClick={onOpenCodeBlue}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-rose-400 text-xs font-bold text-rose-700 transition"
                >
                  CPR Guide
                </button>
              )}
            </div>

            {activePillar === 'clinical' && (
              <button
                onClick={() => {
                  setActivePillar('operational');
                  setExpandedCardId(null);
                }}
                className="text-xs font-extrabold text-teal-700 hover:text-teal-900 flex items-center gap-1 transition"
              >
                <span>Explore Operational Products</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {activePillar === 'operational' && (
              <button
                onClick={() => {
                  setActivePillar('mobile');
                  setExpandedCardId(null);
                }}
                className="text-xs font-extrabold text-teal-700 hover:text-teal-900 flex items-center gap-1 transition"
              >
                <span>Explore Mobile Products</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {activePillar === 'mobile' && (
              <button
                onClick={() => {
                  setActivePillar('clinical');
                  setExpandedCardId(null);
                }}
                className="text-xs font-extrabold text-teal-700 hover:text-teal-900 flex items-center gap-1 transition"
              >
                <span>Explore Clinical Products</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>
      </div>

      <div data-vt-ignore="true">
        <Dock
          className="dock-portal-fixed"
          baseItemSize={42}
          magnification={58}
          panelHeight={54}
          items={[
            { icon: <LayoutGrid className="w-5 h-5 text-teal-400" />, label: 'Vitality-OS Hub', active: true, onClick: () => launch('launchpad') },
            { icon: <HeartPulse className="w-5 h-5 text-cyan-400" />, label: 'Nurse Ward', onClick: () => launch('assistant') },
            { icon: <Stethoscope className="w-5 h-5 text-indigo-400" />, label: 'Doctor MD', onClick: () => launch('doctor') },
            { icon: <FlaskConical className="w-5 h-5 text-violet-400" />, label: 'Smart Lab', onClick: () => launch('lab', 'worklist') },
            { icon: <Ambulance className="w-5 h-5 text-rose-400" />, label: 'Ambulance Bay', onClick: () => launch('receptionist', 'emergency') },
            { icon: <Pill className="w-5 h-5 text-emerald-400" />, label: 'Pharmacy', onClick: () => launch('pharmacy', 'pos') },
            { icon: <Building2 className="w-5 h-5 text-amber-400" />, label: 'Hospital Ops', onClick: () => launch('maintenance', 'beds') },
            { separator: true },
            { icon: <Smartphone className="w-5 h-5 text-teal-300" />, label: 'Vitality Care App', onClick: () => window.open('/patient-portal-app/index.html', '_blank') }
          ]}
        />
      </div>
    </div>
  );
}
