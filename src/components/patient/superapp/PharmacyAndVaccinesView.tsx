import React, { useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag, Truck, Printer, Syringe, CheckCircle2, Calendar
} from 'lucide-react';
import BorderGlow from '../../reactbits/BorderGlow';
import { PatientRecord } from '../../../data/patientsDatabase';
import { PharmacyMedicineItem, PharmacyInvoice } from '../../../data/hospitalStore';
import { PatientAppointment, PatientMembership } from '../../../services/hospitalApi';
import { VACCINE_CATALOG, VaccineCatalogItem } from '../../../data/specialtiesCatalog';
import { printPharmacyBill } from '../../../utils/printUtils';
import {
  PatientLang,
  PatientTheme,
  getPatientTheme,
  tx
} from './patientI18nAndTheme';

interface PharmacyAndVaccinesViewProps {
  patient: PatientRecord;
  membership: PatientMembership;
  pharmacyInventory: PharmacyMedicineItem[];
  language: PatientLang;
  theme: PatientTheme;
  onPlacePharmacyOrder: (invoice: PharmacyInvoice, cartItems: { id: string; quantity: number }[]) => Promise<void>;
  onBookVaccineAppointment: (appt: PatientAppointment, savingsDelta: number) => Promise<void>;
}

export const PharmacyAndVaccinesView: React.FC<PharmacyAndVaccinesViewProps> = ({
  patient,
  membership,
  pharmacyInventory,
  language,
  theme,
  onPlacePharmacyOrder,
  onBookVaccineAppointment
}) => {
  const th = getPatientTheme(theme);

  const [subTab, setSubTab] = useState<'medicines' | 'vaccines'>('medicines');
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    patient.activePrescription.medicines.forEach(m => {
      initial[m.id] = 10;
    });
    return initial;
  });

  // Sync quantities whenever patient or active prescription medicines update
  useEffect(() => {
    setQuantities(prev => {
      const next: Record<string, number> = {};
      patient.activePrescription.medicines.forEach(m => {
        next[m.id] = prev[m.id] ?? 10;
      });
      return next;
    });
  }, [patient.mrin, patient.activePrescription.medicines]);

  const [deliveryAddress, setDeliveryAddress] = useState('Dhaka, Bangladesh');
  const [paymentMethod, setPaymentMethod] = useState<'bKash' | 'Nagad' | 'Card' | 'Cash'>('bKash');
  const [lastInvoice, setLastInvoice] = useState<PharmacyInvoice | null>(null);
  const [vaccineDate, setVaccineDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [vaccineSlot, setVaccineSlot] = useState('10:30 AM');
  const [toast, setToast] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isMember = membership?.enrolled;

  const orderItems = useMemo(() => {
    return patient.activePrescription.medicines.map(med => {
      const stockMatch =
        pharmacyInventory.find(
          inv =>
            inv.brandName.toLowerCase().includes(med.medicineName.toLowerCase().split(' ')[0]) ||
            inv.genericName.toLowerCase().includes(med.medicineName.toLowerCase().split(' ')[0])
        ) || pharmacyInventory[0];

      const qty = quantities[med.id] ?? 10;
      const unitPrice = stockMatch?.unitPriceBDT ?? 12;
      return {
        med,
        inventoryId: stockMatch?.id || 'ph-01',
        unitPrice,
        stockAvailable: stockMatch?.stockUnits ?? 100,
        quantity: qty,
        lineTotal: Number((unitPrice * qty).toFixed(2))
      };
    });
  }, [patient.activePrescription.medicines, pharmacyInventory, quantities]);

  const subtotal = orderItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const discount = isMember ? Math.round(subtotal * 0.15) : 0;
  const grandTotal = subtotal - discount;

  const handleCheckoutRx = async () => {
    if (orderItems.length === 0 || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const invoice: PharmacyInvoice = {
        invoiceId: `RXORD-${Date.now().toString().slice(-5)}`,
        patientMrin: patient.mrin,
        buyerName: `${patient.fullName} (Doorstep: ${deliveryAddress})`,
        items: orderItems.map(i => ({
          medicineName: i.med.medicineName,
          form: i.med.form,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          total: i.lineTotal
        })),
        subtotal,
        discount,
        total: grandTotal,
        paymentMethod,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      await onPlacePharmacyOrder(
        invoice,
        orderItems.map(i => ({ id: i.inventoryId, quantity: i.quantity }))
      );

      setLastInvoice(invoice);
      setToast(
        tx(
          language,
          `✓ Order ${invoice.invoiceId} placed! Home dispatch queued.`,
          `✓ অর্ডার ${invoice.invoiceId} সম্পন্ন হয়েছে এবং হোম ডেলিভারি নির্ধারিত হয়েছে।`
        )
      );
      setTimeout(() => setToast(null), 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBookVaccine = async (vac: VaccineCatalogItem) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const fee = isMember ? vac.memberPriceBDT : vac.mrpBDT;
      const savings = isMember ? vac.mrpBDT - vac.memberPriceBDT : 0;

      const appt: PatientAppointment = {
        id: `VAC-${Date.now().toString().slice(-5)}`,
        patientMrin: patient.mrin,
        bookedForName: patient.fullName,
        doctorName: 'Immunization Nursing Bay',
        specialty: `Vaccination: ${vac.name}`,
        chamberRoom: 'Immunization Clinic Ground Floor',
        consultationMode: 'in_hospital',
        appointmentDate: vaccineDate,
        timeSlot: vaccineSlot,
        reason: vac.dosesSchedule,
        status: 'confirmed',
        feeBDT: fee,
        mrpBDT: vac.mrpBDT,
        paid: true,
        paymentMethod,
        category: 'vaccine',
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      await onBookVaccineAppointment(appt, savings);
      setToast(
        tx(
          language,
          `✓ Booked ${vac.name} for ${vaccineDate} at ${vaccineSlot}!`,
          `✓ ${vaccineDate} তারিখ ${vaccineSlot} সময়ে ${vac.name} টিকা বুকিং সম্পন্ন হয়েছে।`
        )
      );
      setTimeout(() => setToast(null), 4500);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="p-3.5 rounded-2xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 shadow-lg">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSubTab('medicines')}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 border ${
            subTab === 'medicines' ? th.pillActive : th.pillIdle
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>{tx(language, `Order Prescribed Meds (${orderItems.length})`, `প্রেসক্রিপশনের ওষুধ অর্ডার (${orderItems.length})`)}</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('vaccines')}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 border ${
            subTab === 'vaccines' ? th.pillActive : th.pillIdle
          }`}
        >
          <Syringe className="w-4 h-4" />
          <span>{tx(language, `Vaccines (${VACCINE_CATALOG.length})`, `টিকা ও ভ্যাকসিন (${VACCINE_CATALOG.length})`)}</span>
        </button>
      </div>

      {/* ONLINE MEDICINE ORDERING */}
      {subTab === 'medicines' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          <BorderGlow
            backgroundColor={th.cardBgHex}
            glowColor="165 80 48"
            borderRadius={20}
            glowIntensity={th.glowIntensity}
            className={`lg:col-span-7 p-4 sm:p-5 space-y-3 border ${th.border}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className={`text-sm font-extrabold ${th.textPrimary}`}>
                  {tx(language, 'Prescribed Medicines Order', 'প্রেসক্রিপশন অনুযায়ী ওষুধ অর্ডার')}
                </h3>
                <p className={`text-[11px] ${th.textMuted}`}>
                  Rx #{patient.activePrescription.prescriptionId} • {patient.activePrescription.doctorName}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[10px] font-bold">
                {tx(language, 'Hospital Pharmacy Stock', 'হাসপাতাল ফার্মেসি স্টক')}
              </span>
            </div>

            {orderItems.length === 0 ? (
              <div className={`p-6 rounded-xl border text-xs text-center ${th.subCardBg} ${th.textMuted}`}>
                {tx(language, 'No medicines in your active prescription.', 'সক্রিয় প্রেসক্রিপশনে কোনো ওষুধ নেই।')}
              </div>
            ) : (
              <div className="space-y-2.5">
                {orderItems.map(({ med, unitPrice, stockAvailable, quantity, lineTotal }) => (
                  <div
                    key={med.id}
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${th.subCardBg}`}
                  >
                    <div>
                      <div className={`font-bold flex items-center gap-2 flex-wrap ${th.textPrimary}`}>
                        <span>{med.medicineName}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] text-teal-500 ${th.isDark ? 'bg-slate-800' : 'bg-teal-50'}`}>
                          {med.form}
                        </span>
                      </div>
                      <div className={`text-[11px] mt-0.5 ${th.textMuted}`}>
                        {med.dosage} • ৳{unitPrice}/{tx(language, 'unit', 'পিস')} • {tx(language, 'In Stock', 'মজুদ')}: {stockAvailable}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <div className={`flex items-center gap-1 border rounded-lg p-1 ${th.subCardBg}`}>
                        <button
                          type="button"
                          onClick={() => setQuantities(q => ({ ...q, [med.id]: (q[med.id] ?? 10) <= 5 ? Math.max(1, (q[med.id] ?? 10) - 1) : (q[med.id] ?? 10) - 5 }))}
                          className={`px-2.5 py-1 font-bold ${th.textSecondary}`}
                        >
                          -
                        </button>
                        <span className={`font-mono font-bold w-8 text-center ${th.textPrimary}`}>{quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantities(q => ({ ...q, [med.id]: (q[med.id] ?? 10) < 5 ? (q[med.id] ?? 10) + 1 : (q[med.id] ?? 10) + 5 }))}
                          className={`px-2.5 py-1 font-bold ${th.textSecondary}`}
                        >
                          +
                        </button>
                      </div>
                      <div className={`font-mono font-extrabold w-16 text-right ${th.textPrimary}`}>৳{lineTotal}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </BorderGlow>

          <BorderGlow
            backgroundColor={th.cardBgHex}
            glowColor="195 75 50"
            borderRadius={20}
            glowIntensity={th.glowIntensity}
            className={`lg:col-span-5 p-4 sm:p-5 space-y-4 border ${th.border}`}
          >
            <h3 className={`text-sm font-extrabold flex items-center gap-2 ${th.textPrimary}`}>
              <Truck className="w-4 h-4 text-teal-500" />
              <span>{tx(language, 'Home Delivery & Invoice', 'হোম ডেলিভারি ও ইনভয়েস')}</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className={`block font-bold mb-1 ${th.textMuted}`}>
                  {tx(language, 'Delivery Address', 'ডেলিভারি ঠিকানা')}
                </label>
                <input
                  type="text"
                  value={deliveryAddress}
                  onChange={e => setDeliveryAddress(e.target.value)}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`}
                />
              </div>

              <div>
                <label className={`block font-bold mb-1 ${th.textMuted}`}>
                  {tx(language, 'Payment Method', 'পেমেন্ট মাধ্যম')}
                </label>
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value as any)}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl border font-bold text-sm ${th.inputBg}`}
                >
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Card">{tx(language, 'Debit / Credit Card', 'কার্ড')}</option>
                  <option value="Cash">{tx(language, 'Cash on Delivery', 'হাতে পেয়ে নগদ পরিশোধ')}</option>
                </select>
              </div>
            </div>

            <div className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${th.subCardBg}`}>
              <div className={`flex justify-between ${th.textMuted}`}>
                <span>{tx(language, 'Medicines Subtotal:', 'ওষুধের মোট মূল্য:')}</span>
                <span className={`font-mono ${th.textPrimary}`}>৳{subtotal}</span>
              </div>
              <div className="flex justify-between text-emerald-500">
                <span>{tx(language, 'Member Discount (15%):', 'সদস্য ছাড় (১৫%):')}</span>
                <span className="font-mono">-৳{discount}</span>
              </div>
              <div className={`flex justify-between text-sm font-black pt-1.5 border-t ${th.border} ${th.textPrimary}`}>
                <span>{tx(language, 'Total Payable:', 'সর্বমোট পরিশোধযোগ্য:')}</span>
                <span className="font-mono text-teal-500">৳{grandTotal}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={orderItems.length === 0 || isSubmitting}
              onClick={handleCheckoutRx}
              className="w-full min-h-[46px] py-3 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{tx(language, 'Order Medicines & Create Invoice', 'ওষুধ অর্ডার ও রসিদ তৈরি করুন')}</span>
            </button>

            {lastInvoice && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-between text-xs gap-2">
                <div>
                  <div className="font-bold text-emerald-500">
                    {tx(language, `Invoice ${lastInvoice.invoiceId} Ready`, `রসিদ ${lastInvoice.invoiceId} প্রস্তুত`)}
                  </div>
                  <div className={`text-[10px] ${th.textMuted}`}>
                    ৳{lastInvoice.total} • {lastInvoice.paymentMethod}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => printPharmacyBill(lastInvoice)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px] flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{tx(language, 'Print', 'প্রিন্ট')}</span>
                </button>
              </div>
            )}
          </BorderGlow>
        </div>
      )}

      {/* VACCINES */}
      {subTab === 'vaccines' && (
        <div className="space-y-4">
          <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${th.subCardBg}`}>
            <div className="flex items-center gap-2 text-teal-500 font-bold">
              <Calendar className="w-4 h-4" />
              <span>{tx(language, 'Vaccination Date & Time:', 'টিকা নেওয়ার তারিখ ও সময়:')}</span>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input type="date" value={vaccineDate} onChange={e => setVaccineDate(e.target.value)} className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-sm ${th.inputBg}`} />
              <select value={vaccineSlot} onChange={e => setVaccineSlot(e.target.value)} className={`min-h-[40px] px-3 py-1.5 rounded-xl border font-bold text-sm ${th.inputBg}`}>
                <option value="09:30 AM">09:30 AM</option>
                <option value="10:30 AM">10:30 AM</option>
                <option value="04:00 PM">04:00 PM</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {VACCINE_CATALOG.map(vac => {
              const fee = isMember ? vac.memberPriceBDT : vac.mrpBDT;
              return (
                <BorderGlow
                  key={vac.id}
                  backgroundColor={th.cardBgHex}
                  glowColor="170 75 48"
                  borderRadius={18}
                  glowIntensity={th.glowIntensity}
                  className={`p-4 flex flex-col justify-between border ${th.border}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase text-teal-500">{vac.targetGroup}</span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${th.subCardBg} ${th.textSecondary}`}>{vac.dosesSchedule}</span>
                    </div>
                    <h4 className={`text-sm font-extrabold mt-1 ${th.textPrimary}`}>{vac.name}</h4>
                    <p className={`text-[11px] mt-1.5 leading-relaxed ${th.textMuted}`}>{vac.guidance}</p>
                  </div>

                  <div className={`mt-4 pt-3 border-t ${th.border} flex items-center justify-between`}>
                    <div>
                      <span className={`text-base font-black font-mono ${th.textPrimary}`}>৳{fee}</span>
                      {!isMember && (
                        <span className="block text-[10px] text-emerald-500">
                          {tx(language, 'Member', 'সদস্য')}: ৳{vac.memberPriceBDT}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleBookVaccine(vac)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs disabled:opacity-50"
                    >
                      {tx(language, 'Book Dose', 'টিকা বুক করুন')}
                    </button>
                  </div>
                </BorderGlow>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
