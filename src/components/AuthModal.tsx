import React, { useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { CHRONIC_CONDITION_OPTIONS, COMMON_ALLERGY_OPTIONS } from '../../shared/regions';
import type { AgeGroup, AuthUser, FamilyMemberProfile } from '../../shared/types';
import {
  createAuthSession,
  createPreviewOtp,
  normalizeIndianPhone,
  saveAuthUser,
} from '../services/authService';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUser | null;
  onChangeUser: (user: AuthUser | null) => void;
  familyProfiles: FamilyMemberProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onUpdateProfiles: (next: FamilyMemberProfile[]) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  user,
  onChangeUser,
  familyProfiles,
  activeProfileId,
  onSelectProfile,
  onUpdateProfiles,
}) => {
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [otpExpected, setOtpExpected] = useState<string | null>(null);
  const [otpEntered, setOtpEntered] = useState('');
  const [oauthNameInput, setOauthNameInput] = useState('');

  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRelation, setNewMemberRelation] = useState('Parent');
  const [newMemberAge, setNewMemberAge] = useState<AgeGroup>('older_adult_60_plus');

  if (!isOpen) return null;

  const activeProfile =
    familyProfiles.find((p) => p.id === activeProfileId) ?? familyProfiles[0];

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = normalizeIndianPhone(phoneInput);
    if (!formatted) {
      setPhoneError('Enter a valid 10-digit Indian mobile number (starting with 6-9).');
      return;
    }
    setPhoneError(null);
    setOtpExpected(createPreviewOtp());
    setOtpEntered('');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = normalizeIndianPhone(phoneInput);
    if (!formatted || !otpExpected) return;
    if (otpEntered.trim() !== otpExpected) {
      setPhoneError('OTP code did not match. Please enter the 6-digit code shown above.');
      return;
    }
    setPhoneError(null);
    const created = createAuthSession({
      provider: 'phone',
      displayName: oauthNameInput.trim() || `Member (${formatted.slice(-4)})`,
      contact: formatted,
    });
    onChangeUser(created);
    setOtpExpected(null);
  };

  const handleSocialSignIn = (provider: 'google' | 'apple') => {
    const cleanName =
      oauthNameInput.trim() ||
      (provider === 'google' ? 'Aarogya Google User' : 'Aarogya Apple User');
    const created = createAuthSession({
      provider,
      displayName: cleanName,
      contact:
        provider === 'google'
          ? 'google-oauth-preview@aarogyamitra.in'
          : 'apple-id-preview@privaterelay.aarogyamitra.in',
    });
    onChangeUser(created);
  };

  const toggleConditionOnActive = (cond: string) => {
    if (!activeProfile) return;
    const exists = activeProfile.chronicConditions.includes(cond);
    const updated = familyProfiles.map((p) =>
      p.id === activeProfile.id
        ? {
            ...p,
            chronicConditions: exists
              ? p.chronicConditions.filter((c) => c !== cond)
              : [...p.chronicConditions, cond],
          }
        : p,
    );
    onUpdateProfiles(updated);
  };

  const toggleAllergyOnActive = (allergy: string) => {
    if (!activeProfile) return;
    const exists = activeProfile.allergies.includes(allergy);
    const updated = familyProfiles.map((p) =>
      p.id === activeProfile.id
        ? {
            ...p,
            allergies: exists
              ? p.allergies.filter((a) => a !== allergy)
              : [...p.allergies, allergy],
          }
        : p,
    );
    onUpdateProfiles(updated);
  };

  const handleAddFamilyMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    const next: FamilyMemberProfile = {
      id: `fam-${Date.now().toString(36)}`,
      name: newMemberName.trim(),
      relation: newMemberRelation,
      ageGroup: newMemberAge,
      isPregnant: false,
      chronicConditions: [],
      allergies: [],
    };
    const updated = [...familyProfiles, next];
    onUpdateProfiles(updated);
    onSelectProfile(next.id);
    setNewMemberName('');
  };

  const handleDeleteMember = (id: string) => {
    if (familyProfiles.length <= 1) return;
    const remaining = familyProfiles.filter((p) => p.id !== id);
    onUpdateProfiles(remaining);
    if (activeProfileId === id) {
      onSelectProfile(remaining[0].id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account Sign In and Family Health Vault"
    >
      <div className="bg-white border border-[#dce5df] rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5">
        {/* Header with New Brand Logo */}
        <div className="flex items-center justify-between border-b border-[#edf2ee] pb-3.5">
          <div className="flex items-center gap-3">
            <img
              src="./favicon.png"
              alt="Aarogya Mitra"
              className="w-10 h-10 rounded-xl shadow-xs"
            />
            <div>
              <h2 className="font-display text-xl text-[#0F172A]">
                {user ? 'Patient Account & Family Health Vault' : 'Sign In to Aarogya Mitra'}
              </h2>
              <p className="text-xs text-[#52635e]">
                Save family conditions & drug allergies to prevent misdiagnosis
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-2 rounded-full hover:bg-[#f2f6f3] text-[#52635e] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Always-Free Emergency Notice */}
        <div className="rounded-2xl bg-[#ecfdf5] border border-[#a7f3d0] p-3 flex items-start gap-2.5 text-xs text-[#065f46]">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#059669]" />
          <span>
            Emergency triage & 108/104 calls never require login. Signing in syncs your family allergies and chronic risk profile locally on-device.
          </span>
        </div>

        {!user ? (
          <div className="space-y-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#0F172A]">
                Display Name (Optional)
              </span>
              <input
                type="text"
                value={oauthNameInput}
                onChange={(e) => setOauthNameInput(e.target.value)}
                placeholder="e.g., Sabhyam / Asha Devi"
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#dce5df] text-sm"
              />
            </label>

            {/* Google & Apple Sign In Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSocialSignIn('google')}
                className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#dce5df] hover:border-[#059669] bg-white hover:bg-[#f9fbfa] text-sm font-semibold text-[#0F172A] flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <button
                type="button"
                onClick={() => handleSocialSignIn('apple')}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1e293b] text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
                </svg>
                <span>Continue with Apple</span>
              </button>
            </div>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#dce5df]" />
              <span className="shrink mx-3 text-[11px] font-semibold uppercase text-[#52635e]">
                Or Phone Number + OTP
              </span>
              <div className="flex-grow border-t border-[#dce5df]" />
            </div>

            {!otpExpected ? (
              <form onSubmit={handleSendOtp} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="min-h-[46px] px-3 rounded-xl border border-[#dce5df] bg-[#f7faf8] text-sm font-mono-tech font-semibold text-[#0F172A] flex items-center">
                    +91
                  </span>
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="flex-1 min-h-[46px] px-3 rounded-xl border border-[#dce5df] text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[46px] px-4 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Send OTP</span>
                  </button>
                </div>
                {phoneError && <p className="text-xs text-[#DC2626]">{phoneError}</p>}
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="rounded-2xl border border-[#a7f3d0] bg-[#ecfdf5] p-3.5 space-y-2.5">
                <p className="text-xs font-medium text-[#065f46]">
                  Sandbox OTP Code for {normalizeIndianPhone(phoneInput)}:{' '}
                  <span className="font-mono-tech font-bold text-[#0F172A]">{otpExpected}</span>
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={otpEntered}
                    onChange={(e) => setOtpEntered(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#dce5df] bg-white font-mono-tech text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 rounded-xl bg-[#059669] text-white text-xs font-semibold cursor-pointer"
                  >
                    Verify & Sign In
                  </button>
                </div>
                {phoneError && <p className="text-xs text-[#DC2626]">{phoneError}</p>}
              </form>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[42px] rounded-xl border border-[#dce5df] text-xs font-semibold text-[#52635e] hover:text-[#0F172A] cursor-pointer"
            >
              Continue as Guest Without Sign-In
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Signed-in Account Strip */}
            <div className="rounded-2xl border border-[#dce5df] bg-[#f7faf8] p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#059669]" />
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">{user.displayName}</p>
                  <p className="text-[11px] font-mono-tech text-[#52635e]">
                    {user.provider.toUpperCase()} • {user.contact}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  saveAuthUser(null);
                  onChangeUser(null);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#dce5df] bg-white text-xs font-semibold text-[#52635e] hover:text-[#DC2626] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}

        {/* Family Health Vault (Always available to switch & configure safety profile) */}
        <div className="border-t border-[#edf2ee] pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#059669] flex items-center gap-1.5">
              <UserCheck className="w-4 h-4" />
              <span>Active Patient & Family Health Profiles</span>
            </h3>
          </div>

          <div className="flex flex-wrap gap-2">
            {familyProfiles.map((member) => {
              const isSelected = member.id === activeProfile?.id;
              return (
                <div
                  key={member.id}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${
                    isSelected
                      ? 'bg-[#059669] text-white border-[#059669]'
                      : 'bg-[#f4f8f6] text-[#0F172A] border-[#dce5df]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectProfile(member.id)}
                    className="cursor-pointer"
                  >
                    {member.name} ({member.relation})
                  </button>
                  {familyProfiles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteMember(member.id)}
                      aria-label={`Remove ${member.name}`}
                      className="opacity-75 hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {activeProfile && (
            <div className="rounded-2xl border border-[#dce5df] bg-[#fbfdfb] p-3.5 space-y-3">
              <div>
                <p className="text-xs font-semibold text-[#0F172A] mb-1.5">
                  Chronic Conditions for {activeProfile.name}:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CHRONIC_CONDITION_OPTIONS.map((cond) => {
                    const active = activeProfile.chronicConditions.includes(cond);
                    return (
                      <button
                        key={cond}
                        type="button"
                        onClick={() => toggleConditionOnActive(cond)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                          active
                            ? 'bg-[#0F172A] text-white border-[#0F172A]'
                            : 'bg-white text-[#41534e] border-[#dce5df]'
                        }`}
                      >
                        {cond}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#0F172A] mb-1.5">
                  Known Drug / Food Allergies:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ALLERGY_OPTIONS_SAFE.map((allergy) => {
                    const active = activeProfile.allergies.includes(allergy);
                    return (
                      <button
                        key={allergy}
                        type="button"
                        onClick={() => toggleAllergyOnActive(allergy)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                          active
                            ? 'bg-[#DC2626] text-white border-[#DC2626]'
                            : 'bg-white text-[#41534e] border-[#dce5df]'
                        }`}
                      >
                        {allergy}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Add Family Member */}
          <form onSubmit={handleAddFamilyMember} className="grid grid-cols-12 gap-2">
            <input
              type="text"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Add family member name..."
              className="col-span-5 min-h-[40px] px-3 rounded-xl border border-[#dce5df] text-xs"
            />
            <select
              value={newMemberRelation}
              onChange={(e) => setNewMemberRelation(e.target.value)}
              className="col-span-3 min-h-[40px] px-2 rounded-xl border border-[#dce5df] bg-white text-xs"
            >
              <option value="Parent">Parent</option>
              <option value="Child">Child</option>
              <option value="Spouse">Spouse</option>
              <option value="Elder">Elder</option>
            </select>
            <select
              value={newMemberAge}
              onChange={(e) => setNewMemberAge(e.target.value as AgeGroup)}
              className="col-span-2 min-h-[40px] px-2 rounded-xl border border-[#dce5df] bg-white text-xs"
            >
              <option value="infant_under_1">&lt;1y</option>
              <option value="child_1_12">1-12</option>
              <option value="adult">Adult</option>
              <option value="older_adult_60_plus">60+</option>
            </select>
            <button
              type="submit"
              className="col-span-2 min-h-[40px] rounded-xl bg-[#059669] text-white text-xs font-semibold flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

const ALLERGY_OPTIONS_SAFE = COMMON_ALLERGY_OPTIONS;
