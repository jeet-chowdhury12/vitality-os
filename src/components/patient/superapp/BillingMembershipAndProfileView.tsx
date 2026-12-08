import React, { useEffect, useRef, useState } from 'react';
import {
  CreditCard, Crown, Camera, Truck, CheckCircle2, Lock
} from 'lucide-react';
import BorderGlow from '../../reactbits/BorderGlow';
import { PatientRecord } from '../../../data/patientsDatabase';
import { CashierDepositSlip } from '../../../data/hospitalStore';
import {
  DoorstepBooking,
  FaceRegistrationConsent,
  PatientBillingTransaction,
  PatientMembership
} from '../../../services/hospitalApi';
import {
  PatientLang,
  PatientTheme,
  getPatientTheme,
  trStatus,
  tx
} from './patientI18nAndTheme';

interface BillingMembershipAndProfileViewProps {
  patient: PatientRecord;
  membership: PatientMembership;
  transactions: PatientBillingTransaction[];
  deposits: CashierDepositSlip[];
  doorstepBookings: DoorstepBooking[];
  faceConsent: FaceRegistrationConsent;
  language: PatientLang;
  theme: PatientTheme;
  onSaveMembership: (membership: PatientMembership) => Promise<void>;
  onPayTransaction: (txId: string, method: string) => Promise<void>;
  onCreateDeposit: (amountBDT: number, method: string) => Promise<void>;
  onBookDoorstepService: (booking: DoorstepBooking, mrpBDT: number, paymentMethod: string, savingsDelta: number) => Promise<void>;
  onSaveFaceConsent: (consent: FaceRegistrationConsent) => Promise<void>;
}

const MEMBERSHIP_PLANS: {
  id: PatientMembership['planId'];
  nameEn: string;
  nameBn: string;
  annualFeeBDT: number;
  coverageEn: string;
  coverageBn: string;
  perksEn: string[];
  perksBn: string[];
}[] = [
  {
    id: 'individual',
    nameEn: 'Vitality One Health Individual',
    nameBn: 'ভাইটালিটি ওয়ান হেলথ একক প্ল্যান',
    annualFeeBDT: 1999,
    coverageEn: '1 Primary Member',
    coverageBn: '১ জন মূল সদস্য',
    perksEn: ['40% Off Video Consults', '25% Off Lab & Packages', '15% Off Pharmacy Delivery', '24/7 Med eCHAT'],
    perksBn: ['ভিডিও পরামর্শে ৪০% ছাড়', 'ল্যাব ও প্যাকেজে ২৫% ছাড়', 'ওষুধ ডেলিভারিতে ১৫% ছাড়', '২৪/৭ মেড ই-চ্যাট']
  },
  {
    id: 'family',
    nameEn: 'Vitality One Health Family Shield',
    nameBn: 'ভাইটালিটি পারিবারিক সুরক্ষা প্ল্যান',
    annualFeeBDT: 3999,
    coverageEn: 'Up to 5 Family Members',
    coverageBn: 'সর্বোচ্চ ৫ জন পরিবারের সদস্য',
    perksEn: ['45% Off Consults Across Family', 'Free Home Sample Collection', 'Priority Doorstep Care', 'Skip Billing Queue'],
    perksBn: ['পরিবারের সবার জন্য ৪৫% ছাড়', 'বিনামূল্যে বাসা থেকে নমুনা সংগ্রহ', 'অগ্রাধিকারমূলক হোম কেয়ার', 'লাইনে দাঁড়ানো ছাড়াই বিল']
  },
  {
    id: 'senior',
    nameEn: 'Vitality Senior Care 55+',
    nameBn: 'ভাইটালিটি প্রবীণ কেয়ার ৫৫+',
    annualFeeBDT: 3499,
    coverageEn: 'Senior Citizen + Caregiver',
    coverageBn: 'প্রবীণ নাগরিক + কেয়ারগিভার',
    perksEn: ['50% Off Cardiac/Neuro Video', '2 Free Nurse Home Visits', 'Quarterly HbA1c/Lipid Check', '24/7 Bangla Support'],
    perksBn: ['হার্ট ও নিউরো ভিডিওতে ৫০% ছাড়', '২টি ফ্রি নার্স হোম ভিজিট', 'প্রতি ৩ মাসে HbA1c পরীক্ষা', '২৪/৭ বাংলা সহায়তা']
  }
];

export const BillingMembershipAndProfileView: React.FC<BillingMembershipAndProfileViewProps> = ({
  patient,
  membership,
  transactions,
  deposits,
  doorstepBookings,
  faceConsent,
  language,
  theme,
  onSaveMembership,
  onPayTransaction,
  onCreateDeposit,
  onBookDoorstepService,
  onSaveFaceConsent
}) => {
  const th = getPatientTheme(theme);

  const [autopayMethod, setAutopayMethod] = useState<PatientMembership['autopayMethod']>(membership.autopayMethod || 'UPI AutoPay');
  const [autopayHandle, setAutopayHandle] = useState(
    membership.autopayHandle || patient.email || patient.phone || ''
  );

  useEffect(() => {
    setAutopayHandle(membership.autopayHandle || patient.email || patient.phone || '');
    setAutopayMethod(membership.autopayMethod || 'UPI AutoPay');
  }, [patient.mrin, patient.email, patient.phone, membership.autopayHandle, membership.autopayMethod]);

  const [depositAmount, setDepositAmount] = useState('10000');
  const [depositMethod, setDepositMethod] = useState('bKash');
  const [payMethod] = useState('bKash / Instant');

  // Doorstep Service State
  const [serviceType, setServiceType] = useState<DoorstepBooking['serviceType']>('nurse_visit');
  const [doorDate, setDoorDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [doorSlot, setDoorSlot] = useState('11:00 AM');
  const [doorAddress, setDoorAddress] = useState('Dhaka, Bangladesh');
  const [distanceKm, setDistanceKm] = useState(3.8);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const pendingBills = transactions.filter(t => t.status === 'pending');
  const totalDepositsBDT = deposits.filter(d => d.patientMrin === patient.mrin).reduce((s, d) => s + d.amountBDT, 0);

  const handleEnrollPlan = async (plan: typeof MEMBERSHIP_PLANS[0]) => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      const nextRenewal = new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0];
      const planTitle = language === 'BN' ? plan.nameBn : plan.nameEn;
      await onSaveMembership({
        patientMrin: patient.mrin,
        enrolled: true,
        planId: plan.id,
        planName: plan.nameEn,
        autopayEnabled: true,
        autopayMethod,
        autopayHandle,
        lifetimeSavingsBDT: membership.lifetimeSavingsBDT || 0,
        memberSince: membership.memberSince || new Date().toISOString().split('T')[0],
        renewalDate: nextRenewal
      });
      setToast(tx(language, `✓ Enrolled in ${planTitle}!`, `✓ ${planTitle}-এ নিবন্ধিত হয়েছেন!`));
      setTimeout(() => setToast(null), 4500);
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleAutopay = async () => {
    await onSaveMembership({
      ...membership,
      autopayEnabled: !membership.autopayEnabled,
      autopayMethod,
      autopayHandle
    });
  };

  const handleBookDoorstep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    if (distanceKm > 12) {
      setToast(
        tx(
          language,
          '⚠ Outside 12 km home-care service radius. Choose nearest hub or reduce distance.',
          '⚠ ১২ কিমি হোম-কেয়ার সীমার বাইরে। নিকটস্থ কেন্দ্র বা কম দূরত্ব নির্বাচন করুন।'
        )
      );
      return;
    }

    setIsBusy(true);
    try {
      const serviceMap: Record<DoorstepBooking['serviceType'], { label: string; mrp: number; memberFee: number }> = {
        nurse_visit: { label: tx(language, 'Registered Nurse Home Visit', 'নার্স হোম ভিজিট (ভাইটালস/ড্রেসিং)'), mrp: 1200, memberFee: 650 },
        physiotherapy: { label: tx(language, 'Physiotherapist Home Session', 'ফিজিওথেরাপি হোম সেশন'), mrp: 1500, memberFee: 850 },
        home_sample: { label: tx(language, 'Phlebotomist Home Sample Collection', 'বাসা থেকে নমুনা সংগ্রহ'), mrp: 400, memberFee: 0 },
        express_medicine: { label: tx(language, '2-Hour Express Medicine Dispatch', '২ ঘন্টায় দ্রুত ওষুধ ডেলিভারি'), mrp: 200, memberFee: 0 }
      };

      const spec = serviceMap[serviceType];
      const finalFee = membership.enrolled ? spec.memberFee : spec.mrp;
      const savings = membership.enrolled ? spec.mrp - spec.memberFee : 0;

      await onBookDoorstepService(
        {
          id: `DS-${Date.now().toString().slice(-5)}`,
          patientMrin: patient.mrin,
          serviceType,
          serviceLabel: spec.label,
          scheduledDate: doorDate,
          timeSlot: doorSlot,
          address: doorAddress,
          distanceKm,
          status: 'scheduled',
          feeBDT: finalFee
        },
        spec.mrp,
        autopayMethod,
        savings
      );

      setToast(
        tx(
          language,
          `✓ Scheduled ${spec.label} within ${distanceKm} km!`,
          `✓ ${distanceKm} কিমি সীমার মধ্যে ${spec.label} নির্ধারিত হয়েছে।`
        )
      );
      setTimeout(() => setToast(null), 4500);
    } finally {
      setIsBusy(false);
    }
  };

  const startFaceCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        tx(
          language,
          'Camera permission unavailable — you can still enable express check-in consent.',
          'ক্যামেরা অনুমতি পাওয়া যায়নি — তবুও আপনি এক্সপ্রেস চেক-ইন সম্মতি চালু করতে পারবেন।'
        )
      );
    }
  };

  const captureAndEnrollFace = async () => {
    let snapshotDataUrl = faceConsent.snapshotDataUrl;
    if (videoRef.current && cameraActive) {
      const canvas = document.createElement('canvas');
      canvas.width = 240;
      canvas.height = 180;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      snapshotDataUrl = canvas.toDataURL('image/jpeg', 0.8);
      const stream = videoRef.current.srcObject as MediaStream | null;
      stream?.getTracks().forEach(t => t.stop());
      setCameraActive(false);
    }

    await onSaveFaceConsent({
      ...faceConsent,
      patientMrin: patient.mrin,
      enrolled: true,
      snapshotDataUrl
    });
    setToast(tx(language, '✓ Face check-in profile saved.', '✓ ফেস চেক-ইন প্রোফাইল সংরক্ষিত হয়েছে।'));
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="p-3.5 rounded-2xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 shadow-lg">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* MEMBERSHIP & AUTOPAY */}
      <BorderGlow
        backgroundColor={th.cardBgHex}
        glowColor="45 90 52"
        borderRadius={22}
        glowIntensity={th.glowIntensity}
        className={`p-4 sm:p-6 border ${th.border}`}
      >
        <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b ${th.border}`}>
          <div>
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-500 shrink-0" />
              <h3 className={`text-base sm:text-lg font-black ${th.textPrimary}`}>
                {tx(language, 'Vitality One Health Plan & AutoPay', 'ভাইটালিটি ওয়ান হেলথ প্ল্যান ও অটো-পে')}
              </h3>
            </div>
            <p className={`text-xs mt-0.5 ${th.textMuted}`}>
              {tx(language, 'Active Plan:', 'সক্রিয় প্ল্যান:')} <strong className="text-amber-500">{membership.planName}</strong>
              {membership.renewalDate && ` • ${tx(language, 'Renews', 'নবায়ন')} ${membership.renewalDate}`}
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 sm:text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 block">
              {tx(language, 'Total Plan Savings', 'মোট সাশ্রয়')}
            </span>
            <span className={`text-2xl font-black font-mono ${th.textPrimary}`}>
              ৳{(membership.lifetimeSavingsBDT || 0).toLocaleString()}
            </span>
          </div>
        </div>

        {/* AutoPay Config */}
        <div className={`mt-4 p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${th.subCardBg}`}>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1 min-w-0 w-full">
            <span className={`font-bold shrink-0 ${th.textSecondary}`}>{tx(language, 'AutoPay Account:', 'অটো-পে মাধ্যম:')}</span>
            <select value={autopayMethod} onChange={e => setAutopayMethod(e.target.value as any)} className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border font-bold ${th.inputBg}`}>
              <option value="UPI AutoPay">UPI AutoPay</option>
              <option value="bKash Auto-Debit">bKash Auto-Debit</option>
              <option value="Nagad Auto-Debit">Nagad Auto-Debit</option>
              <option value="Visa/Mastercard">Visa / Mastercard</option>
            </select>
            <input
              type="text"
              value={autopayHandle}
              onChange={e => setAutopayHandle(e.target.value)}
              className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border font-mono flex-1 min-w-0 w-full ${th.inputBg}`}
            />
          </div>
          <button
            type="button"
            onClick={handleToggleAutopay}
            className={`min-h-[40px] px-4 py-2 rounded-xl font-bold shrink-0 ${
              membership.autopayEnabled ? 'bg-emerald-600 text-white' : th.pillIdle
            }`}
          >
            {membership.autopayEnabled
              ? tx(language, 'AutoPay Active ✓', 'অটো-পে চালু ✓')
              : tx(language, 'Enable AutoPay', 'অটো-পে চালু করুন')}
          </button>
        </div>

        {/* Plans */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          {MEMBERSHIP_PLANS.map(plan => {
            const active = membership.planId === plan.id && membership.enrolled;
            const perks = language === 'BN' ? plan.perksBn : plan.perksEn;
            return (
              <div
                key={plan.id}
                className={`p-4 rounded-2xl border flex flex-col justify-between ${
                  active ? 'bg-amber-500/10 border-amber-500' : th.subCardBg
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase text-amber-500">
                      {language === 'BN' ? plan.coverageBn : plan.coverageEn}
                    </span>
                    {active && (
                      <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[10px]">
                        {tx(language, 'ACTIVE', 'সক্রিয়')}
                      </span>
                    )}
                  </div>
                  <h4 className={`text-sm font-extrabold mt-1 ${th.textPrimary}`}>
                    {language === 'BN' ? plan.nameBn : plan.nameEn}
                  </h4>
                  <div className={`text-xl font-black font-mono mt-1 ${th.textPrimary}`}>
                    ৳{plan.annualFeeBDT}
                    <span className={`text-xs font-normal ${th.textMuted}`}>{tx(language, '/yr', '/বছর')}</span>
                  </div>
                  <ul className={`mt-3 space-y-1 text-[11px] ${th.textSecondary}`}>
                    {perks.map(p => (
                      <li key={p} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3 h-3 text-amber-500 shrink-0" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleEnrollPlan(plan)}
                  className={`mt-4 w-full min-h-[40px] py-2 rounded-xl font-black text-xs border ${
                    active ? 'bg-amber-500 text-slate-950 border-amber-500' : th.pillIdle
                  }`}
                >
                  {active ? tx(language, 'Current Plan', 'বর্তমান প্ল্যান') : tx(language, 'Choose Plan', 'প্ল্যান বেছে নিন')}
                </button>
              </div>
            );
          })}
        </div>
      </BorderGlow>

      {/* ONLINE BILLING & DOORSTEP CARE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Pending Bills & Deposits */}
        <BorderGlow
          backgroundColor={th.cardBgHex}
          glowColor="170 75 48"
          borderRadius={20}
          glowIntensity={th.glowIntensity}
          className={`lg:col-span-6 p-4 sm:p-5 space-y-4 border ${th.border}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className={`text-sm font-extrabold flex items-center gap-2 ${th.textPrimary}`}>
              <CreditCard className="w-4 h-4 text-teal-500" />
              <span>{tx(language, 'Billing & Hospital Deposits', 'বিলিং ও হাসপাতাল জমা')}</span>
            </h3>
            <span className="text-xs font-mono font-bold text-emerald-500">
              {tx(language, 'Deposit Balance:', 'জমা ব্যালেন্স:')} ৳{totalDepositsBDT.toLocaleString()}
            </span>
          </div>

          <div className="space-y-2">
            {pendingBills.length === 0 ? (
              <div className={`p-3 rounded-xl border text-xs text-emerald-500 font-semibold ${th.subCardBg}`}>
                {tx(language, '✓ No pending hospital dues.', '✓ কোনো বকেয়া বিল নেই। সব বিল পরিশোধিত।')}
              </div>
            ) : (
              pendingBills.map(txItem => (
                <div key={txItem.id} className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className={`font-bold ${th.textPrimary}`}>{txItem.description}</div>
                    <div className="text-[11px] text-rose-500 font-mono">
                      {tx(language, 'Due:', 'বকেয়া:')} ৳{txItem.dueBDT}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPayTransaction(txItem.id, payMethod)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold shrink-0"
                  >
                    {tx(language, 'Pay Now', 'পরিশোধ করুন')}
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Mobile-Friendly Deposit Form */}
          <div className={`p-3.5 rounded-xl border space-y-2.5 text-xs ${th.subCardBg}`}>
            <span className={`font-bold block ${th.textSecondary}`}>
              {tx(language, 'Add Advance Hospital Deposit:', 'হাসপাতালের অগ্রিম জমা যোগ করুন:')}
            </span>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="number"
                value={depositAmount}
                onChange={e => setDepositAmount(e.target.value)}
                className={`w-full sm:w-36 min-h-[42px] px-3 py-2 rounded-xl border font-mono text-sm ${th.inputBg}`}
              />
              <select value={depositMethod} onChange={e => setDepositMethod(e.target.value)} className={`min-h-[42px] px-3 py-2 rounded-xl border font-bold text-sm ${th.inputBg}`}>
                <option value="bKash">bKash</option>
                <option value="Nagad">Nagad</option>
                <option value="Card">{tx(language, 'Card', 'কার্ড')}</option>
              </select>
              <button
                type="button"
                onClick={() => onCreateDeposit(Number(depositAmount || 5000), depositMethod)}
                className="flex-1 min-h-[42px] py-2 px-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold"
              >
                {tx(language, 'Top Up Deposit', 'জমা যোগ করুন')}
              </button>
            </div>
          </div>

          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1 text-[11px]">
            {transactions.map(item => (
              <div key={item.id} className={`p-2.5 rounded-lg border flex items-center justify-between ${th.subCardBg}`}>
                <div className="min-w-0 pr-2">
                  <div className={`font-semibold truncate ${th.textPrimary}`}>{item.description}</div>
                  <div className={`text-[10px] ${th.textMuted}`}>{item.paymentMethod} • {item.createdAt}</div>
                </div>
                <div className="text-right font-mono shrink-0">
                  <span className={`font-bold ${th.textPrimary}`}>৳{item.paidBDT || item.dueBDT}</span>
                  {item.mrpBDT > (item.paidBDT || item.dueBDT) && (
                    <span className="block text-[10px] text-emerald-500">
                      {tx(language, 'Saved', 'সাশ্রয়')} ৳{item.mrpBDT - (item.paidBDT || item.dueBDT)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </BorderGlow>

        {/* Doorstep Care & Face Registration */}
        <div className="lg:col-span-6 space-y-5">
          <BorderGlow
            backgroundColor={th.cardBgHex}
            glowColor="200 75 50"
            borderRadius={20}
            glowIntensity={th.glowIntensity}
            className={`p-4 sm:p-5 space-y-3 border ${th.border}`}
          >
            <h3 className={`text-sm font-extrabold flex items-center gap-2 ${th.textPrimary}`}>
              <Truck className="w-4 h-4 text-sky-500" />
              <span>{tx(language, 'Book Doorstep Care (12 km Radius)', 'বাসায় স্বাস্থ্যসেবা বুকিং (১২ কিমি সীমা)')}</span>
            </h3>
            <form onSubmit={handleBookDoorstep} className="space-y-2.5 text-xs">
              <select value={serviceType} onChange={e => setServiceType(e.target.value as any)} className={`w-full min-h-[42px] px-3 py-2 rounded-xl border font-bold text-sm ${th.inputBg}`}>
                <option value="nurse_visit">{tx(language, 'Registered Nurse Home Visit (Member: ৳650 vs ৳1200)', 'নার্স হোম ভিজিট (সদস্য: ৳৬৫০ / ৳১২০০)')}</option>
                <option value="physiotherapy">{tx(language, 'Physiotherapist Home Session (Member: ৳850 vs ৳1500)', 'ফিজিওথেরাপি হোম সেশন (সদস্য: ৳৮৫০ / ৳১৫০০)')}</option>
                <option value="home_sample">{tx(language, 'Home Sample Collection (Free for Members)', 'বাসা থেকে নমুনা সংগ্রহ (সদস্যদের জন্য ফ্রি)')}</option>
                <option value="express_medicine">{tx(language, 'Express Medicine Dispatch (Free for Members)', 'দ্রুত ওষুধ ডেলিভারি (সদস্যদের জন্য ফ্রি)')}</option>
              </select>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input type="date" value={doorDate} onChange={e => setDoorDate(e.target.value)} className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-sm ${th.inputBg}`} />
                <select value={doorSlot} onChange={e => setDoorSlot(e.target.value)} className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-sm ${th.inputBg}`}>
                  <option value="09:00 AM">09:00 AM</option>
                  <option value="11:00 AM">11:00 AM</option>
                  <option value="04:00 PM">04:00 PM</option>
                </select>
                <input type="number" step="0.5" value={distanceKm} onChange={e => setDistanceKm(Number(e.target.value))} className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-sm ${th.inputBg}`} title="km" />
              </div>
              <input type="text" value={doorAddress} onChange={e => setDoorAddress(e.target.value)} className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`} />
              <button
                type="submit"
                disabled={isBusy}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold disabled:opacity-50"
              >
                {tx(language, 'Confirm Doorstep Dispatch', 'হোম কেয়ার নিশ্চিত করুন')}
              </button>
            </form>
            {doorstepBookings.length > 0 && (
              <div className={`space-y-1.5 pt-2 border-t ${th.border} text-[11px]`}>
                {doorstepBookings.slice(0, 3).map(b => (
                  <div key={b.id} className={`flex justify-between ${th.textSecondary}`}>
                    <span>{b.serviceLabel} ({b.scheduledDate})</span>
                    <span className="font-mono text-emerald-500">{trStatus(language, b.status)}</span>
                  </div>
                ))}
              </div>
            )}
          </BorderGlow>

          {/* Face Check-In */}
          <BorderGlow
            backgroundColor={th.cardBgHex}
            glowColor="280 65 55"
            borderRadius={20}
            glowIntensity={th.glowIntensity}
            className={`p-4 sm:p-5 space-y-3 border ${th.border}`}
          >
            <div className="flex items-center justify-between">
              <h3 className={`text-sm font-extrabold flex items-center gap-2 ${th.textPrimary}`}>
                <Camera className="w-4 h-4 text-purple-500" />
                <span>{tx(language, 'Face Check-In & Privacy Controls', 'ফেস চেক-ইন ও গোপনীয়তা')}</span>
              </h3>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                faceConsent.enrolled ? 'bg-emerald-500/20 text-emerald-500' : th.subCardBg
              }`}>
                {faceConsent.enrolled ? tx(language, 'Active', 'সক্রিয়') : tx(language, 'Not Enrolled', 'নিবন্ধিত নয়')}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-center">
              <div className={`w-28 h-24 rounded-2xl border overflow-hidden flex items-center justify-center shrink-0 ${th.subCardBg}`}>
                {cameraActive ? (
                  <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
                ) : faceConsent.snapshotDataUrl ? (
                  <img src={faceConsent.snapshotDataUrl} alt="Enrolled Face" className="w-full h-full object-cover" />
                ) : (
                  <Lock className="w-6 h-6 text-slate-500" />
                )}
              </div>

              <div className="flex-1 space-y-2 text-[11px] w-full">
                <label className={`flex items-center gap-2 ${th.textSecondary}`}>
                  <input
                    type="checkbox"
                    checked={faceConsent.consentOpdCheckin}
                    onChange={e => onSaveFaceConsent({ ...faceConsent, consentOpdCheckin: e.target.checked })}
                  />
                  <span>{tx(language, 'Skip reception queue via express check-in', 'রিসেপশন লাইন ছাড়াই দ্রুত চেক-ইন')}</span>
                </label>
                <label className={`flex items-center gap-2 ${th.textSecondary}`}>
                  <input
                    type="checkbox"
                    checked={faceConsent.consentEmergencyId}
                    onChange={e => onSaveFaceConsent({ ...faceConsent, consentEmergencyId: e.target.checked })}
                  />
                  <span>{tx(language, 'Allow emergency ER allergy & blood lookup', 'জরুরি অবস্থায় অ্যালার্জি ও রক্তের গ্রুপ দেখার অনুমতি')}</span>
                </label>

                {cameraError && <p className="text-amber-500 text-[10px]">{cameraError}</p>}

                <div className="flex flex-wrap gap-2 pt-1">
                  {!cameraActive && (
                    <button type="button" onClick={startFaceCamera} className={`min-h-[36px] px-3 py-1.5 rounded-lg border font-bold ${th.pillIdle}`}>
                      {tx(language, 'Open Camera', 'ক্যামেরা খুলুন')}
                    </button>
                  )}
                  <button type="button" onClick={captureAndEnrollFace} className="min-h-[36px] px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold">
                    {faceConsent.enrolled ? tx(language, 'Update Face ID', 'ফেস আইডি আপডেট') : tx(language, 'Enroll Face ID', 'ফেস আইডি নিবন্ধন')}
                  </button>
                  {faceConsent.enrolled && (
                    <button
                      type="button"
                      onClick={() => onSaveFaceConsent({ ...faceConsent, enrolled: false, snapshotDataUrl: null })}
                      className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-500 font-bold"
                    >
                      {tx(language, 'Revoke', 'বাতিল')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </BorderGlow>
        </div>
      </div>
    </div>
  );
};
