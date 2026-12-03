export type StoredRole = "member" | "admin";

export type DemoSession = {
  version: 1;
  userId: string;
  userName: string;
  role: StoredRole;
  communityId: string;
  communityName: string;
  createdAt: number;
  expiresAt: number;
  lastActivityAt: number;
  locked: boolean;
  pinHash: string;
  pinSalt: string;
  biometricEnabled: boolean;
  failedPinAttempts: number;
  lockoutUntil: number;
  lastTab: string;
};

const SESSION_KEY = "rukunin_demo_session_v1";
export const ONBOARDING_KEY = "rukunin_onboarding_seen";
export const AUTO_LOCK_MS = 5 * 60 * 1000;
export const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export function loadDemoSession(): DemoSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoSession;
    if (
      parsed.version !== 1 ||
      !parsed.userId ||
      !parsed.pinHash ||
      !parsed.pinSalt ||
      !parsed.expiresAt
    ) {
      clearDemoSession();
      return null;
    }
    if (parsed.communityId === "rw-08" || parsed.communityId === "rt-05-rw-03") {
      const migrated = {
        ...parsed,
        communityId: "rt-05-rw-03",
        communityName: "Desa Sukamaju RT 05 RW 03",
      };
      if (
        migrated.communityId !== parsed.communityId ||
        migrated.communityName !== parsed.communityName
      )
        saveDemoSession(migrated);
      return migrated;
    }
    return parsed;
  } catch {
    clearDemoSession();
    return null;
  }
}

export function saveDemoSession(session: DemoSession) {
  try {
    // Prototype only: this stores non-secret session metadata and a salted PIN hash.
    // Production must use a server-revocable session plus Android secure storage.
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Storage can be unavailable in private/sandboxed contexts; the in-memory session still works.
  }
}

export function clearDemoSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // No-op when browser storage is unavailable.
  }
}

export function markOnboardingSeen() {
  try {
    window.localStorage.setItem(ONBOARDING_KEY, "true");
  } catch {
    // No-op when browser storage is unavailable.
  }
}

export function hasSeenOnboarding() {
  try {
    return window.localStorage.getItem(ONBOARDING_KEY) === "true";
  } catch {
    return false;
  }
}

export function createPinSalt() {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function hashPin(pin: string, salt: string) {
  const bytes = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await window.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function verifyPin(pin: string, session: DemoSession) {
  const candidate = await hashPin(pin, session.pinSalt);
  return candidate === session.pinHash;
}
