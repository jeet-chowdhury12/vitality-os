import React, { useState } from 'react';
import {
  FileText, UploadCloud, Users, Share2, Eye, Plus, Image as ImageIcon, Pill, X
} from 'lucide-react';
import BorderGlow from '../../reactbits/BorderGlow';
import { PatientRecord } from '../../../data/patientsDatabase';
import { PatientDependent, PatientDocument } from '../../../services/hospitalApi';
import {
  PatientLang,
  PatientTheme,
  getPatientTheme,
  trCategory,
  tx
} from './patientI18nAndTheme';

interface HealthRecordsAndFamilyViewProps {
  patient: PatientRecord;
  documents: PatientDocument[];
  dependents: PatientDependent[];
  language: PatientLang;
  theme: PatientTheme;
  onUploadDocument: (doc: PatientDocument) => Promise<void>;
  onToggleDocumentShare: (id: string, shared: boolean) => Promise<void>;
  onAddDependent: (dep: PatientDependent) => Promise<void>;
  onRegisterExternalPatient: (payload: {
    fullName: string;
    age: number;
    gender: 'Male' | 'Female' | 'Other';
    bloodGroup: string;
    phone: string;
    initialDocument?: PatientDocument;
  }) => Promise<void>;
}

export const HealthRecordsAndFamilyView: React.FC<HealthRecordsAndFamilyViewProps> = ({
  patient,
  documents,
  dependents,
  language,
  theme,
  onUploadDocument,
  onToggleDocumentShare,
  onAddDependent,
  onRegisterExternalPatient
}) => {
  const th = getPatientTheme(theme);

  const [subView, setSubView] = useState<'phr' | 'upload' | 'family'>('phr');
  const [previewDoc, setPreviewDoc] = useState<PatientDocument | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Upload Document State
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<PatientDocument['category']>('prescription');
  const [providerName, setProviderName] = useState('');
  const [isExternal, setIsExternal] = useState(true);
  const [shareWithDoctor, setShareWithDoctor] = useState(true);
  const [docNotes, setDocNotes] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('');
  const [contentDataUrl, setContentDataUrl] = useState<string | undefined>(undefined);
  const [registerAsNewExternal, setRegisterAsNewExternal] = useState(false);
  const [extFullName, setExtFullName] = useState('');
  const [extPhone, setExtPhone] = useState('');
  const [extAge, setExtAge] = useState('34');

  // Family Dependent Form
  const [depName, setDepName] = useState('');
  const [depRelation, setDepRelation] = useState('Mother');
  const [depAge, setDepAge] = useState('56');
  const [depGender] = useState<'Male' | 'Female' | 'Other'>('Female');
  const [depBlood, setDepBlood] = useState('B+');
  const [caregiverName, setCaregiverName] = useState('');
  const [caregiverPhone, setCaregiverPhone] = useState('');
  const [canViewRecords, setCanViewRecords] = useState(true);
  const [canBook, setCanBook] = useState(true);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setFileType(file.type || 'application/octet-stream');
    if (!docTitle) setDocTitle(file.name.replace(/\.[^.]+$/, ''));

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setContentDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || isSaving) return;
    setIsSaving(true);
    try {
      const newDoc: PatientDocument = {
        id: `DOC-${Date.now()}`,
        patientMrin: patient.mrin,
        title: docTitle.trim(),
        category: docCategory,
        providerName: providerName.trim() || (isExternal ? 'External Clinic / Lab' : 'Vitality Hospital'),
        documentDate: new Date().toISOString().split('T')[0],
        isExternal,
        sharedWithDoctor: shareWithDoctor,
        fileName: fileName || `${docTitle.trim().toLowerCase().replace(/\s+/g, '_')}.pdf`,
        fileType: fileType || 'application/pdf',
        contentDataUrl,
        notes: docNotes.trim(),
        uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      if (registerAsNewExternal && extFullName.trim()) {
        await onRegisterExternalPatient({
          fullName: extFullName.trim(),
          age: Number(extAge || 32),
          gender: 'Male',
          bloodGroup: 'O+',
          phone: extPhone.trim() || '+880 1700-000099',
          initialDocument: newDoc
        });
      } else {
        await onUploadDocument(newDoc);
      }

      setDocTitle('');
      setProviderName('');
      setDocNotes('');
      setFileName('');
      setContentDataUrl(undefined);
      setSubView('phr');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddDependentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depName.trim() || isSaving) return;
    setIsSaving(true);
    try {
      const dep: PatientDependent = {
        id: `DEP-${Date.now()}`,
        ownerMrin: patient.mrin,
        fullName: depName.trim(),
        relation: depRelation,
        age: Number(depAge || 30),
        gender: depGender,
        bloodGroup: depBlood,
        caregiverName: caregiverName.trim() || patient.fullName,
        caregiverPhone: caregiverPhone.trim() || patient.phone,
        caregiverCanViewRecords: canViewRecords,
        caregiverCanBook: canBook,
        createdAt: new Date().toISOString().split('T')[0]
      };

      await onAddDependent(dep);
      setDepName('');
      setCaregiverName('');
      setCaregiverPhone('');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSubView('phr')}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 border ${
            subView === 'phr' ? th.pillActive : th.pillIdle
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>{tx(language, `Health Vault (${documents.length + patient.clinicLabReports.length + 1})`, `স্বাস্থ্য রেকর্ড (${documents.length + patient.clinicLabReports.length + 1})`)}</span>
        </button>

        <button
          type="button"
          onClick={() => setSubView('upload')}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 border ${
            subView === 'upload' ? th.pillActive : th.pillIdle
          }`}
        >
          <UploadCloud className="w-4 h-4" />
          <span>{tx(language, 'Upload Documents', 'রিপোর্ট আপলোড')}</span>
        </button>

        <button
          type="button"
          onClick={() => setSubView('family')}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 border ${
            subView === 'family' ? th.pillActive : th.pillIdle
          }`}
        >
          <Users className="w-4 h-4" />
          <span>{tx(language, `Family & Caregivers (${dependents.length})`, `পরিবার ও কেয়ারগিভার (${dependents.length})`)}</span>
        </button>
      </div>

      {/* CLOUD RECORD STORAGE (PHR) */}
      {subView === 'phr' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          {/* Active Visit Summary & Lab Reports */}
          <BorderGlow
            backgroundColor={th.cardBgHex}
            glowColor="170 80 45"
            borderRadius={20}
            glowIntensity={th.glowIntensity}
            className={`lg:col-span-6 p-4 sm:p-5 space-y-3 border ${th.border}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pill className="w-4 h-4 text-teal-500" />
                <h3 className={`text-sm font-extrabold ${th.textPrimary}`}>
                  {tx(language, 'Latest Visit & Active Rx', 'সর্বশেষ পরামর্শ ও প্রেসক্রিপশন')}
                </h3>
              </div>
              <span className="text-[10px] font-mono text-emerald-500 font-bold">{patient.activePrescription.prescriptionId}</span>
            </div>

            <div className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${th.subCardBg}`}>
              <div className={`font-bold ${th.textPrimary}`}>
                {tx(language, 'Diagnosis:', 'রোগ নির্ণয়:')} {patient.activePrescription.diagnosis}
              </div>
              <div className={th.textMuted}>
                {tx(language, 'Physician:', 'চিকিৎসক:')} {patient.activePrescription.doctorName} ({patient.activePrescription.prescribedDate})
              </div>
              <div className={`pt-1 ${th.textSecondary}`}>
                {tx(language, 'Medicines:', 'ওষুধসমূহ:')}{' '}
                {patient.activePrescription.medicines.map(m => `${m.medicineName} (${m.dosage})`).join(' • ')}
              </div>
            </div>

            <h4 className={`text-xs font-bold uppercase tracking-wider pt-2 ${th.textMuted}`}>
              {tx(language, `Hospital Lab Reports (${patient.clinicLabReports.length})`, `হাসপাতালের ল্যাব রিপোর্ট (${patient.clinicLabReports.length})`)}
            </h4>
            <div className="space-y-2.5">
              {patient.clinicLabReports.map(rep => (
                <div key={rep.id} className={`p-3 rounded-xl border text-xs ${th.subCardBg}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-bold ${th.textPrimary}`}>{rep.title}</span>
                    <span className="text-[10px] font-mono text-teal-500 shrink-0">{rep.date}</span>
                  </div>
                  <p className={`text-[11px] mt-1 ${th.textMuted}`}>{rep.summaryNote}</p>
                  {rep.parameters.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {rep.parameters.map(p => (
                        <span key={p.name} className={`px-2 py-0.5 rounded text-[10px] font-mono border ${th.border} ${th.textSecondary}`}>
                          {p.name}: <strong>{p.value}</strong> {p.unit}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </BorderGlow>

          {/* Uploaded Documents */}
          <BorderGlow
            backgroundColor={th.cardBgHex}
            glowColor="210 75 50"
            borderRadius={20}
            glowIntensity={th.glowIntensity}
            className={`lg:col-span-6 p-4 sm:p-5 space-y-3 border ${th.border}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-sky-500" />
                <h3 className={`text-sm font-extrabold ${th.textPrimary}`}>
                  {tx(language, `Uploaded Reports & Scans (${documents.length})`, `আপলোড করা রিপোর্ট ও স্ক্যান (${documents.length})`)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSubView('upload')}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-teal-600 text-white text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tx(language, 'Upload', 'আপলোড')}</span>
              </button>
            </div>

            {documents.length === 0 ? (
              <div className={`p-6 rounded-xl border text-center text-xs ${th.subCardBg} ${th.textMuted}`}>
                {tx(
                  language,
                  'No external files uploaded yet. Attach prior prescriptions, blood reports, or X-rays for your doctor.',
                  'এখনো কোনো ফাইল আপলোড করা হয়নি। ডাক্তারকে দেখাতে পূর্বের প্রেসক্রিপশন বা রিপোর্ট যুক্ত করুন।'
                )}
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {documents.map(doc => (
                  <div
                    key={doc.id}
                    className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs ${th.subCardBg}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-bold truncate ${th.textPrimary}`}>{doc.title}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase ${th.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200 text-slate-700'}`}>
                          {trCategory(language, doc.category)}
                        </span>
                        {doc.isExternal && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500">
                            {tx(language, 'External', 'বাইরের')}
                          </span>
                        )}
                      </div>
                      <div className={`text-[11px] mt-0.5 truncate ${th.textMuted}`}>
                        {doc.providerName} • {doc.fileName} • {doc.documentDate}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleDocumentShare(doc.id, !doc.sharedWithDoctor)}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border ${
                          doc.sharedWithDoctor
                            ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                            : th.pillIdle
                        }`}
                      >
                        <Share2 className="w-3 h-3" />
                        <span>
                          {doc.sharedWithDoctor
                            ? tx(language, 'Shared w/ MD', 'ডাক্তারকে শেয়ার করা')
                            : tx(language, 'Private', 'ব্যক্তিগত')}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className={`min-h-[34px] p-2 rounded-lg border ${th.pillIdle}`}
                        title={tx(language, 'Preview File', 'ফাইল দেখুন')}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </BorderGlow>
        </div>
      )}

      {/* UPLOAD DOCUMENT */}
      {subView === 'upload' && (
        <BorderGlow
          backgroundColor={th.cardBgHex}
          glowColor="170 80 48"
          borderRadius={20}
          glowIntensity={th.glowIntensity}
          className={`p-5 sm:p-6 max-w-3xl border ${th.border}`}
        >
          <h3 className={`text-base font-extrabold mb-1 ${th.textPrimary}`}>
            {tx(language, 'Upload External & Pre-Visit Documents', 'রিপোর্ট ও প্রেসক্রিপশন আপলোড')}
          </h3>
          <p className={`text-xs mb-4 ${th.textMuted}`}>
            {tx(
              language,
              'Attach outside prescriptions, scan images, or lab PDFs so your doctor can review them before consultation.',
              'বাইরের হাসপাতালের প্রেসক্রিপশন, এক্স-রে বা রক্ত পরীক্ষার রিপোর্ট এখানে যুক্ত করুন।'
            )}
          </p>

          <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block font-bold mb-1 ${th.textMuted}`}>{tx(language, 'Document Title *', 'নথির শিরোনাম *')}</label>
                <input
                  type="text"
                  required
                  value={docTitle}
                  onChange={e => setDocTitle(e.target.value)}
                  placeholder={tx(language, 'e.g., Outside Echo Report / Prior Rx', 'যেমন: বাইরের ইকো রিপোর্ট / পূর্বের প্রেসক্রিপশন')}
                  className={`w-full min-h-[42px] px-3 py-2.5 rounded-xl border text-sm ${th.inputBg}`}
                />
              </div>
              <div>
                <label className={`block font-bold mb-1 ${th.textMuted}`}>{tx(language, 'Category', 'ধরন')}</label>
                <select
                  value={docCategory}
                  onChange={e => setDocCategory(e.target.value as PatientDocument['category'])}
                  className={`w-full min-h-[42px] px-3 py-2.5 rounded-xl border text-sm ${th.inputBg}`}
                >
                  <option value="prescription">{trCategory(language, 'prescription')}</option>
                  <option value="lab_report">{trCategory(language, 'lab_report')}</option>
                  <option value="radiology">{trCategory(language, 'radiology')}</option>
                  <option value="external">{trCategory(language, 'external')}</option>
                  <option value="vaccination">{trCategory(language, 'vaccination')}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block font-bold mb-1 ${th.textMuted}`}>{tx(language, 'Clinic or Lab Name', 'ক্লিনিক বা ল্যাবের নাম')}</label>
                <input
                  type="text"
                  value={providerName}
                  onChange={e => setProviderName(e.target.value)}
                  placeholder={tx(language, 'e.g., Popular Diagnostic / External Clinic', 'যেমন: পপুলার ডায়াগনস্টিক / বাইরের ক্লিনিক')}
                  className={`w-full min-h-[42px] px-3 py-2.5 rounded-xl border text-sm ${th.inputBg}`}
                />
              </div>
              <div>
                <label className={`block font-bold mb-1 ${th.textMuted}`}>{tx(language, 'Select File (Image / PDF)', 'ফাইল নির্বাচন করুন (ছবি / PDF)')}</label>
                <input
                  type="file"
                  accept="image/*,.pdf,.txt,.csv"
                  onChange={handleFileChange}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs ${th.inputBg}`}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
              <label className={`flex items-center gap-2 font-semibold cursor-pointer ${th.textSecondary}`}>
                <input type="checkbox" checked={isExternal} onChange={e => setIsExternal(e.target.checked)} />
                <span>{tx(language, 'External Record', 'বাইরের রেকর্ড')}</span>
              </label>
              <label className="flex items-center gap-2 text-teal-500 font-semibold cursor-pointer">
                <input type="checkbox" checked={shareWithDoctor} onChange={e => setShareWithDoctor(e.target.checked)} />
                <span>{tx(language, 'Share with Doctor before visit', 'ডাক্তারকে আগে থেকেই দেখান')}</span>
              </label>
              <label className="flex items-center gap-2 text-amber-500 font-semibold cursor-pointer">
                <input type="checkbox" checked={registerAsNewExternal} onChange={e => setRegisterAsNewExternal(e.target.checked)} />
                <span>{tx(language, 'Create New External Profile', 'নতুন বহিরাগত অ্যাকাউন্ট তৈরি করুন')}</span>
              </label>
            </div>

            {registerAsNewExternal && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
                <input
                  type="text"
                  placeholder={tx(language, 'Your Full Name *', 'আপনার পূর্ণ নাম *')}
                  value={extFullName}
                  onChange={e => setExtFullName(e.target.value)}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`}
                />
                <input
                  type="tel"
                  placeholder={tx(language, 'Mobile Phone', 'মোবাইল নম্বর')}
                  value={extPhone}
                  onChange={e => setExtPhone(e.target.value)}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`}
                />
                <input
                  type="number"
                  placeholder={tx(language, 'Age', 'বয়স')}
                  value={extAge}
                  onChange={e => setExtAge(e.target.value)}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <UploadCloud className="w-4 h-4" />
              <span>{tx(language, 'Save to Health Vault', 'স্বাস্থ্য ভল্টে সংরক্ষণ করুন')}</span>
            </button>
          </form>
        </BorderGlow>
      )}

      {/* FAMILY DEPENDENTS */}
      {subView === 'family' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          <BorderGlow
            backgroundColor={th.cardBgHex}
            glowColor="170 75 48"
            borderRadius={20}
            glowIntensity={th.glowIntensity}
            className={`lg:col-span-5 p-4 sm:p-5 border ${th.border}`}
          >
            <h3 className={`text-sm font-extrabold mb-3 ${th.textPrimary}`}>
              {tx(language, 'Add Family Member & Caregiver', 'পরিবারের সদস্য ও কেয়ারগিভার যুক্ত করুন')}
            </h3>
            <form onSubmit={handleAddDependentSubmit} className="space-y-3 text-xs">
              <input
                type="text"
                required
                placeholder={tx(language, 'Family Member Full Name *', 'সদস্যের পূর্ণ নাম *')}
                value={depName}
                onChange={e => setDepName(e.target.value)}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select value={depRelation} onChange={e => setDepRelation(e.target.value)} className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-sm ${th.inputBg}`}>
                  <option value="Mother">{trCategory(language, 'Mother')}</option>
                  <option value="Father">{trCategory(language, 'Father')}</option>
                  <option value="Spouse">{trCategory(language, 'Spouse')}</option>
                  <option value="Child">{trCategory(language, 'Child')}</option>
                  <option value="Sibling">{trCategory(language, 'Sibling')}</option>
                </select>
                <input type="number" value={depAge} onChange={e => setDepAge(e.target.value)} className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-sm ${th.inputBg}`} />
                <select value={depBlood} onChange={e => setDepBlood(e.target.value)} className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-sm ${th.inputBg}`}>
                  <option value="O+">O+</option><option value="A+">A+</option><option value="B+">B+</option><option value="AB+">AB+</option><option value="O-">O-</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input type="text" placeholder={tx(language, 'Caregiver Name', 'কেয়ারগিভারের নাম')} value={caregiverName} onChange={e => setCaregiverName(e.target.value)} className={`min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`} />
                <input type="tel" placeholder={tx(language, 'Caregiver Mobile', 'কেয়ারগিভারের মোবাইল')} value={caregiverPhone} onChange={e => setCaregiverPhone(e.target.value)} className={`min-h-[42px] px-3 py-2 rounded-xl border text-sm ${th.inputBg}`} />
              </div>
              <div className={`space-y-1.5 pt-1 ${th.textSecondary}`}>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={canViewRecords} onChange={e => setCanViewRecords(e.target.checked)} />
                  <span>{tx(language, 'Allow viewing shared prescriptions & lab reports', 'প্রেসক্রিপশন ও রিপোর্ট দেখার অনুমতি দিন')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={canBook} onChange={e => setCanBook(e.target.checked)} />
                  <span>{tx(language, 'Allow booking doctor & lab visits', 'ডাক্তার ও ল্যাব বুক করার অনুমতি দিন')}</span>
                </label>
              </div>
              <button
                type="submit"
                disabled={isSaving}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black disabled:opacity-50"
              >
                {tx(language, 'Add Family Member', 'পরিবারের সদস্য যুক্ত করুন')}
              </button>
            </form>
          </BorderGlow>

          <BorderGlow
            backgroundColor={th.cardBgHex}
            glowColor="200 75 50"
            borderRadius={20}
            glowIntensity={th.glowIntensity}
            className={`lg:col-span-7 p-4 sm:p-5 border ${th.border}`}
          >
            <h3 className={`text-sm font-extrabold mb-3 ${th.textPrimary}`}>
              {tx(language, `Linked Family Profiles (${dependents.length})`, `সংযুক্ত পারিবারিক প্রোফাইল (${dependents.length})`)}
            </h3>
            <div className="space-y-2.5">
              {dependents.length === 0 ? (
                <div className={`p-6 rounded-xl border text-xs text-center ${th.subCardBg} ${th.textMuted}`}>
                  {tx(
                    language,
                    `No family members linked under ${patient.fullName} yet.`,
                    `${patient.fullName}-এর সাথে এখনো কোনো পারিবারিক সদস্য যুক্ত হয়নি।`
                  )}
                </div>
              ) : (
                dependents.map(d => (
                  <div key={d.id} className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${th.subCardBg}`}>
                    <div>
                      <div className={`font-extrabold flex items-center gap-2 flex-wrap ${th.textPrimary}`}>
                        <span>{d.fullName}</span>
                        <span className="px-2 py-0.5 rounded bg-teal-500/20 text-teal-500 text-[10px]">
                          {trCategory(language, d.relation)}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500 text-[10px] font-mono">{d.bloodGroup}</span>
                      </div>
                      <div className={`text-[11px] mt-1 ${th.textMuted}`}>
                        {tx(language, 'Caregiver', 'কেয়ারগিভার')}: <strong>{d.caregiverName}</strong> ({d.caregiverPhone})
                      </div>
                    </div>
                    <div className="flex sm:flex-col gap-1.5 sm:text-right text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-bold">
                        {d.caregiverCanViewRecords ? tx(language, 'Records Shared', 'রিপোর্ট শেয়ারকৃত') : tx(language, 'Records Private', 'গোপন')}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-500 font-bold">
                        {d.caregiverCanBook ? tx(language, 'Can Book', 'বুকিং অনুমোদিত') : tx(language, 'Read Only', 'শুধু দেখা')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </BorderGlow>
        </div>
      )}

      {/* Document Lightbox */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className={`border rounded-3xl max-w-xl w-full p-5 space-y-3 max-h-[90dvh] overflow-y-auto ${th.modalBg}`}>
            <div className={`flex items-center justify-between border-b pb-2 ${th.border}`}>
              <div className="min-w-0 pr-2">
                <h4 className={`text-sm font-extrabold truncate ${th.textPrimary}`}>{previewDoc.title}</h4>
                <p className={`text-[11px] truncate ${th.textMuted}`}>{previewDoc.providerName} • {previewDoc.fileName}</p>
              </div>
              <button type="button" onClick={() => setPreviewDoc(null)} className={`p-2 rounded-lg border ${th.pillIdle}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewDoc.contentDataUrl && previewDoc.fileType.startsWith('image/') ? (
              <img src={previewDoc.contentDataUrl} alt={previewDoc.title} className="w-full max-h-96 object-contain rounded-xl bg-black" />
            ) : (
              <div className={`p-6 rounded-xl border text-xs ${th.subCardBg} ${th.textSecondary}`}>
                {tx(language, 'Stored File:', 'সংরক্ষিত ফাইল:')} <strong>{previewDoc.fileName}</strong> ({previewDoc.fileType}).
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
