import React, { useEffect, useState } from 'react';
import {
  CheckCircle2, Sparkles, Send, ShieldAlert, Bell, Droplets, Sparkle, Clock, HeartPulse, Users
} from 'lucide-react';
import BorderGlow from '../../reactbits/BorderGlow';
import { PatientRecord } from '../../../data/patientsDatabase';
import { askValerianPatientCompanion } from '../../../services/valerianAI';
import {
  PatientAppointment,
  WardAlertRequest,
  WardTelemetryItem
} from '../../../services/hospitalApi';
import {
  PatientLang,
  PatientTheme,
  getPatientTheme,
  trFood,
  trTiming,
  tx
} from './patientI18nAndTheme';

interface MedEChatAndMedsViewProps {
  patient: PatientRecord;
  appointments?: PatientAppointment[];
  queueAheadCount?: number;
  bedsideTelemetry?: WardTelemetryItem | null;
  bedsideRequests?: WardAlertRequest[];
  language: PatientLang;
  theme: PatientTheme;
  onMarkTaken: (medId: string) => Promise<void> | void;
  onSendBedsideRequest?: (category: 'nurse_call' | 'water' | 'housekeeping') => Promise<void>;
}

export const MedEChatAndMedsView: React.FC<MedEChatAndMedsViewProps> = ({
  patient,
  appointments = [],
  queueAheadCount = 0,
  bedsideTelemetry = null,
  bedsideRequests = [],
  language,
  theme,
  onMarkTaken,
  onSendBedsideRequest
}) => {
  const th = getPatientTheme(theme);
  const [chatInput, setChatInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [takingMedId, setTakingMedId] = useState<string | null>(null);
  const [sendingBedReq, setSendingBedReq] = useState<string | null>(null);
  const [bedsideToast, setBedsideToast] = useState<string | null>(null);

  const buildWelcomeText = (lang: PatientLang, name: string) =>
    lang === 'BN'
      ? `আসসালামু আলাইকুম ${name}। আমি Med eCHAT নার্স অ্যাসিস্ট্যান্ট — আপনার ওষুধের নিয়ম, খাবার, পার্শ্বপ্রতিক্রিয়া বা অ্যালার্জি নিয়ে যেকোনো প্রশ্ন করুন।`
      : `Hello ${name}. Welcome to Med eCHAT (24/7 Trained Nurse & Care Desk). Ask about medicine timing, food rules, side effects, or prescription questions.`;

  const [messages, setMessages] = useState<{ sender: 'patient' | 'nurse'; text: string; time: string; isWelcome?: boolean }[]>([
    {
      sender: 'nurse',
      text: buildWelcomeText(language, patient.fullName),
      time: language === 'BN' ? 'লাইভ' : 'Live',
      isWelcome: true
    }
  ]);

  useEffect(() => {
    setMessages(prev =>
      prev.map(m =>
        m.isWelcome
          ? {
              ...m,
              text: buildWelcomeText(language, patient.fullName),
              time: language === 'BN' ? 'লাইভ' : 'Live'
            }
          : m
      )
    );
  }, [language, patient.mrin, patient.fullName]);

  const quickPrompts =
    language === 'BN'
      ? [
          'সকালের সব ওষুধ কি খাবারের সাথে একসাথে খেতে পারব?',
          'আমার প্রেসক্রিপশনে কোনো পার্শ্বপ্রতিক্রিয়া বা অ্যালার্জির ঝুঁকি আছে কি?',
          'সন্ধ্যার একটি ডোজ বাদ পড়লে কী করব?'
        ]
      : [
          'Can I take all morning meds together with food?',
          'Any side effects or allergy risks in my Rx?',
          'What happens if I miss an evening dose?'
        ];

  const askQuickPrompt = async (question: string) => {
    if (!question.trim() || isAsking) return;
    setChatInput('');
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages(prev => [...prev, { sender: 'patient', text: question, time: nowTime }]);

    setIsAsking(true);
    try {
      const response = await askValerianPatientCompanion(question, patient, language);
      setMessages(prev => [
        ...prev,
        {
          sender: 'nurse',
          text: response.text,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch {
      setMessages(prev => [
        ...prev,
        {
          sender: 'nurse',
          text:
            language === 'BN'
              ? 'আপনার চিকিৎসকের নির্দেশনা অনুযায়ী খাবার ও সময়ের নিয়ম মেনে ওষুধ খান। কোনো অ্যালার্জি বা শ্বাসকষ্ট হলে জরুরি বিভাগে যোগাযোগ করুন।'
              : 'Follow your active prescription meal timings carefully. If you notice rash, dizziness, or breathing difficulty, contact your physician or tap SOS 999.',
          time: tx(language, 'Just now', 'এইমাত্র')
        }
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  const handleTapTaken = async (medId: string) => {
    if (takingMedId) return;
    setTakingMedId(medId);
    try {
      await onMarkTaken(medId);
    } finally {
      setTakingMedId(null);
    }
  };

  const handleBedsideTap = async (cat: 'nurse_call' | 'water' | 'housekeeping') => {
    if (!onSendBedsideRequest || sendingBedReq) return;
    setSendingBedReq(cat);
    try {
      await onSendBedsideRequest(cat);
      const label =
        cat === 'nurse_call'
          ? tx(language, 'Nurse assistance notified', 'নার্সকে জানানো হয়েছে')
          : cat === 'water'
            ? tx(language, 'Drinking water request sent', 'পানির অনুরোধ পাঠানো হয়েছে')
            : tx(language, 'Room cleaning request sent', 'রুম পরিষ্কারের অনুরোধ পাঠানো হয়েছে');
      setBedsideToast(`✓ ${label}`);
      setTimeout(() => setBedsideToast(null), 3500);
    } finally {
      setSendingBedReq(null);
    }
  };

  const nextAppt = appointments.find(a => a.status === 'confirmed' || a.status === 'in_progress');
  const displayQueueCount = nextAppt ? Math.max(1, queueAheadCount) : patient.isToday ? 2 : 0;

  return (
    <div className="space-y-4 sm:space-y-5 w-full min-w-0">
      {/* Live Queue Tracker & Smart Bedside Mode Strip */}
      {(displayQueueCount > 0 || bedsideTelemetry) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full min-w-0">
          {/* Live Appointment Queue Tracker */}
          {displayQueueCount > 0 && (
            <BorderGlow
              backgroundColor={th.cardBgHex}
              glowColor="195 80 50"
              borderRadius={20}
              glowIntensity={th.glowIntensity}
              className={`${bedsideTelemetry ? 'lg:col-span-5' : 'lg:col-span-12'} p-4 border ${th.border} min-w-0`}
            >
              <div className="flex items-center justify-between gap-3 w-full min-w-0">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-500 shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-500 truncate">
                        {tx(language, 'Live OPD Queue Tracker', 'লাইভ সিরিয়াল ট্র্যাকার')}
                      </span>
                    </div>
                    <div className={`text-sm font-black mt-0.5 truncate ${th.textPrimary}`}>
                      {tx(
                        language,
                        `${displayQueueCount} patients ahead of you`,
                        `আপনার সামনে ${displayQueueCount} জন রোগী আছেন`
                      )}
                    </div>
                    <p className={`text-[11px] truncate ${th.textMuted}`}>
                      {nextAppt
                        ? `${nextAppt.doctorName} • ${nextAppt.timeSlot}`
                        : `${patient.activePrescription.doctorName} • ${patient.appointmentTime}`}
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-500 border border-sky-500/30 text-xs font-extrabold shrink-0 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  ~{displayQueueCount * 7}m
                </span>
              </div>
            </BorderGlow>
          )}

          {/* Smart Bedside Mode (Inpatient Tablet Remote) */}
          {bedsideTelemetry && (
            <BorderGlow
              backgroundColor={th.cardBgHex}
              glowColor={bedsideTelemetry.riskLevel === 'critical' ? '350 85 52' : '160 80 48'}
              borderRadius={20}
              glowIntensity={th.glowIntensity}
              className={`${displayQueueCount > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} p-4 border ${
                bedsideTelemetry.riskLevel === 'critical' ? 'border-rose-500/70' : th.border
              } space-y-3`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      bedsideTelemetry.riskLevel === 'critical'
                        ? 'bg-rose-500/20 text-rose-500 animate-pulse'
                        : 'bg-emerald-500/15 text-emerald-500'
                    }`}
                  >
                    <HeartPulse className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-black ${th.textPrimary}`}>
                        {tx(
                          language,
                          `Smart Bedside Mode • ${bedsideTelemetry.bedCode} (${bedsideTelemetry.wardName})`,
                          `স্মার্ট বেডসাইড • ${bedsideTelemetry.bedCode} (${bedsideTelemetry.wardName})`
                        )}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          bedsideTelemetry.riskLevel === 'critical'
                            ? 'bg-rose-500/20 text-rose-500'
                            : bedsideTelemetry.riskLevel === 'watch'
                              ? 'bg-amber-500/20 text-amber-500'
                              : 'bg-emerald-500/20 text-emerald-500'
                        }`}
                      >
                        NEWS2: {bedsideTelemetry.news2Score}
                      </span>
                    </div>
                    <div className={`text-[11px] font-mono ${th.textMuted}`}>
                      HR {bedsideTelemetry.heartRate} bpm • SpO2 {bedsideTelemetry.spo2}% • {bedsideTelemetry.tempF}°F
                    </div>
                  </div>
                </div>

                {bedsideToast && (
                  <span className="text-[11px] font-bold text-emerald-500 bg-emerald-500/15 px-2.5 py-1 rounded-lg">
                    {bedsideToast}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={Boolean(sendingBedReq)}
                  onClick={() => handleBedsideTap('nurse_call')}
                  className="min-h-[44px] px-2 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] flex flex-col sm:flex-row items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-50"
                >
                  <Bell className="w-3.5 h-3.5 shrink-0" />
                  <span>{tx(language, 'Nurse Help', 'নার্স ডাকুন')}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(sendingBedReq)}
                  onClick={() => handleBedsideTap('water')}
                  className="min-h-[44px] px-2 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] flex flex-col sm:flex-row items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-50"
                >
                  <Droplets className="w-3.5 h-3.5 shrink-0" />
                  <span>{tx(language, 'Water', 'পানি দিন')}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(sendingBedReq)}
                  onClick={() => handleBedsideTap('housekeeping')}
                  className={`min-h-[44px] px-2 py-2 rounded-xl border font-bold text-[11px] flex flex-col sm:flex-row items-center justify-center gap-1.5 transition disabled:opacity-50 ${th.pillIdle}`}
                >
                  <Sparkle className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                  <span>{tx(language, 'Clean Room', 'রুম পরিষ্কার')}</span>
                </button>
              </div>

              {bedsideRequests.length > 0 && (
                <div className={`pt-2 border-t ${th.border} flex flex-wrap gap-1.5 text-[10px]`}>
                  {bedsideRequests.slice(0, 3).map(req => (
                    <span
                      key={req.id}
                      className={`px-2 py-0.5 rounded-lg border font-semibold ${
                        req.status === 'resolved'
                          ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                      }`}
                    >
                      {req.note} •{' '}
                      {req.status === 'resolved'
                        ? tx(language, `Resolved (${req.responseSeconds ?? 1}s)`, `সম্পন্ন (${req.responseSeconds ?? 1} সে.)`)
                        : tx(language, 'Pending', 'অপেক্ষমাণ')}
                    </span>
                  ))}
                </div>
              )}
            </BorderGlow>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Daily Dose Schedule */}
        <BorderGlow
          backgroundColor={th.cardBgHex}
          glowColor="165 80 48"
          borderRadius={22}
          glowIntensity={th.glowIntensity}
          className={`lg:col-span-7 p-4 sm:p-5 space-y-4 border ${th.border}`}
        >
          <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${th.border}`}>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-500">
                {tx(
                  language,
                  `From Doctor Chamber (${patient.activePrescription.prescriptionId})`,
                  `ডাক্তারের প্রেসক্রিপশন (${patient.activePrescription.prescriptionId})`
                )}
              </span>
              <h3 className={`text-base font-extrabold mt-0.5 ${th.textPrimary}`}>
                {tx(language, "Today's Medication Schedule", 'আজকের ওষুধের সময়সূচী')}
              </h3>
              <p className={`text-[11px] ${th.textMuted}`}>
                {tx(language, 'Diagnosis', 'রোগ নির্ণয়')}: {patient.activePrescription.diagnosis} • {patient.activePrescription.doctorName}
              </p>
            </div>
            {patient.knownDrugAllergies.length > 0 && (
              <span className="px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-500 text-[10px] font-bold flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {tx(language, 'Allergies', 'অ্যালার্জি')}: {patient.knownDrugAllergies.join(', ')}
                </span>
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            {patient.activePrescription.medicines.length === 0 ? (
              <div className={`p-5 rounded-2xl border text-center text-xs ${th.subCardBg} ${th.textMuted}`}>
                {tx(language, 'No active medicines scheduled today.', 'আজকের জন্য কোনো সক্রিয় ওষুধ নির্ধারিত নেই।')}
              </div>
            ) : (
              patient.activePrescription.medicines.map(med => (
                <div
                  key={med.id}
                  className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${th.subCardBg}`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="text-2xl shrink-0">{med.organIcon}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-sm font-extrabold ${th.textPrimary}`}>{med.medicineName}</span>
                        <span className={`px-2 py-0.5 rounded bg-teal-500/15 text-[10px] font-semibold border border-teal-500/30 ${th.isDark ? 'text-teal-300' : 'text-teal-700'}`}>
                          {med.organName}
                        </span>
                      </div>
                      <div className={`text-xs mt-0.5 ${th.textSecondary}`}>
                        {med.dosage} • {trTiming(language, med.timing)} ({med.exactTime}) •{' '}
                        <span className="text-amber-500 font-semibold">{trFood(language, med.foodRelation)}</span>
                      </div>
                      <p className={`text-[11px] mt-1 leading-relaxed ${th.textMuted}`}>{med.whyGivenForPatient}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTapTaken(med.id)}
                    disabled={Boolean(med.takenToday) || takingMedId === med.id}
                    className={`w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl text-xs font-black shrink-0 flex items-center justify-center gap-1.5 transition ${
                      med.takenToday
                        ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/40'
                        : 'bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-sm'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {med.takenToday
                        ? tx(language, `Taken (${med.takenTime})`, `খাওয়া হয়েছে (${med.takenTime})`)
                        : takingMedId === med.id
                          ? tx(language, 'Saving...', 'সংরক্ষণ হচ্ছে...')
                          : tx(language, 'Mark Taken', 'খেয়েছি')}
                    </span>
                  </button>
                </div>
              ))
            )}
          </div>
        </BorderGlow>

        {/* Med eCHAT (24/7 Trained Nurse Care Chat) */}
        <BorderGlow
          backgroundColor={th.cardBgHex}
          glowColor="205 80 52"
          borderRadius={22}
          glowIntensity={th.glowIntensity}
          className={`lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between border ${th.border}`}
        >
          <div>
            <div className={`flex items-center justify-between pb-3 border-b ${th.border}`}>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-cyan-500 shrink-0" />
                <div>
                  <h3 className={`text-sm font-extrabold ${th.textPrimary}`}>
                    {tx(language, 'Med eCHAT (Care Desk)', 'মেড ই-চ্যাট (স্বাস্থ্য পরামর্শ)')}
                  </h3>
                  <p className={`text-[10px] ${th.textMuted}`}>
                    {tx(language, 'Doses, food timings, side effects & allergies', 'ডোজ, খাবারের নিয়ম, পার্শ্বপ্রতিক্রিয়া ও অ্যালার্জি')}
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-bold">
                {tx(language, '24/7 Live', '২৪/৭ সক্রিয়')}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {quickPrompts.map(chip => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => askQuickPrompt(chip)}
                  className={`px-2.5 py-1.5 rounded-full border text-[11px] font-semibold text-left ${th.isDark ? 'text-cyan-300' : 'text-teal-700'} ${th.subCardBg}`}
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="mt-3 space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl text-xs border ${
                    m.sender === 'patient'
                      ? 'bg-teal-500/15 border-teal-500/35 ml-4 sm:ml-8'
                      : `${th.subCardBg} mr-2 sm:mr-4`
                  }`}
                >
                  <div className={`text-[10px] font-bold mb-0.5 ${th.textMuted}`}>
                    {m.sender === 'patient' ? patient.fullName : tx(language, 'Med eCHAT Nurse', 'মেড ই-চ্যাট নার্স')} • {m.time}
                  </div>
                  <p className={`leading-relaxed whitespace-pre-line ${th.textPrimary}`}>{m.text}</p>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              askQuickPrompt(chatInput);
            }}
              className={`mt-3 pt-3 border-t ${th.border} flex gap-2 w-full min-w-0`}
          >
            <input
              type="text"
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              placeholder={tx(language, 'Ask about doses, food, allergies...', 'ওষুধ বা পার্শ্বপ্রতিক্রিয়া নিয়ে প্রশ্ন লিখুন...')}
              className={`flex-1 min-w-0 w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`}
            />
            <button
              type="submit"
              disabled={isAsking}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs flex items-center gap-1.5 disabled:opacity-50 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isAsking ? '...' : tx(language, 'Ask', 'জিজ্ঞাসা')}</span>
            </button>
          </form>
        </BorderGlow>
      </div>
    </div>
  );
};
