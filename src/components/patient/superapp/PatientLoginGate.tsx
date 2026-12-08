import React, { useEffect, useState } from 'react';
import {
  ShieldCheck, Mail, KeyRound, ArrowRight, UserPlus, Sparkles,
  Lock, Search, Languages, Sun, Moon, Eye, EyeOff
} from 'lucide-react';
import DarkVeil from '../../reactbits/DarkVeil';
import BorderGlow from '../../reactbits/BorderGlow';
import { INITIAL_PATIENTS } from '../../../data/patientsDatabase';
import {
  PatientLoginAccountHint,
  PatientPortalBundle,
  fetchPatientLoginAccounts,
  loginPatientPortalApi,
  registerExternalPatientApi
} from '../../../services/hospitalApi';
import { PatientLang, PatientTheme, getPatientTheme, tx } from './patientI18nAndTheme';

interface PatientLoginGateProps {
  preselectedIdentifier?: string;
  language: PatientLang;
  theme: PatientTheme;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onAuthenticated: (bundle: PatientPortalBundle) => void;
}

export const PatientLoginGate: React.FC<PatientLoginGateProps> = ({
  preselectedIdentifier,
  language,
  theme,
  onToggleLanguage,
  onToggleTheme,
  onAuthenticated
}) => {
  const th = getPatientTheme(theme);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.overflowX = 'clip';
      document.body.style.overflowX = 'clip';
      document.body.style.backgroundColor = th.isDark ? '#060911' : '#F3F8F7';
      document.body.style.color = th.isDark ? '#f1f5f9' : '#0f172a';
    }
  }, [th.isDark]);

  const [accounts, setAccounts] = useState<PatientLoginAccountHint[]>(
    INITIAL_PATIENTS.map(p => ({ mrin: p.mrin, fullName: p.fullName, email: p.email }))
  );
  const [identifier, setIdentifier] = useState<string>(
    preselectedIdentifier || INITIAL_PATIENTS[0].email
  );
  const [password, setPassword] = useState<string>('0000');
  const [showPin, setShowPin] = useState(false);
  const [accountFilter, setAccountFilter] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const [showExternalRegister, setShowExternalRegister] = useState(false);
  const [extName, setExtName] = useState('');
  const [extPhone, setExtPhone] = useState('');
  const [extAge, setExtAge] = useState('30');

  useEffect(() => {
    fetchPatientLoginAccounts().then(list => {
      if (list && list.length > 0) {
        setAccounts(list);
      }
    });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    const res = await loginPatientPortalApi(identifier, password);
    setIsLoading(false);

    if ('error' in res) {
      setError(
        language === 'BN'
          ? 'সঠিক ইমেইল/MRIN অথবা পাসওয়ার্ড (0000) দিন।'
          : res.error
      );
      return;
    }
    onAuthenticated(res.bundle);
  };

  const handleExternalCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extName.trim()) return;
    setError(null);
    setIsLoading(true);
    const bundle = await registerExternalPatientApi({
      fullName: extName.trim(),
      age: Number(extAge || 30),
      gender: 'Male',
      bloodGroup: 'O+',
      phone: extPhone.trim() || '+880 1700-000099'
    });
    setIsLoading(false);
    if (bundle) {
      onAuthenticated(bundle);
    } else {
      setError(
        tx(
          language,
          'Could not create your health profile right now. Please try again.',
          'এই মুহূর্তে নতুন প্রোফাইল তৈরি করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
        )
      );
    }
  };

  const filteredAccounts = accounts.filter(acc => {
    const q = accountFilter.toLowerCase().trim();
    if (!q) return true;
    return (
      acc.fullName.toLowerCase().includes(q) ||
      acc.email.toLowerCase().includes(q) ||
      acc.mrin.toLowerCase().includes(q)
    );
  });

  return (
    <div
      style={{
        backgroundColor: th.isDark ? '#060911' : '#F3F8F7',
        color: th.isDark ? '#f1f5f9' : '#0f172a'
      }}
      className={`min-h-[100dvh] ${th.pageBg} flex flex-col justify-start lg:justify-center p-3 sm:p-6 md:p-8 relative overflow-x-hidden transition-colors`}
    >
      {th.isDark && (
        <>
          <div className="fixed inset-0 z-0 opacity-65 pointer-events-none">
            <DarkVeil color="#0d9488" grain={0.03} speed={0.4} warp={0.2} />
          </div>
          <div className="fixed inset-0 z-0 bg-gradient-to-b from-slate-950/60 via-slate-950/45 to-[#060911]/95 pointer-events-none" />
        </>
      )}

      <div className="relative z-10 w-full max-w-5xl mx-auto space-y-4">
        {/* Top Mobile-Friendly Language & Theme Bar */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2.5 py-1 rounded-xl bg-teal-600 text-white font-black text-xs shadow whitespace-nowrap shrink-0">
              Vitality-OS
            </span>
            <span className={`text-xs font-bold truncate ${th.textSecondary}`}>
              {tx(language, 'Vitality Care', 'ভাইটালিটি কেয়ার')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={tx(language, 'Switch theme', 'থিম পরিবর্তন করুন')}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${th.pillIdle}`}
            >
              {th.isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
              <span className="hidden xs:inline">{th.isDark ? tx(language, 'Light', 'লাইট') : tx(language, 'Dark', 'ডার্ক')}</span>
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${th.pillIdle}`}
            >
              <Languages className="w-4 h-4 text-teal-500" />
              <span>{language === 'EN' ? 'বাংলা' : 'English'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Sign In Card */}
          <div className="lg:col-span-6 flex">
            <BorderGlow
              backgroundColor={th.cardBgHex}
              glowColor="170 80 48"
              borderRadius={24}
              glowIntensity={th.glowIntensity}
              animated={th.isDark}
              className={`w-full p-5 sm:p-7 shadow-xl flex flex-col justify-between border ${th.border}`}
            >
              <div>
                <div className={`flex items-center gap-3 pb-4 border-b ${th.border}`}>
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-500 text-slate-950 flex items-center justify-center font-black shadow-md shrink-0">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-500/15 border border-teal-500/30 ${th.isDark ? 'text-teal-300' : 'text-teal-700'}`}>
                      {tx(language, 'Patient App', 'রোগী অ্যাপ')}
                    </span>
                    <h1 className={`text-lg sm:text-2xl font-black mt-0.5 ${th.textPrimary}`}>
                      {tx(language, 'Skip the queue — view your reports', 'লাইনে দাঁড়ানো ছাড়াই আপনার রিপোর্ট দেখুন')}
                    </h1>
                  </div>
                </div>

                {!showExternalRegister ? (
                  <form onSubmit={handleLogin} className="mt-5 space-y-4">
                    <div>
                      <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${th.textMuted}`}>
                        {tx(language, 'Patient Email or MRIN', 'রোগীর ইমেইল বা MRIN নম্বর')}
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-teal-500 absolute left-3.5 top-3.5" />
                        <input
                          type="text"
                          required
                          value={identifier}
                          onChange={e => setIdentifier(e.target.value)}
                          placeholder={tx(language, 'e.g. rafiqul@vitality.bd or MRIN-50101', 'যেমন: rafiqul@vitality.bd অথবা MRIN-50101')}
                          className={`w-full min-h-[44px] pl-10 pr-3 py-2.5 rounded-xl border text-sm focus:outline-none focus:border-teal-500 ${th.inputBg}`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${th.textMuted}`}>
                        {tx(language, 'Patient PIN / Password', 'রোগীর পিন / পাসওয়ার্ড')}
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-teal-500 absolute left-3.5 top-3.5" />
                        <input
                          type={showPin ? 'text' : 'password'}
                          required
                          inputMode="numeric"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder={tx(language, 'Enter password (0000)', 'পাসওয়ার্ড দিন (0000)')}
                          className={`w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-xl border text-sm font-mono tracking-widest focus:outline-none focus:border-teal-500 ${th.inputBg}`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPin(s => !s)}
                          aria-label={showPin ? tx(language, 'Hide PIN', 'পিন লুকান') : tx(language, 'Show PIN', 'পিন দেখুন')}
                          className={`absolute right-2.5 top-2 p-2 rounded-lg ${th.textMuted}`}
                        >
                          {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <p className={`text-[11px] mt-1.5 ${th.textMuted}`}>
                        {tx(language, 'Standard PIN for all patient accounts:', 'সকল রোগী অ্যাকাউন্টের সাধারণ পিন:')}{' '}
                        <code className="text-teal-500 font-bold">0000</code>
                      </p>
                    </div>

                    {error && (
                      <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-500 text-xs font-semibold">
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full min-h-[48px] py-3 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black text-sm shadow-lg flex items-center justify-center gap-2 transition disabled:opacity-50"
                    >
                      <Lock className="w-4 h-4" />
                      <span>
                        {isLoading
                          ? tx(language, 'Signing in...', 'লগইন হচ্ছে...')
                          : tx(language, 'Sign In & View My Records', 'সাইন ইন করে রিপোর্ট দেখুন')}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleExternalCreate} className="mt-5 space-y-3.5 text-sm">
                    <div className={`p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 text-xs font-medium ${th.isDark ? 'text-teal-300' : 'text-teal-700'}`}>
                      {tx(
                        language,
                        'New to Vitality Care? Create a personal health profile right away (PIN: 0000).',
                        'নতুন রোগী? এখনই আপনার ব্যক্তিগত স্বাস্থ্য প্রোফাইল তৈরি করুন (পিন: 0000)।'
                      )}
                    </div>
                    <input
                      type="text"
                      required
                      placeholder={tx(language, 'Full Name *', 'পূর্ণ নাম *')}
                      value={extName}
                      onChange={e => setExtName(e.target.value)}
                      className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl border text-sm ${th.inputBg}`}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="tel"
                        placeholder={tx(language, 'Mobile Phone', 'মোবাইল নম্বর')}
                        value={extPhone}
                        onChange={e => setExtPhone(e.target.value)}
                        className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-sm ${th.inputBg}`}
                      />
                      <input
                        type="number"
                        placeholder={tx(language, 'Age', 'বয়স')}
                        value={extAge}
                        onChange={e => setExtAge(e.target.value)}
                        className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-sm ${th.inputBg}`}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full min-h-[48px] py-3 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-sm"
                    >
                      {tx(language, 'Create Account & Enter', 'অ্যাকাউন্ট তৈরি করে প্রবেশ করুন')}
                    </button>
                  </form>
                )}
              </div>

              <div className={`mt-5 pt-4 border-t ${th.border} flex items-center justify-between gap-2 text-xs`}>
                <button
                  type="button"
                  onClick={() => setShowExternalRegister(s => !s)}
                  className="text-teal-500 hover:text-teal-400 font-bold flex items-center gap-1.5 min-h-[36px]"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>
                    {showExternalRegister
                      ? tx(language, 'Back to Sign In', 'লগইনে ফিরে যান')
                      : tx(language, 'New User? Create Health Profile', 'নতুন রোগী? প্রোফাইল তৈরি করুন')}
                  </span>
                </button>
              </div>
            </BorderGlow>
          </div>

          {/* Quick Patient Selector */}
          <div className="lg:col-span-6 flex">
            <BorderGlow
              backgroundColor={th.cardBgHex}
              glowColor="200 75 52"
              borderRadius={24}
              glowIntensity={th.glowIntensity * 0.85}
              className={`w-full p-5 sm:p-6 flex flex-col border ${th.border}`}
            >
              <div className="flex items-center justify-between mb-3 gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-500">
                    {tx(language, `Patient Directory (${accounts.length})`, `রোগীর তালিকা (${accounts.length})`)}
                  </span>
                  <h2 className={`text-sm sm:text-base font-extrabold ${th.textPrimary}`}>
                    {tx(language, 'Tap Any Patient to Autofill (PIN: 0000)', 'অটোফিল করতে যেকোনো রোগীর নামে ট্যাপ করুন (পিন: 0000)')}
                  </h2>
                </div>
                <Sparkles className="w-5 h-5 text-teal-500 shrink-0" />
              </div>

              <div className="relative mb-3">
                <Search className={`w-4 h-4 ${th.textMuted} absolute left-3 top-3`} />
                <input
                  type="text"
                  value={accountFilter}
                  onChange={e => setAccountFilter(e.target.value)}
                  placeholder={tx(language, 'Search name, email, or MRIN...', 'নাম, ইমেইল বা MRIN খুঁজুন...')}
                  className={`w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border text-sm ${th.inputBg}`}
                />
              </div>

              <div className="space-y-2 max-h-72 sm:max-h-80 overflow-y-auto pr-1">
                {filteredAccounts.map(acc => {
                  const selected =
                    acc.email.toLowerCase() === identifier.toLowerCase() ||
                    acc.mrin.toLowerCase() === identifier.toLowerCase();
                  return (
                    <button
                      key={acc.mrin}
                      type="button"
                      onClick={() => {
                        setIdentifier(acc.email);
                        setPassword('0000');
                        setShowExternalRegister(false);
                      }}
                      className={`w-full min-h-[52px] p-3 rounded-xl border text-left transition flex items-center justify-between gap-2 text-xs ${
                        selected
                          ? 'bg-teal-500/15 border-teal-500 ring-1 ring-teal-500/30'
                          : `${th.subCardBg} hover:border-teal-400/50`
                      }`}
                    >
                      <div className="min-w-0">
                        <div className={`font-bold truncate ${th.textPrimary}`}>{acc.fullName}</div>
                        <div className="text-[11px] font-mono text-teal-500 truncate">{acc.email}</div>
                      </div>
                      <div className="text-right font-mono text-[10px] shrink-0">
                        <span className={`block px-2 py-0.5 rounded font-bold ${th.isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-200 text-slate-800'}`}>
                          {acc.mrin}
                        </span>
                        <span className={`mt-0.5 block ${th.textMuted}`}>PIN: 0000</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </BorderGlow>
          </div>
        </div>
      </div>
    </div>
  );
};
