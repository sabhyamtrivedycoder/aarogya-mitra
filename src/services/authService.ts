import type { AuthUser, FamilyMemberProfile } from '../../shared/types';

const AUTH_STORAGE_KEY = 'aarogya_mitra_auth_v1';
const FAMILY_STORAGE_KEY = 'aarogya_mitra_family_v1';

export function loadAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function saveAuthUser(user: AuthUser | null): void {
  try {
    if (!user) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadFamilyProfiles(): FamilyMemberProfile[] {
  try {
    const raw = localStorage.getItem(FAMILY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as FamilyMemberProfile[];
    }
  } catch {
    // Ignore corrupt cache
  }
  return [
    {
      id: 'self-default',
      name: 'Self (Primary)',
      relation: 'Self',
      ageGroup: 'adult',
      isPregnant: false,
      chronicConditions: [],
      allergies: [],
    },
  ];
}

export function saveFamilyProfiles(profiles: FamilyMemberProfile[]): void {
  try {
    localStorage.setItem(FAMILY_STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage quota errors
  }
}

export function normalizeIndianPhone(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  const ten = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  if (!/^[6-9]\d{9}$/.test(ten)) return null;
  return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
}

export function createPreviewOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function createAuthSession(params: {
  provider: 'google' | 'apple' | 'phone';
  displayName: string;
  contact: string;
}): AuthUser {
  const user: AuthUser = {
    id: `${params.provider}-${Date.now().toString(36)}`,
    provider: params.provider,
    displayName: params.displayName,
    contact: params.contact,
    mode: 'preview',
    signedInAtIso: new Date().toISOString(),
  };
  saveAuthUser(user);
  return user;
}
