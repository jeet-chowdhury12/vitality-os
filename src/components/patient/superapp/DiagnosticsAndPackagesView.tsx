import React, { useMemo, useState } from 'react';
import {
  FlaskConical, Home, Building2, CheckCircle2, PackageCheck, Search, Activity
} from 'lucide-react';
import BorderGlow from '../../reactbits/BorderGlow';
import { DIAGNOSTIC_TEST_CATALOG, searchDiagnosticTests, DiagnosticTestItem } from '../../../data/diagnosticTestDatabase';
import { HEALTH_CHECKUP_PACKAGES, HealthCheckupPackage } from '../../../data/specialtiesCatalog';
import { LabOrderItem } from '../../../data/hospitalStore';
import { PatientMembership } from '../../../services/hospitalApi';
import { PatientRecord } from '../../../data/patientsDatabase';
import {
  PatientLang,
  PatientTheme,
  getPatientTheme,
  trCategory,
  trStatus,
  tx
} from './patientI18nAndTheme';

interface DiagnosticsAndPackagesViewProps {
  patient: PatientRecord;
  membership: PatientMembership;
  labOrders: LabOrderItem[];
  language: PatientLang;
  theme: PatientTheme;
  onBookLabOrPackage: (payload: {
    testId?: string;
    testCode?: string;
    testName: string;
    department: string;
    homeCollection: boolean;
    collectionAddress?: string;
    scheduledSlot?: string;
    category: 'lab' | 'package';
    mrpBDT: number;
    feeBDT: number;
    paid: boolean;
    paymentMethod?: string;
    savingsDelta?: number;
  }) => Promise<void>;
}

export const DiagnosticsAndPackagesView: React.FC<DiagnosticsAndPackagesViewProps> = ({
  patient,
  membership,
  labOrders,
  language,
  theme,
  onBookLabOrPackage
}) => {
  const th = getPatientTheme(theme);

  const [subTab, setSubTab] = useState<'packages' | 'tests' | 'tracking'>('packages');
  const [ageFilter, setAgeFilter] = useState<'All' | '18-35 Years' | '35-55 Years' | '55+ Senior'>('All');
  const [genderFilter, setGenderFilter] = useState<'All' | 'Male' | 'Female'>('All');
  const [testSearch, setTestSearch] = useState('');
  const [homeCollection, setHomeCollection] = useState(true);
  const [collectionAddress, setCollectionAddress] = useState('Dhaka, Bangladesh');
  const [preferredSlot, setPreferredSlot] = useState('Tomorrow 07:30 AM (Fasting)');
  const [bookingToast, setBookingToast] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);

  const isMember = membership?.enrolled;

  const filteredPackages = useMemo(() => {
    return HEALTH_CHECKUP_PACKAGES.filter(pkg => {
      const ageOk = ageFilter === 'All' || pkg.ageGroup === ageFilter;
      const genderOk = genderFilter === 'All' || pkg.genderTarget === 'All' || pkg.genderTarget === genderFilter;
      return ageOk && genderOk;
    });
  }, [ageFilter, genderFilter]);

  const filteredTests = useMemo(() => {
    return searchDiagnosticTests(testSearch).slice(0, 24);
  }, [testSearch]);

  const handleBookPackage = async (pkg: HealthCheckupPackage) => {
    if (isBooking) return;
    setIsBooking(true);
    try {
      const canHome = homeCollection && pkg.homeSampleEligible;
      const fee = isMember ? pkg.memberPriceBDT : pkg.mrpBDT;
      const savings = isMember ? pkg.mrpBDT - pkg.memberPriceBDT : 0;

      await onBookLabOrPackage({
        testId: pkg.id,
        testCode: 'HEALTH-PKG',
        testName: pkg.name,
        department: 'Preventive Health & Checkups',
        homeCollection: canHome,
        collectionAddress: canHome ? collectionAddress : 'Hospital Preventive Lab',
        scheduledSlot: preferredSlot,
        category: 'package',
        mrpBDT: pkg.mrpBDT,
        feeBDT: fee,
        paid: true,
        paymentMethod: isMember ? membership.autopayMethod : 'bKash',
        savingsDelta: savings
      });

      setBookingToast(
        tx(
          language,
          `✓ Booked ${pkg.name} (${canHome ? 'Home Sample Pickup' : 'Hospital Lab'}) — live in Tracker & Lab.`,
          `✓ ${pkg.name} (${canHome ? 'হোম স্যাম্পল কালেকশন' : 'হাসপাতাল ল্যাব'}) বুকিং সম্পন্ন হয়েছে।`
        )
      );
      setTimeout(() => setBookingToast(null), 4500);
      setSubTab('tracking');
    } finally {
      setIsBooking(false);
    }
  };

  const handleBookSingleTest = async (t: DiagnosticTestItem) => {
    if (isBooking) return;
    setIsBooking(true);
    try {
      const canHome = homeCollection && t.department !== 'Radiology' && t.department !== 'Cardiology';
      const memberFee = Math.round(t.priceBDT * 0.75);
      const fee = isMember ? memberFee : t.priceBDT;
      const savings = isMember ? t.priceBDT - memberFee : 0;

      await onBookLabOrPackage({
        testId: t.id,
        testCode: t.code,
        testName: t.name,
        department: t.department,
        homeCollection: canHome,
        collectionAddress: canHome ? collectionAddress : 'Hospital Diagnostic Lab',
        scheduledSlot: preferredSlot,
        category: 'lab',
        mrpBDT: t.priceBDT,
        feeBDT: fee,
        paid: true,
        paymentMethod: 'Online Pay',
        savingsDelta: savings
      });

      setBookingToast(
        tx(
          language,
          `✓ Ordered ${t.name} — sent straight to Diagnostic Lab.`,
          `✓ ${t.name} অর্ডার করা হয়েছে এবং ল্যাবে পাঠানো হয়েছে।`
        )
      );
      setTimeout(() => setBookingToast(null), 4500);
      setSubTab('tracking');
    } finally {
      setIsBooking(false);
    }
  };

  const getStatusStepIndex = (status: LabOrderItem['status']) => {
    if (status === 'ordered') return 0;
    if (status === 'sample_collected') return 1;
    if (status === 'processing') return 2;
    return 3;
  };

  return (
    <div className="space-y-5">
      {bookingToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 shadow-lg">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{bookingToast}</span>
        </div>
      )}

      {/* Home Sample vs Hospital Visit Config */}
      <BorderGlow
        backgroundColor={th.cardBgHex}
        glowColor="180 75 45"
        borderRadius={20}
        glowIntensity={th.glowIntensity}
        className={`p-4 border ${th.border}`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setHomeCollection(true)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                homeCollection ? 'bg-teal-600 text-white border-teal-500' : th.pillIdle
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>{tx(language, 'Home Sample Collection', 'বাসা থেকে নমুনা সংগ্রহ')}</span>
            </button>
            <button
              type="button"
              onClick={() => setHomeCollection(false)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                !homeCollection ? 'bg-indigo-600 text-white border-indigo-500' : th.pillIdle
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>{tx(language, 'In-Hospital Lab Visit', 'হাসপাতালের ল্যাবে ভিজিট')}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 flex-1 min-w-0 w-full max-w-2xl">
            {homeCollection && (
              <input
                type="text"
                value={collectionAddress}
                onChange={e => setCollectionAddress(e.target.value)}
                placeholder={tx(language, 'Doorstep collection address...', 'বাসার ঠিকানা লিখুন...')}
                className={`flex-1 min-w-0 w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`}
              />
            )}
            <select
              value={preferredSlot}
              onChange={e => setPreferredSlot(e.target.value)}
              className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-bold ${th.inputBg}`}
            >
              <option value="Today 09:00 AM (Same-Day Pickup)">
                {tx(language, 'Today 09:00 AM (Same-Day Pickup)', 'আজ সকাল ৯:০০ (একই দিনে)')}
              </option>
              <option value="Tomorrow 07:30 AM (Fasting)">
                {tx(language, 'Tomorrow 07:30 AM (Fasting)', 'আগামীকাল সকাল ৭:৩০ (খালি পেটে)')}
              </option>
              <option value="Tomorrow 10:00 AM (Standard)">
                {tx(language, 'Tomorrow 10:00 AM (Standard)', 'আগামীকাল সকাল ১০:০০ (সাধারণ)')}
              </option>
            </select>
          </div>
        </div>
      </BorderGlow>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSubTab('packages')}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 border ${
            subTab === 'packages' ? th.pillActive : th.pillIdle
          }`}
        >
          <PackageCheck className="w-4 h-4" />
          <span>{tx(language, `Health Checkup Packages (${filteredPackages.length})`, `স্বাস্থ্য চেকআপ প্যাকেজ (${filteredPackages.length})`)}</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('tests')}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 border ${
            subTab === 'tests' ? th.pillActive : th.pillIdle
          }`}
        >
          <FlaskConical className="w-4 h-4" />
          <span>{tx(language, `Lab Tests & Scans (${DIAGNOSTIC_TEST_CATALOG.length}+)`, `ল্যাব টেস্ট ও স্ক্যান (${DIAGNOSTIC_TEST_CATALOG.length}+)`)}</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('tracking')}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 border ${
            subTab === 'tracking' ? th.pillActive : th.pillIdle
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>{tx(language, `Test Tracker (${labOrders.length})`, `পরীক্ষা ট্র্যাকার (${labOrders.length})`)}</span>
        </button>
      </div>

      {/* Packages */}
      {subTab === 'packages' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-xs font-bold ${th.textMuted}`}>
              {tx(language, 'Tailor by Age & Gender:', 'বয়স ও লিঙ্গ অনুযায়ী বাছুন:')}
            </span>
            {(['All', '18-35 Years', '35-55 Years', '55+ Senior'] as const).map(a => (
              <button
                key={a}
                type="button"
                onClick={() => setAgeFilter(a)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                  ageFilter === a ? 'bg-teal-500/20 border-teal-500 text-teal-500' : th.pillIdle
                }`}
              >
                {trCategory(language, a)}
              </button>
            ))}
            <span className={th.textMuted}>|</span>
            {(['All', 'Male', 'Female'] as const).map(g => (
              <button
                key={g}
                type="button"
                onClick={() => setGenderFilter(g)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                  genderFilter === g ? 'bg-sky-500/20 border-sky-500 text-sky-500' : th.pillIdle
                }`}
              >
                {trCategory(language, g)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPackages.map(pkg => {
              const finalFee = isMember ? pkg.memberPriceBDT : pkg.mrpBDT;
              return (
                <BorderGlow
                  key={pkg.id}
                  backgroundColor={th.cardBgHex}
                  glowColor="165 80 48"
                  borderRadius={20}
                  glowIntensity={th.glowIntensity}
                  className={`p-5 flex flex-col justify-between border ${th.border}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-500">{pkg.tier}</span>
                      <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${th.subCardBg} ${th.textPrimary}`}>
                        {pkg.testCount} {tx(language, 'Tests', 'টি টেস্ট')}
                      </span>
                    </div>
                    <h4 className={`text-base font-extrabold ${th.textPrimary}`}>{pkg.name}</h4>
                    <div className={`flex items-center gap-1.5 mt-1 text-[10px] flex-wrap ${th.textMuted}`}>
                      <span>{trCategory(language, pkg.ageGroup)}</span>
                      <span>•</span>
                      <span>
                        {tx(language, 'Gender', 'লিঙ্গ')}: {trCategory(language, pkg.genderTarget)}
                      </span>
                      <span>•</span>
                      <span>
                        {pkg.homeSampleEligible
                          ? tx(language, 'Home Pickup Ready', 'বাসায় সংগ্রহযোগ্য')
                          : tx(language, 'Lab Visit Only', 'ল্যাবে উপস্থিতি প্রয়োজন')}
                      </span>
                    </div>

                    <ul className={`mt-3 space-y-1 text-[11px] ${th.textSecondary}`}>
                      {pkg.highlights.map(h => (
                        <li key={h} className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className={`mt-4 pt-3 border-t ${th.border} flex items-center justify-between gap-2`}>
                    <div>
                      <div className={`text-lg font-black font-mono ${th.textPrimary}`}>৳{finalFee}</div>
                      <div className={`text-[10px] ${th.textMuted}`}>
                        MRP: <span className="line-through">৳{pkg.mrpBDT}</span>{' '}
                        {isMember
                          ? <span className="text-emerald-500 font-bold">{tx(language, 'Member Rate', 'সদস্য মূল্য')}</span>
                          : <span>({tx(language, 'Member', 'সদস্য')}: ৳{pkg.memberPriceBDT})</span>}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isBooking}
                      onClick={() => handleBookPackage(pkg)}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs transition disabled:opacity-50"
                    >
                      {tx(language, 'Book Package', 'প্যাকেজ বুক করুন')}
                    </button>
                  </div>
                </BorderGlow>
              );
            })}
          </div>
        </div>
      )}

      {/* Individual Diagnostic Catalog */}
      {subTab === 'tests' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className={`w-4 h-4 ${th.textMuted} absolute left-3.5 top-3.5`} />
            <input
              type="text"
              value={testSearch}
              onChange={e => setTestSearch(e.target.value)}
              placeholder={tx(language, 'Search blood tests, MRI, CT, Ultrasound, HbA1c...', 'রক্ত পরীক্ষা, MRI, CT, আল্ট্রাসাউন্ড বা HbA1c খুঁজুন...')}
              className={`w-full min-h-[44px] pl-10 pr-3 py-2.5 rounded-xl border text-sm ${th.inputBg}`}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredTests.map(test => {
              const memberPrice = Math.round(test.priceBDT * 0.75);
              const fee = isMember ? memberPrice : test.priceBDT;
              const homeOk = homeCollection && test.department !== 'Radiology' && test.department !== 'Cardiology';
              return (
                <div key={test.id} className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${th.subCardBg}`}>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase text-indigo-500">{test.department}</span>
                      <span className={`text-[10px] font-mono ${th.textMuted}`}>{test.code}</span>
                    </div>
                    <h4 className={`text-xs sm:text-sm font-bold mt-1 ${th.textPrimary}`}>{test.name}</h4>
                    <p className={`text-[11px] mt-1 line-clamp-2 ${th.textMuted}`}>{test.description}</p>
                    <div className="mt-2 flex items-center gap-2 text-[10px]">
                      <span className={`px-2 py-0.5 rounded border ${th.border} ${th.textSecondary}`}>
                        TAT: {test.turnaroundTime}
                      </span>
                      <span className={`px-2 py-0.5 rounded font-semibold ${homeOk ? 'bg-teal-500/15 text-teal-500' : 'bg-slate-500/15 text-slate-400'}`}>
                        {homeOk ? tx(language, 'Home Pickup', 'হোম কালেকশন') : tx(language, 'Hospital Visit', 'ল্যাবে উপস্থিতি')}
                      </span>
                    </div>
                  </div>

                  <div className={`flex items-center justify-between pt-2 border-t ${th.border}`}>
                    <div>
                      <span className={`text-sm font-black font-mono ${th.textPrimary}`}>৳{fee}</span>
                      {!isMember && (
                        <span className="block text-[10px] text-emerald-500">
                          {tx(language, 'Member', 'সদস্য')}: ৳{memberPrice}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={isBooking}
                      onClick={() => handleBookSingleTest(test)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-50"
                    >
                      {tx(language, 'Book Test', 'টেস্ট বুক করুন')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Investigation Pipeline Tracker */}
      {subTab === 'tracking' && (
        <div className="space-y-3">
          {labOrders.length === 0 ? (
            <div className={`p-8 rounded-2xl border text-center text-xs ${th.subCardBg} ${th.textMuted}`}>
              {tx(
                language,
                `No pending or past lab investigations found for ${patient.fullName}.`,
                `${patient.fullName}-এর কোনো চলমান বা পূর্ববর্তী ল্যাব অর্ডার পাওয়া যায়নি।`
              )}
            </div>
          ) : (
            labOrders.map(order => {
              const stepIdx = getStatusStepIndex(order.status);
              const steps = [
                tx(language, 'Ordered', 'অর্ডারকৃত'),
                tx(language, 'Collected', 'সংগৃহীত'),
                tx(language, 'Processing', 'পরীক্ষাধীন'),
                tx(language, 'Report Ready', 'রিপোর্ট প্রস্তুত')
              ];
              return (
                <BorderGlow
                  key={order.orderId}
                  backgroundColor={th.cardBgHex}
                  glowColor="195 75 50"
                  borderRadius={18}
                  glowIntensity={th.glowIntensity}
                  className={`p-4 border ${th.border}`}
                >
                  <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b ${th.border}`}>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-teal-500">{order.orderId}</span>
                        <span className={`text-sm font-extrabold ${th.textPrimary}`}>{order.testName}</span>
                      </div>
                      <p className={`text-[11px] mt-0.5 ${th.textMuted}`}>
                        {order.department} • {order.orderedAt} • ৳{order.priceBDT}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase w-fit ${
                        order.status === 'verified'
                          ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-500 border border-amber-500/30'
                      }`}
                    >
                      {trStatus(language, order.status)}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {steps.map((label, idx) => (
                      <div key={label} className="space-y-1">
                        <div className={`h-1.5 rounded-full ${idx <= stepIdx ? 'bg-teal-500' : th.isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
                        <span className={`block text-[10px] font-bold ${idx <= stepIdx ? 'text-teal-500' : th.textMuted}`}>
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                </BorderGlow>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
