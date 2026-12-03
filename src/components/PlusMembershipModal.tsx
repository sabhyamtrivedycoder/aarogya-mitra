import React, { useState } from 'react';
import { Bell, CalendarCheck, CheckCircle2, Crown, Users, Video, X } from 'lucide-react';

interface PlusMembershipModalProps {
  isOpen: boolean;
  initialTab: 'plus' | 'call';
  onClose: () => void;
}

export const PlusMembershipModal: React.FC<PlusMembershipModalProps> = ({
  isOpen,
  initialTab,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'plus' | 'call'>(initialTab);
  const [patientName, setPatientName] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('Next Available (Within 15 mins)');
  const [selectedLang, setSelectedLang] = useState('Hindi / Hinglish');
  const [confirmedPlan, setConfirmedPlan] = useState<'plus' | 'call' | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setConfirmedPlan(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Aarogya Mitra Plus and Live Call Booking"
    >
      <div className="bg-white border border-[#dce5df] rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-[#edf2ee] pb-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#ecfdf5] text-[#059669] flex items-center justify-center">
              {activeTab === 'call' ? <Video className="w-4 h-4" /> : <Crown className="w-4 h-4" />}
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                {activeTab === 'call'
                  ? 'Book 1-on-1 Expert Call (Rs 99)'
                  : 'Aarogya Mitra Plus (Rs 49/month)'}
              </h2>
              <p className="text-[11px] text-[#52635e]">
                All-India primary guidance & family care storage
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-2 rounded-full hover:bg-[#f2f6f3] text-[#52635e] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#f4f7f5] border border-[#dce5df]">
          <button
            type="button"
            onClick={() => {
              setActiveTab('call');
              setConfirmedPlan(null);
            }}
            className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'call' ? 'bg-[#059669] text-white' : 'text-[#52635e]'
            }`}
          >
            Expert Call (Rs 99)
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('plus');
              setConfirmedPlan(null);
            }}
            className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'plus' ? 'bg-[#0F172A] text-white' : 'text-[#52635e]'
            }`}
          >
            Plus Family (Rs 49/mo)
          </button>
        </div>

        {confirmedPlan ? (
          <div className="rounded-2xl border border-[#a7f3d0] bg-[#ecfdf5] p-5 space-y-2 text-center">
            <CheckCircle2 className="w-10 h-10 text-[#059669] mx-auto" />
            <h3 className="font-semibold text-base text-[#065f46]">
              {confirmedPlan === 'call'
                ? 'Expert Call Slot Reserved (Demo Flow)'
                : 'Aarogya Mitra Plus Activated (Demo Flow)'}
            </h3>
            <p className="text-xs text-[#394a45] leading-relaxed">
              {confirmedPlan === 'call'
                ? `Booked for ${patientName || 'Patient'} (${selectedLang}) — Slot: ${preferredSlot}. Emergency 108/104 always remains free.`
                : 'Family profile vault and daily hydration/symptom check-in reminders enabled.'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 min-h-[44px] px-5 py-2 rounded-xl bg-[#059669] text-white text-xs font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : activeTab === 'call' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setConfirmedPlan('call');
            }}
            className="space-y-3.5 text-sm"
          >
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#0F172A]">Patient Name</span>
              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="e.g., Ramesh Kumar"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#dce5df] text-sm"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#0F172A]">Preferred Language</span>
                <select
                  value={selectedLang}
                  onChange={(e) => setSelectedLang(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#dce5df] bg-white text-xs"
                >
                  <option>Hindi / Hinglish</option>
                  <option>English</option>
                  <option>Bengali</option>
                  <option>Marathi</option>
                  <option>Tamil</option>
                  <option>Telugu</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#0F172A]">Time Slot</span>
                <select
                  value={preferredSlot}
                  onChange={(e) => setPreferredSlot(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#dce5df] bg-white text-xs"
                >
                  <option>Next Available (Within 15 mins)</option>
                  <option>Today Evening (5 PM - 7 PM)</option>
                  <option>Tomorrow Morning (9 AM - 11 AM)</option>
                </select>
              </label>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <CalendarCheck className="w-4 h-4" />
              <span>Confirm 10-Min Call Booking (Rs 99)</span>
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#fde68a] bg-[#fffbeb] p-4 space-y-2.5 text-xs text-[#41534e]">
              <div className="flex items-start gap-2">
                <Users className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                <span>Store allergy, pregnancy, and chronic illness profiles for up to 6 family members.</span>
              </div>
              <div className="flex items-start gap-2">
                <Bell className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                <span>Automated daily hydration, temperature-log, and PHC follow-up reminders.</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConfirmedPlan('plus')}
              className="w-full min-h-[48px] rounded-xl bg-[#0F172A] hover:bg-[#1e293b] text-white text-sm font-semibold cursor-pointer"
            >
              Activate Family Plan Preview (Rs 49/month)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
