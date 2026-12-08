import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, Stethoscope, Video, Building2, Calendar,
  CheckCircle2, Send, Star, MessageSquare, X
} from 'lucide-react';
import BorderGlow from '../../reactbits/BorderGlow';
import {
  HOSPITAL_SPECIALTIES,
  SPECIALIST_DOCTORS,
  DirectoryDoctor
} from '../../../data/specialtiesCatalog';
import {
  PatientAppointment,
  PatientDependent,
  PatientMembership
} from '../../../services/hospitalApi';
import { PatientRecord } from '../../../data/patientsDatabase';
import {
  PatientLang,
  PatientTheme,
  getPatientTheme,
  trCategory,
  trSpecialty,
  trStatus,
  tx
} from './patientI18nAndTheme';

interface AppointmentsAndDoctorsViewProps {
  patient: PatientRecord;
  dependents: PatientDependent[];
  membership: PatientMembership;
  appointments: PatientAppointment[];
  language: PatientLang;
  theme: PatientTheme;
  onBookAppointment: (appt: PatientAppointment, savingsDelta: number) => Promise<void>;
  onUpdateAppointmentStatus: (id: string, status: PatientAppointment['status']) => Promise<void>;
}

export const AppointmentsAndDoctorsView: React.FC<AppointmentsAndDoctorsViewProps> = ({
  patient,
  dependents,
  membership,
  appointments,
  language,
  theme,
  onBookAppointment,
  onUpdateAppointmentStatus
}) => {
  const th = getPatientTheme(theme);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('All');
  const [modeFilter, setModeFilter] = useState<'all' | 'in_hospital' | 'video'>('all');
  const [sameDayOnly, setSameDayOnly] = useState(false);

  const [bookingDoctor, setBookingDoctor] = useState<DirectoryDoctor | null>(null);
  const [bookingMode, setBookingMode] = useState<'in_hospital' | 'video'>('in_hospital');
  const [bookingDate, setBookingDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [bookingSlot, setBookingSlot] = useState<string>('10:00 AM');
  const [bookingFor, setBookingFor] = useState<string>(patient.fullName);
  const [bookingReason, setBookingReason] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('bKash');
  const [payNow, setPayNow] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingToast, setBookingToast] = useState<string | null>(null);

  const buildBotIntro = (lang: PatientLang) =>
    lang === 'BN'
      ? 'আপনার সমস্যা বা বিভাগ লিখুন (যেমন: "হৃদরোগ ভিডিও পরামর্শ আজ", "চর্মরোগ আগামীকাল", "Dr. Marcus") — আমি উপযুক্ত বিশেষজ্ঞ ও সময় খুঁজে দেব।'
      : 'Describe your symptom or specialty (e.g., "Chest pain video consult today", "Skin rash tomorrow", "Dr. Marcus") and I will match the doctor & slot.';

  const [chatInput, setChatInput] = useState('');
  const [chatReplies, setChatReplies] = useState<
    { role: 'user' | 'bot'; text: string; isIntro?: boolean; suggestedDoctor?: DirectoryDoctor; suggestedMode?: 'in_hospital' | 'video'; suggestedDate?: string; suggestedSlot?: string }[]
  >([{ role: 'bot', text: buildBotIntro(language), isIntro: true }]);

  useEffect(() => {
    setChatReplies(prev =>
      prev.map(m => (m.isIntro ? { ...m, text: buildBotIntro(language) } : m))
    );
  }, [language]);

  useEffect(() => {
    setBookingFor(patient.fullName);
  }, [patient.fullName]);

  const [activeVideoAppt, setActiveVideoAppt] = useState<PatientAppointment | null>(null);
  const isMember = membership?.enrolled;

  const categories = ['All', 'Heart & Vascular', 'Surgery & Oncology', 'Brain & Spine', 'Medicine & Organs', 'Women & Child', 'Specialized Care'];

  const matchingSpecialties = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return HOSPITAL_SPECIALTIES.filter(sp => {
      const catMatch = selectedCategory === 'All' || sp.category === selectedCategory;
      const textMatch =
        !q ||
        sp.name.toLowerCase().includes(q) ||
        sp.category.toLowerCase().includes(q) ||
        sp.symptoms.some(s => s.toLowerCase().includes(q));
      return catMatch && textMatch;
    });
  }, [searchQuery, selectedCategory]);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return SPECIALIST_DOCTORS.filter(doc => {
      const specObj = HOSPITAL_SPECIALTIES.find(s => s.name === doc.specialty);
      const catOk = selectedCategory === 'All' || specObj?.category === selectedCategory;
      const specOk = selectedSpecialty === 'All' || doc.specialty === selectedSpecialty;
      const modeOk = modeFilter === 'all' || (modeFilter === 'video' ? doc.supportsVideo : true);
      const dayOk = !sameDayOnly || doc.sameDayAvailable;
      const queryOk =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        (specObj?.symptoms.some(s => s.toLowerCase().includes(q)) ?? false);
      return catOk && specOk && modeOk && dayOk && queryOk;
    });
  }, [searchQuery, selectedCategory, selectedSpecialty, modeFilter, sameDayOnly]);

  const handleOpenBooking = (doc: DirectoryDoctor, preferredMode: 'in_hospital' | 'video' = 'in_hospital') => {
    setBookingDoctor(doc);
    setBookingMode(preferredMode);
    setBookingSlot(doc.slots[0] || '10:00 AM');
    setBookingDate(new Date().toISOString().split('T')[0]);
    setBookingFor(patient.fullName);
    setBookingReason('');
  };

  const confirmBooking = async (
    doc: DirectoryDoctor,
    mode: 'in_hospital' | 'video',
    dateStr: string,
    slot: string,
    forName: string,
    reason: string
  ) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const mrp = mode === 'video' ? doc.videoFeeBDT : doc.hospitalFeeBDT;
      const fee = isMember
        ? mode === 'video'
          ? doc.memberVideoFeeBDT
          : doc.memberHospitalFeeBDT
        : mrp;
      const savings = isMember ? mrp - fee : 0;

      const appt: PatientAppointment = {
        id: `APT-${Date.now().toString().slice(-5)}`,
        patientMrin: patient.mrin,
        bookedForName: forName,
        doctorName: `${doc.name} (${doc.specialty})`,
        specialty: doc.specialty,
        chamberRoom: mode === 'video' ? 'Virtual Tele-Suite' : doc.chamberRoom,
        consultationMode: mode,
        appointmentDate: dateStr,
        timeSlot: slot,
        reason: reason || `${doc.specialty} consultation`,
        status: 'confirmed',
        feeBDT: fee,
        mrpBDT: mrp,
        paid: payNow,
        paymentMethod: payNow ? paymentMethod : 'Pay at Hospital',
        meetingLink: mode === 'video' ? `vitality-telemed://${doc.id}-${Date.now().toString().slice(-4)}` : undefined,
        category: 'consultation',
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      await onBookAppointment(appt, payNow ? savings : 0);
      setBookingDoctor(null);
      setBookingToast(
        tx(
          language,
          `✓ Appointment confirmed with ${doc.name} on ${dateStr} at ${slot}.`,
          `✓ ${dateStr} তারিখ ${slot} সময়ে ${doc.name}-এর সাথে অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে।`
        )
      );
      setTimeout(() => setBookingToast(null), 4500);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChatBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = chatInput.trim();
    if (!raw) return;
    const lower = raw.toLowerCase();

    const matchedSpec = HOSPITAL_SPECIALTIES.find(
      s => lower.includes(s.name.toLowerCase()) || s.symptoms.some(sym => lower.includes(sym))
    );
    const matchedDoc =
      SPECIALIST_DOCTORS.find(d => lower.includes(d.name.toLowerCase().replace('dr. ', ''))) ||
      (matchedSpec ? SPECIALIST_DOCTORS.find(d => d.specialty === matchedSpec.name) : undefined) ||
      SPECIALIST_DOCTORS[8];

    const isVideo = lower.includes('video') || lower.includes('online') || lower.includes('home') || lower.includes('ভিডিও');
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];
    const targetDate = lower.includes('tomorrow') || lower.includes('আগামীকাল') ? tomorrow : today;
    const targetSlot = matchedDoc.slots[0] || '10:30 AM';

    setChatReplies(prev => [
      ...prev,
      { role: 'user', text: raw },
      {
        role: 'bot',
        text:
          language === 'BN'
            ? `পাওয়া গেছে: ${matchedDoc.name} (${trSpecialty(language, matchedDoc.specialty)}) — ${isVideo ? 'ভিডিও পরামর্শ' : matchedDoc.chamberRoom}, তারিখ ${targetDate} (${targetSlot})। নিশ্চিত করতে নিচের বোতামে ট্যাপ করুন।`
            : `Matched ${matchedDoc.name} (${matchedDoc.specialty}) — ${isVideo ? 'Video Consult' : matchedDoc.chamberRoom} on ${targetDate} at ${targetSlot}. Tap below to confirm.`,
        suggestedDoctor: matchedDoc,
        suggestedMode: isVideo ? 'video' : 'in_hospital',
        suggestedDate: targetDate,
        suggestedSlot: targetSlot
      }
    ]);
    setChatInput('');
  };

  return (
    <div className="space-y-5">
      {bookingToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 shadow-lg">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{bookingToast}</span>
        </div>
      )}

      {/* Quick-Action Chat Booking & Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <BorderGlow
          backgroundColor={th.cardBgHex}
          glowColor="170 80 48"
          borderRadius={20}
          glowIntensity={th.glowIntensity}
          className={`lg:col-span-6 p-4 sm:p-5 border ${th.border}`}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-teal-500" />
              <h3 className={`text-sm font-extrabold ${th.textPrimary}`}>
                {tx(language, 'Quick-Action Chat Booking', 'চ্যাটের মাধ্যমে দ্রুত বুকিং')}
              </h3>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-500/15 text-teal-500 border border-teal-500/30">
              {tx(language, `${HOSPITAL_SPECIALTIES.length} Specialties`, `${HOSPITAL_SPECIALTIES.length}টি বিভাগ`)}
            </span>
          </div>

          <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1 mb-3">
            {chatReplies.map((msg, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl text-xs border ${
                  msg.role === 'user'
                    ? 'bg-teal-500/15 border-teal-500/35 ml-4 sm:ml-8'
                    : `${th.subCardBg} mr-2 sm:mr-4`
                }`}
              >
                <p className={th.textPrimary}>{msg.text}</p>
                {msg.suggestedDoctor && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      confirmBooking(
                        msg.suggestedDoctor!,
                        msg.suggestedMode || 'in_hospital',
                        msg.suggestedDate || new Date().toISOString().split('T')[0],
                        msg.suggestedSlot || '10:00 AM',
                        patient.fullName,
                        'Booked via Quick-Action Chat'
                      )
                    }
                    className="mt-2 min-h-[38px] px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-[11px] flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {tx(
                        language,
                        `Confirm ${msg.suggestedDoctor.name} (${msg.suggestedMode === 'video' ? 'Video' : 'Hospital'})`,
                        `${msg.suggestedDoctor.name} (${msg.suggestedMode === 'video' ? 'ভিডিও' : 'হাসপাতাল'}) নিশ্চিত করুন`
                      )}
                    </span>
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleChatBookingSubmit} className="flex gap-2 w-full min-w-0">
            <input
              type="text"
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              placeholder={tx(language, 'Try: "Cardiology video tomorrow" or "Skin rash"', 'লিখুন: "Cardiology video" বা "Skin rash"')}
              className={`flex-1 min-w-0 w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`}
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{tx(language, 'Find', 'খুঁজুন')}</span>
            </button>
          </form>
        </BorderGlow>

        {/* Upcoming Appointments */}
        <BorderGlow
          backgroundColor={th.cardBgHex}
          glowColor="210 75 50"
          borderRadius={20}
          glowIntensity={th.glowIntensity}
          className={`lg:col-span-6 p-4 sm:p-5 border ${th.border}`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sky-500" />
              <h3 className={`text-sm font-extrabold ${th.textPrimary}`}>
                {tx(language, `Upcoming Appointments (${appointments.length})`, `নির্ধারিত অ্যাপয়েন্টমেন্ট (${appointments.length})`)}
              </h3>
            </div>
            <span className="text-[10px] font-semibold text-emerald-500">
              {tx(language, 'Saved to your account', 'আপনার অ্যাকাউন্টে সংরক্ষিত')}
            </span>
          </div>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {appointments.length === 0 ? (
              <div className={`p-5 rounded-xl border text-xs text-center ${th.subCardBg} ${th.textMuted}`}>
                {tx(
                  language,
                  'No appointments scheduled yet. Pick any doctor below for an in-hospital or video visit.',
                  'এখনো কোনো অ্যাপয়েন্টমেন্ট নেই। নিচের তালিকা থেকে ডাক্তার ও সময় বেছে নিন।'
                )}
              </div>
            ) : (
              appointments.map(apt => (
                <div
                  key={apt.id}
                  className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${th.subCardBg}`}
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs font-extrabold ${th.textPrimary}`}>{apt.doctorName}</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                          apt.consultationMode === 'video'
                            ? 'bg-indigo-500/20 text-indigo-500 border border-indigo-500/30'
                            : `bg-teal-500/20 border border-teal-500/30 ${th.isDark ? 'text-teal-300' : 'text-teal-700'}`
                        }`}
                      >
                        {apt.consultationMode === 'video'
                          ? tx(language, 'Video Consult', 'ভিডিও পরামর্শ')
                          : apt.chamberRoom}
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${th.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200 text-slate-700'}`}>
                        {trStatus(language, apt.status)}
                      </span>
                    </div>
                    <div className={`text-[11px] mt-0.5 font-mono ${th.textMuted}`}>
                      {tx(language, 'For', 'রোগী')}: {apt.bookedForName} • {apt.appointmentDate} @ {apt.timeSlot} • ৳{apt.feeBDT} (
                      {apt.paid ? tx(language, 'Paid', 'পরিশোধিত') : tx(language, 'Due', 'বকেয়া')})
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {apt.consultationMode === 'video' && apt.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateAppointmentStatus(apt.id, 'in_progress');
                          setActiveVideoAppt(apt);
                        }}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1"
                      >
                        <Video className="w-3 h-3" />
                        <span>{tx(language, 'Join Video', 'ভিডিও কল')}</span>
                      </button>
                    )}
                    {apt.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => onUpdateAppointmentStatus(apt.id, 'cancelled')}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold border ${th.pillIdle}`}
                      >
                        {tx(language, 'Cancel', 'বাতিল')}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </BorderGlow>
      </div>

      {/* Specialist Filter Bar */}
      <div className={`p-4 rounded-2xl border space-y-3 ${th.subCardBg}`}>
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className={`w-4 h-4 ${th.textMuted} absolute left-3.5 top-3.5`} />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={tx(
                language,
                'Search specialties, doctors, or symptoms (e.g., Cardiology, Rash, Chest Pain)...',
                'বিভাগ, ডাক্তার বা লক্ষণ খুঁজুন (যেমন: হৃদরোগ, জ্বর, চর্মরোগ)...'
              )}
              className={`w-full min-h-[44px] pl-10 pr-3 py-2.5 rounded-xl border text-sm ${th.inputBg}`}
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setModeFilter(m => (m === 'all' ? 'video' : m === 'video' ? 'in_hospital' : 'all'))}
              className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-bold ${th.pillIdle}`}
            >
              {tx(language, 'Mode', 'ধরন')}:{' '}
              {modeFilter === 'all'
                ? tx(language, 'All Consults', 'সব ধরনের')
                : modeFilter === 'video'
                  ? tx(language, 'Video Only', 'শুধু ভিডিও')
                  : tx(language, 'Hospital Visit', 'হাসপাতালে সাক্ষাৎ')}
            </button>

            <button
              type="button"
              onClick={() => setSameDayOnly(s => !s)}
              className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-bold transition ${
                sameDayOnly ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500' : th.pillIdle
              }`}
            >
              {tx(language, 'Same-Day Open', 'আজকের স্লট')}
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setSelectedSpecialty('All');
              }}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 border transition ${
                selectedCategory === cat ? th.pillActive : th.pillIdle
              }`}
            >
              {trCategory(language, cat)}
            </button>
          ))}
        </div>

        {/* Specialty Chips */}
        <div className="flex items-center gap-1.5 flex-wrap max-h-28 overflow-y-auto pt-1">
          <button
            type="button"
            onClick={() => setSelectedSpecialty('All')}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
              selectedSpecialty === 'All' ? 'bg-sky-500/20 text-sky-500 border-sky-500' : th.pillIdle
            }`}
          >
            {tx(language, `All (${HOSPITAL_SPECIALTIES.length})`, `সব বিভাগ (${HOSPITAL_SPECIALTIES.length})`)}
          </button>
          {matchingSpecialties.map(sp => (
            <button
              key={sp.id}
              type="button"
              onClick={() => setSelectedSpecialty(sp.name === selectedSpecialty ? 'All' : sp.name)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition ${
                selectedSpecialty === sp.name ? 'bg-teal-500/20 text-teal-500 border-teal-500' : th.pillIdle
              }`}
            >
              {trSpecialty(language, sp.name)}
            </button>
          ))}
        </div>
      </div>

      {/* Doctor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDoctors.map(doc => {
          const hospitalFee = isMember ? doc.memberHospitalFeeBDT : doc.hospitalFeeBDT;
          const videoFee = isMember ? doc.memberVideoFeeBDT : doc.videoFeeBDT;
          return (
            <BorderGlow
              key={doc.id}
              backgroundColor={th.cardBgHex}
              glowColor="170 75 45"
              borderRadius={18}
              glowIntensity={th.glowIntensity}
              className={`p-4 flex flex-col justify-between border ${th.border}`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-500">
                      {trSpecialty(language, doc.specialty)}
                    </span>
                    <h4 className={`text-sm font-extrabold mt-0.5 ${th.textPrimary}`}>{doc.name}</h4>
                    <p className={`text-[11px] ${th.textMuted}`}>{doc.qualification}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-500 text-[10px] font-bold flex items-center gap-1 shrink-0">
                    <Star className="w-3 h-3 fill-amber-500" />
                    {doc.rating}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px]">
                  <span className={`px-2 py-0.5 rounded border ${th.subCardBg} ${th.textSecondary}`}>
                    {doc.experienceYears} {tx(language, 'yrs exp', 'বছরের অভিজ্ঞতা')}
                  </span>
                  <span className={`px-2 py-0.5 rounded border ${th.subCardBg} ${th.textSecondary}`}>
                    {doc.chamberRoom}
                  </span>
                  {doc.sameDayAvailable && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 font-bold">
                      {tx(language, 'Same-Day', 'আজই খোলা')}
                    </span>
                  )}
                </div>

                <div className={`mt-3 p-2.5 rounded-xl border text-[11px] space-y-1 ${th.subCardBg}`}>
                  <div className="flex items-center justify-between">
                    <span className={th.textMuted}>{tx(language, 'In-Hospital Visit:', 'হাসপাতাল সাক্ষাৎ:')}</span>
                    <span className={`font-mono font-bold ${th.textPrimary}`}>
                      ৳{hospitalFee}{' '}
                      {isMember && <span className={`line-through text-[10px] ${th.textMuted}`}>৳{doc.hospitalFeeBDT}</span>}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={th.textMuted}>{tx(language, 'Video Consult:', 'ভিডিও পরামর্শ:')}</span>
                    <span className="font-mono font-bold text-indigo-500">
                      ৳{videoFee}{' '}
                      {isMember && <span className={`line-through text-[10px] ${th.textMuted}`}>৳{doc.videoFeeBDT}</span>}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenBooking(doc, 'in_hospital')}
                  className="min-h-[40px] py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center justify-center gap-1 transition"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{tx(language, 'Hospital', 'হাসপাতাল')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenBooking(doc, 'video')}
                  className="min-h-[40px] py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1 transition"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>{tx(language, 'Video', 'ভিডিও')}</span>
                </button>
              </div>
            </BorderGlow>
          );
        })}
      </div>

      {/* Mobile-Safe Flexible Booking Modal */}
      {bookingDoctor && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className={`border rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto ${th.modalBg}`}>
            <div className={`flex items-center justify-between border-b pb-3 ${th.border}`}>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-500">
                  {trSpecialty(language, bookingDoctor.specialty)}
                </span>
                <h3 className={`text-lg font-extrabold ${th.textPrimary}`}>{bookingDoctor.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setBookingDoctor(null)}
                className={`p-2 rounded-xl border ${th.pillIdle}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBookingMode('in_hospital')}
                className={`min-h-[44px] p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${
                  bookingMode === 'in_hospital' ? 'bg-teal-600 text-white border-teal-400' : th.pillIdle
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>{tx(language, `Hospital (${bookingDoctor.chamberRoom})`, `হাসপাতাল (${bookingDoctor.chamberRoom})`)}</span>
              </button>
              <button
                type="button"
                onClick={() => setBookingMode('video')}
                className={`min-h-[44px] p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${
                  bookingMode === 'video' ? 'bg-indigo-600 text-white border-indigo-400' : th.pillIdle
                }`}
              >
                <Video className="w-4 h-4" />
                <span>{tx(language, 'Remote Video Consult', 'ভিডিও পরামর্শ')}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className={`block font-bold mb-1 ${th.textMuted}`}>
                  {tx(language, 'Consultation Date', 'পরামর্শের তারিখ')}
                </label>
                <input
                  type="date"
                  value={bookingDate}
                  onChange={e => setBookingDate(e.target.value)}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`}
                />
              </div>
              <div>
                <label className={`block font-bold mb-1 ${th.textMuted}`}>
                  {tx(language, 'Book For', 'কার জন্য বুকিং')}
                </label>
                <select
                  value={bookingFor}
                  onChange={e => setBookingFor(e.target.value)}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`}
                >
                  <option value={patient.fullName}>
                    {patient.fullName} ({tx(language, 'Self', 'নিজে')})
                  </option>
                  {dependents.map(d => (
                    <option key={d.id} value={d.fullName}>
                      {d.fullName} ({trCategory(language, d.relation)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={`block text-xs font-bold mb-1.5 ${th.textMuted}`}>
                {tx(language, 'Available Time Slots', 'উপলব্ধ সময়সূচী')}
              </label>
              <div className="flex flex-wrap gap-2">
                {bookingDoctor.slots.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setBookingSlot(s)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border ${
                      bookingSlot === s ? th.pillActive : th.pillIdle
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={`block text-xs font-bold mb-1 ${th.textMuted}`}>
                {tx(language, 'Reason / Symptoms', 'সমস্যা বা লক্ষণ')}
              </label>
              <input
                type="text"
                value={bookingReason}
                onChange={e => setBookingReason(e.target.value)}
                placeholder={tx(language, 'Brief symptom note for the doctor...', 'ডাক্তারের জন্য সংক্ষিপ্ত বিবরণ লিখুন...')}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`}
              />
            </div>

            <div className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${th.subCardBg}`}>
              <label className={`flex items-center gap-2 font-semibold cursor-pointer ${th.textSecondary}`}>
                <input type="checkbox" checked={payNow} onChange={e => setPayNow(e.target.checked)} />
                <span>{tx(language, 'Pay Online Now (Skip Queue)', 'অনলাইনে পরিশোধ করুন (লাইন ছাড়াই)')}</span>
              </label>
              {payNow && (
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value)}
                  className={`px-2.5 py-1.5 rounded-lg border font-bold ${th.inputBg}`}
                >
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="UPI AutoPay">UPI / Instant</option>
                  <option value="Card">{tx(language, 'Card', 'কার্ড')}</option>
                </select>
              )}
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => confirmBooking(bookingDoctor, bookingMode, bookingDate, bookingSlot, bookingFor, bookingReason)}
              className="w-full min-h-[48px] py-3 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {tx(language, 'Confirm Booking', 'বুকিং নিশ্চিত করুন')} — ৳
                {bookingMode === 'video'
                  ? isMember
                    ? bookingDoctor.memberVideoFeeBDT
                    : bookingDoctor.videoFeeBDT
                  : isMember
                    ? bookingDoctor.memberHospitalFeeBDT
                    : bookingDoctor.hospitalFeeBDT}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Video Call Modal */}
      {activeVideoAppt && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className={`border rounded-3xl max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90dvh] overflow-y-auto ${th.modalBg}`}>
            <div className={`flex items-center justify-between border-b pb-3 ${th.border}`}>
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <div>
                  <h3 className={`text-base font-extrabold ${th.textPrimary}`}>
                    {tx(language, 'Video Consultation Room', 'ভিডিও পরামর্শ কক্ষ')}
                  </h3>
                  <p className="text-[11px] text-indigo-400 font-mono">
                    {activeVideoAppt.doctorName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideoAppt(null)}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                {tx(language, 'Leave Call', 'কল শেষ করুন')}
              </button>
            </div>

            <div className={`aspect-video rounded-2xl border flex flex-col items-center justify-center p-6 text-center space-y-3 ${th.subCardBg}`}>
              <div className="w-16 h-16 rounded-full bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-500">
                <Stethoscope className="w-8 h-8" />
              </div>
              <div className={`text-sm font-bold ${th.textPrimary}`}>
                {tx(language, 'Connected to Doctor Video Room', 'ডাক্তারের ভিডিও কক্ষে সংযুক্ত')}
              </div>
              <p className={`text-xs max-w-md ${th.textMuted}`}>
                {tx(
                  language,
                  `Shared vitals (BP ${patient.vitals.bloodPressure}, SpO2 ${patient.vitals.spO2}%) and pre-visit uploaded reports are ready for ${activeVideoAppt.doctorName}.`,
                  `আপনার ভাইটালস (BP ${patient.vitals.bloodPressure}, SpO2 ${patient.vitals.spO2}%) ও আপলোড করা রিপোর্ট ${activeVideoAppt.doctorName} দেখতে পাচ্ছেন।`
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  onUpdateAppointmentStatus(activeVideoAppt.id, 'completed');
                  setActiveVideoAppt(null);
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                {tx(language, 'Mark Consultation Completed', 'পরামর্শ সম্পন্ন হয়েছে')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
