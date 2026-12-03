import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import {
  AUTO_LOCK_MS,
  SESSION_LIFETIME_MS,
  clearDemoSession,
  createPinSalt,
  DemoSession,
  hashPin,
  loadDemoSession,
  markOnboardingSeen,
  saveDemoSession,
  verifyPin,
} from "./session";
import {
  CommunityInvitation,
  CommunityMembership,
  MembershipState,
  createEmptyMembershipState,
  createExistingMembershipState,
  demoInvitationCatalog,
  loadMembershipState,
  maskPhone,
  saveMembershipState,
  uniqueInvitationCode,
} from "./membership";
import {
  AppNotification,
  loadAccountNotifications,
  notificationTime,
  saveAccountNotifications,
  syncAccountNotifications,
} from "./notifications";
import {
  CommunityAnnouncement,
  DemoDevice,
  DemoMember,
  DrawResult,
  InvestmentInstrument,
  demoMembers,
  drawParticipants,
  investmentInstruments,
  loadAnnouncements,
  loadDevices,
  loadDrawResults,
  loadMessages,
  loadNotificationPreferences,
  loadProfile,
  notificationPreferenceLabels,
  saveAnnouncements,
  saveDevices,
  saveDrawResults,
  saveMessages,
  saveNotificationPreferences,
  saveProfile,
  scoreWeights,
} from "./prototypeData";
import {
  InvestmentProposal,
  InvestmentState,
  calculatePotentialSurplus,
  loadInvestmentState,
  saveInvestmentState,
  withAudit,
} from "./investmentData";
import { BrandLogo } from "./BrandLogo";
import { BRAND_ASSETS } from "./brand";
import { Insurance } from "./Insurance";
import { loadInsuranceState } from "./insuranceData";

type Role = "member" | "admin";
type Tab = "home" | "community" | "finance" | "activity" | "profile";
type AuthState =
  | "splash"
  | "onboarding"
  | "login"
  | "register"
  | "otp"
  | "community"
  | "pin-setup"
  | "biometric-setup"
  | "locked"
  | "recovery-login"
  | "recovery-otp"
  | "recovery-pin"
  | "app";
type View =
  | "main"
  | "notifications"
  | "arisan"
  | "payment"
  | "cash"
  | "invest"
  | "meeting"
  | "peduli"
  | "insurance"
  | "security"
  | "join-community"
  | "my-invitations"
  | "member-management"
  | "invite-member"
  | "sent-invitations"
  | "community-switcher"
  | "community-info"
  | "account-settings"
  | "notification-settings"
  | "help-center"
  | "privacy-policy";
type SocialPhase = "verification" | "approval" | "disbursement" | "disbursed" | "received";
type SocialState = {
  phase: SocialPhase;
  extraContribution: number;
  memberSubmitted: boolean;
};

const iconPaths: Record<string, ReactNode> = {
  home: (
    <>
      <path d="m3 11 9-8 9 8" />
      <path d="M5 10v10h14V10M9 20v-6h6v6" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  wallet: (
    <>
      <path d="M20 7V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15v12H5a3 3 0 0 1-3-3V6" />
      <path d="M16 13h4" />
    </>
  ),
  coins: (
    <>
      <ellipse cx="12" cy="6" rx="7" ry="3" />
      <path d="M5 6v5c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
      <path d="M5 11v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" />
    </>
  ),
  activity: (
    <>
      <path d="M3 12h4l2-7 4 14 2-7h6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
      <path d="M10 20h4" />
    </>
  ),
  chevron: <path d="m9 18 6-6-6-6" />,
  back: <path d="m15 18-6-6 6-6" />,
  check: <path d="m5 12 4 4L19 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </>
  ),
  chart: (
    <>
      <path d="M4 19V9M10 19V5M16 19v-7M22 19H2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  shield: (
    <>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  megaphone: (
    <>
      <path d="m3 11 15-6v14L3 13z" />
      <path d="M7 14v5h4l1-4" />
    </>
  ),
  chat: (
    <>
      <path d="M21 15a3 3 0 0 1-3 3H8l-5 3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3z" />
    </>
  ),
  video: (
    <>
      <rect x="2" y="5" width="15" height="14" rx="2" />
      <path d="m17 10 5-3v10l-5-3" />
    </>
  ),
  send: <path d="m22 2-7 20-4-9-9-4ZM22 2 11 13" />,
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  eyeOff: (
    <>
      <path d="m3 3 18 18" />
      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 4.2A10.8 10.8 0 0 1 12 4c6.5 0 10 8 10 8a17.5 17.5 0 0 1-2.1 3.2M6.6 6.6C3.6 8.5 2 12 2 12s3.5 8 10 8a9.8 9.8 0 0 0 3.4-.6" />
    </>
  ),
  phone: (
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
  ),
  file: (
    <>
      <path d="M6 2h9l4 4v16H6z" />
      <path d="M14 2v5h5M9 13h6M9 17h6" />
    </>
  ),
  logout: (
    <>
      <path d="M10 17l5-5-5-5M15 12H3" />
      <path d="M15 3h5v18h-5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21h-4v-.1A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3v-4h.1A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.1A1.7 1.7 0 0 0 15.4 4a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 8.4a1.7 1.7 0 0 0 .6 1 1.7 1.7 0 0 0 1.1.4h.1v4h-.1a1.7 1.7 0 0 0-1.7 1.2Z" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" />
    </>
  ),
  heart: (
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z" />
  ),
  fingerprint: (
    <>
      <path d="M12 11a2 2 0 0 1 2 2c0 3-.6 5.5-1.8 7.5" />
      <path d="M8.2 21a18 18 0 0 0 1.3-7.5A2.5 2.5 0 0 1 12 11" />
      <path d="M5.2 19a21 21 0 0 0 .8-5.5 6 6 0 0 1 12 0c0 2.5-.3 5-1 7.4" />
      <path d="M3 15.5v-2a9 9 0 0 1 18 0c0 1.5-.1 3-.3 4.5" />
      <path d="M5.5 6.5A9 9 0 0 1 12 4" />
    </>
  ),
  smartphone: (
    <>
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <path d="M10 18h4" />
    </>
  ),
};

function Icon({
  name,
  size = 20,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[name]}
    </svg>
  );
}

function Button({
  children,
  variant = "primary",
  className = "",
  onClick,
  type = "button",
  disabled = false,
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  className?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`button button-${variant} ${className}`}
    >
      {children}
    </button>
  );
}

function Progress({
  value,
  color = "blue",
}: {
  value: number;
  color?: "blue" | "yellow" | "green";
}) {
  return (
    <div className="progress">
      <span className={color} style={{ width: `${value}%` }} />
    </div>
  );
}

const navItems: { id: Tab; label: string; icon: string }[] = [
  { id: "home", label: "Beranda", icon: "home" },
  { id: "community", label: "Komunitas", icon: "users" },
  { id: "finance", label: "Keuangan", icon: "wallet" },
  { id: "activity", label: "Aktivitas", icon: "activity" },
  { id: "profile", label: "Profil", icon: "user" },
];

function socialBalance(state: SocialState, startingBalance: number) {
  const aidARecorded = state.phase === "disbursed" || state.phase === "received";
  return startingBalance + state.extraContribution - (aidARecorded ? 500_000 : 0);
}

function rupiah(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

export default function App() {
  const [auth, setAuth] = useState<AuthState>("splash");
  const [slide, setSlide] = useState(0);
  const [role, setRole] = useState<Role>("member");
  const [tab, setTab] = useState<Tab>("home");
  const [view, setView] = useState<View>("main");
  const [modal, setModal] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [paid, setPaid] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [social, setSocial] = useState<SocialState>({
    phase: "verification",
    extraContribution: 0,
    memberSubmitted: false,
  });
  const [session, setSession] = useState<DemoSession | null>(null);
  const [sensitiveRequest, setSensitiveRequest] = useState<{
    title: string;
    detail: string;
    action: () => void;
  } | null>(null);
  const [membership, setMembership] = useState<MembershipState>(() => createEmptyMembershipState());
  const [registrationAccount, setRegistrationAccount] = useState(false);
  const [contentLoading, setContentLoading] = useState(false);
  const lastActivityRef = useRef(Date.now());
  const loadingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = loadDemoSession();
      const now = Date.now();
      if (!stored || stored.expiresAt <= now) {
        if (stored) clearDemoSession();
        setSession(null);
        setAuth("login");
        return;
      }

      let storedMembership = loadMembershipState();
      if (!storedMembership) {
        storedMembership = stored.communityId
          ? createExistingMembershipState(stored.role, "081234567890")
          : createEmptyMembershipState("081234567890");
        saveMembershipState(storedMembership);
      }
      setMembership(storedMembership);
      const activeMembership = storedMembership.memberships.find(
        (item) => item.id === storedMembership?.activeCommunityId,
      );
      setRole(activeMembership?.role || stored.role);
      if (navItems.some((item) => item.id === stored.lastTab)) setTab(stored.lastTab as Tab);
      const shouldLock = stored.locked || now - stored.lastActivityAt >= AUTO_LOCK_MS;
      const restored = {
        ...stored,
        role: activeMembership?.role || stored.role,
        communityId: activeMembership?.id || "",
        communityName: activeMembership?.name || "",
        locked: shouldLock,
        lastActivityAt: shouldLock ? stored.lastActivityAt : now,
      };
      saveDemoSession(restored);
      setSession(restored);
      lastActivityRef.current = restored.lastActivityAt;
      setAuth(shouldLock ? "locked" : "app");
    }, 1700);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handler = (event: Event) => notify((event as CustomEvent<string>).detail);
    window.addEventListener("rukunin-notify", handler);
    return () => window.removeEventListener("rukunin-notify", handler);
  }, []);

  useEffect(() => {
    if (auth !== "app") return;
    lastActivityRef.current = Date.now();
    let lastStoredAt = 0;

    const persistActivity = () => {
      const current = loadDemoSession();
      if (!current) return;
      const updated = { ...current, lastActivityAt: lastActivityRef.current, locked: false };
      saveDemoSession(updated);
      setSession(updated);
      lastStoredAt = Date.now();
    };

    const markActivity = () => {
      lastActivityRef.current = Date.now();
      if (Date.now() - lastStoredAt > 5000) persistActivity();
    };

    const lockForInactivity = () => {
      const current = loadDemoSession();
      if (!current) return;
      const reference = Math.max(lastActivityRef.current, current.lastActivityAt);
      if (Date.now() - reference < AUTO_LOCK_MS) return;
      const locked = { ...current, locked: true, lastActivityAt: reference };
      saveDemoSession(locked);
      setSession(locked);
      setSensitiveRequest(null);
      setAuth("locked");
    };

    const visibilityChanged = () => {
      if (document.visibilityState === "hidden") persistActivity();
      else {
        const current = loadDemoSession();
        if (current && Date.now() - current.lastActivityAt >= AUTO_LOCK_MS) {
          lastActivityRef.current = current.lastActivityAt;
          lockForInactivity();
        } else markActivity();
      }
    };

    const activityEvents = ["pointerdown", "keydown", "scroll", "touchstart", "input"];
    activityEvents.forEach((event) =>
      window.addEventListener(event, markActivity, { capture: true, passive: true }),
    );
    document.addEventListener("visibilitychange", visibilityChanged);
    const interval = window.setInterval(lockForInactivity, 10_000);
    persistActivity();
    return () => {
      activityEvents.forEach((event) =>
        window.removeEventListener(event, markActivity, { capture: true }),
      );
      document.removeEventListener("visibilitychange", visibilityChanged);
      window.clearInterval(interval);
    };
  }, [auth]);

  useEffect(() => {
    if (auth !== "app") return;
    const current = loadDemoSession();
    if (!current || current.lastTab === tab) return;
    const updated = { ...current, lastTab: tab };
    saveDemoSession(updated);
    setSession(updated);
  }, [auth, tab]);

  useEffect(() => {
    if (!session?.userId) {
      setNotifications([]);
      return;
    }
    const stored = loadAccountNotifications(session.userId);
    const synced = syncAccountNotifications(session.userId, membership, stored);
    saveAccountNotifications(session.userId, synced);
    setNotifications(synced);
  }, [session?.userId, membership]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 2800);
  }

  function go(target: View) {
    setView(target);
    if (
      [
        "notifications",
        "arisan",
        "cash",
        "invest",
        "peduli",
        "insurance",
        "member-management",
      ].includes(target)
    ) {
      setContentLoading(true);
      if (loadingTimerRef.current) window.clearTimeout(loadingTimerRef.current);
      loadingTimerRef.current = window.setTimeout(() => setContentLoading(false), 220);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function login(e: FormEvent) {
    e.preventDefault();
    setRegistrationAccount(false);
    setAuth("community");
  }

  function navigateAuth(next: AuthState) {
    if (auth === "onboarding" && next === "login") markOnboardingSeen();
    setAuth(next);
  }

  function updateSession(updated: DemoSession) {
    saveDemoSession(updated);
    setSession(updated);
  }

  function updateMembership(updated: MembershipState) {
    saveMembershipState(updated);
    setMembership(updated);
  }

  async function saveNewPin(pin: string, recovery = false) {
    const salt = createPinSalt();
    const pinHash = await hashPin(pin, salt);
    const now = Date.now();
    if (recovery && session) {
      const updated = {
        ...session,
        pinSalt: salt,
        pinHash,
        failedPinAttempts: 0,
        lockoutUntil: 0,
        locked: false,
        lastActivityAt: now,
      };
      updateSession(updated);
      lastActivityRef.current = now;
      setAuth("app");
      notify("PIN baru berhasil digunakan");
      return;
    }

    let accountMembership = membership;
    if (registrationAccount) {
      accountMembership = createEmptyMembershipState("081234567890");
      updateMembership(accountMembership);
    } else if (!accountMembership.memberships.length) {
      accountMembership = createExistingMembershipState(role, "081234567890");
      updateMembership(accountMembership);
    }
    const activeMembership = accountMembership.memberships.find(
      (item) => item.id === accountMembership.activeCommunityId,
    );
    const created: DemoSession = {
      version: 1,
      userId: registrationAccount
        ? "registered-user"
        : role === "admin"
          ? "demo-admin"
          : "demo-member",
      userName: role === "admin" ? "Hj. Siti Aminah" : "Dewi Lestari",
      role,
      communityId: activeMembership?.id || "",
      communityName: activeMembership?.name || "",
      createdAt: now,
      expiresAt: now + SESSION_LIFETIME_MS,
      lastActivityAt: now,
      locked: false,
      pinHash,
      pinSalt: salt,
      biometricEnabled: false,
      failedPinAttempts: 0,
      lockoutUntil: 0,
      lastTab: "home",
    };
    updateSession(created);
    markOnboardingSeen();
    setAuth("biometric-setup");
  }

  function finishBiometricSetup(enabled: boolean) {
    const current = loadDemoSession() || session;
    if (!current) return;
    const updated = {
      ...current,
      biometricEnabled: enabled,
      locked: false,
      lastActivityAt: Date.now(),
    };
    updateSession(updated);
    lastActivityRef.current = updated.lastActivityAt;
    setAuth("app");
  }

  async function verifySessionPin(pin: string) {
    const current = loadDemoSession() || session;
    if (!current) return { success: false, remaining: 0, lockoutUntil: 0 };
    const now = Date.now();
    if (current.lockoutUntil > now) {
      return { success: false, remaining: 0, lockoutUntil: current.lockoutUntil };
    }
    const correct = await verifyPin(pin, current);
    if (correct) {
      const updated = {
        ...current,
        failedPinAttempts: 0,
        lockoutUntil: 0,
        locked: false,
        lastActivityAt: now,
      };
      updateSession(updated);
      return { success: true, remaining: 5, lockoutUntil: 0 };
    }
    const attempts = current.failedPinAttempts + 1;
    const lockoutUntil = attempts >= 5 ? now + 30_000 : 0;
    const updated = { ...current, failedPinAttempts: attempts, lockoutUntil };
    updateSession(updated);
    return { success: false, remaining: Math.max(0, 5 - attempts), lockoutUntil };
  }

  async function unlockApp(pin: string) {
    const result = await verifySessionPin(pin);
    if (result.success) {
      lastActivityRef.current = Date.now();
      setAuth("app");
    }
    return result;
  }

  function unlockWithBiometric() {
    const current = loadDemoSession() || session;
    if (!current?.biometricEnabled) return;
    const updated = {
      ...current,
      locked: false,
      failedPinAttempts: 0,
      lockoutUntil: 0,
      lastActivityAt: Date.now(),
    };
    updateSession(updated);
    lastActivityRef.current = updated.lastActivityAt;
    setAuth("app");
    notify("Simulasi biometrik berhasil");
  }

  function logoutCurrent() {
    clearDemoSession();
    setSession(null);
    setSensitiveRequest(null);
    setRole("member");
    setTab("home");
    setView("main");
    setAuth("login");
  }

  function switchCommunity(communityId: string) {
    const target = membership.memberships.find((item) => item.id === communityId);
    if (!target) return;
    const updatedMembership = { ...membership, activeCommunityId: communityId };
    updateMembership(updatedMembership);
    setRole(target.role);
    setContentLoading(true);
    if (loadingTimerRef.current) window.clearTimeout(loadingTimerRef.current);
    loadingTimerRef.current = window.setTimeout(() => setContentLoading(false), 240);
    setView("main");
    setTab("home");
    const current = loadDemoSession() || session;
    if (current) {
      updateSession({
        ...current,
        role: target.role,
        communityId: target.id,
        communityName: target.name,
        lastTab: "home",
      });
    }
    notify(`Berpindah ke ${target.name}`);
  }

  function changeRole(nextRole: Role) {
    setRole(nextRole);
    const current = loadDemoSession() || session;
    if (!current) return;
    const updated = {
      ...current,
      role: nextRole,
      userId: nextRole === "admin" ? "demo-admin" : "demo-member",
      userName: nextRole === "admin" ? "Hj. Siti Aminah" : "Dewi Lestari",
    };
    updateSession(updated);
  }

  function requestSensitiveAction(title: string, detail: string, action: () => void) {
    setSensitiveRequest({ title, detail, action });
  }

  const activeCommunity =
    membership.memberships.find((item) => item.id === membership.activeCommunityId) || null;
  const notificationPreferences = session?.userId
    ? loadNotificationPreferences(session.userId)
    : {};
  const notificationPreferenceKey: Record<AppNotification["category"], string> = {
    invitation: "invitations",
    arisan: "arisan",
    announcement: "announcements",
    meeting: "meeting",
    invest: "invest",
    social: "social",
    insurance: "insurance",
    security: "security",
  };
  const visibleNotifications = notifications.filter(
    (notification) =>
      notificationPreferences[notificationPreferenceKey[notification.category]] !== false &&
      (notification.category === "invitation" ||
        notification.communityId === null ||
        notification.communityId === activeCommunity?.id),
  );
  const unreadNotificationCount = visibleNotifications.filter(
    (notification) => !notification.readAt,
  ).length;

  function markVisibleNotificationsRead() {
    if (!session) return;
    const visibleIds = new Set(visibleNotifications.map((notification) => notification.id));
    const readAt = Date.now();
    const updated = notifications.map((notification) =>
      visibleIds.has(notification.id) && !notification.readAt
        ? { ...notification, readAt }
        : notification,
    );
    saveAccountNotifications(session.userId, updated);
    setNotifications(updated);
  }

  function openNotification(notification: AppNotification) {
    if (session && !notification.readAt) {
      const updated = notifications.map((item) =>
        item.id === notification.id ? { ...item, readAt: Date.now() } : item,
      );
      saveAccountNotifications(session.userId, updated);
      setNotifications(updated);
    }
    if (notification.targetView) go(notification.targetView);
  }

  function addAnnouncementNotification(announcement: CommunityAnnouncement) {
    if (!session) return;
    const item: AppNotification = {
      id: `${announcement.communityId}:published:${announcement.id}`,
      accountId: session.userId,
      communityId: announcement.communityId,
      category: "announcement",
      title: announcement.title,
      message: announcement.summary,
      createdAt: announcement.publishedAt,
      readAt: null,
      targetView: "activity",
    };
    const updated = [item, ...notifications.filter((existing) => existing.id !== item.id)];
    saveAccountNotifications(session.userId, updated);
    setNotifications(updated);
  }

  function addInvestmentNotification(
    communityId: string,
    title: string,
    message: string,
    notificationId: string,
  ) {
    const accountIds = new Set([session?.userId, "demo-member"].filter(Boolean) as string[]);
    accountIds.forEach((accountId) => {
      const existing = loadAccountNotifications(accountId);
      const item: AppNotification = {
        id: `${communityId}:investment:${notificationId}`,
        accountId,
        communityId,
        category: "invest",
        title,
        message,
        createdAt: Date.now(),
        readAt: null,
        targetView: "invest",
      };
      const updated = [item, ...existing.filter((notification) => notification.id !== item.id)];
      saveAccountNotifications(accountId, updated);
      if (accountId === session?.userId) setNotifications(updated);
    });
  }

  if (auth === "splash") return <Splash />;
  if (auth === "locked" && session) {
    return (
      <AppLock
        session={session}
        unlock={unlockApp}
        biometric={unlockWithBiometric}
        forgotPin={() => setAuth("recovery-login")}
      />
    );
  }
  if (auth === "pin-setup" || auth === "recovery-pin") {
    return (
      <PinSetup
        recovery={auth === "recovery-pin"}
        save={(pin) => saveNewPin(pin, auth === "recovery-pin")}
        back={auth === "recovery-pin" ? () => setAuth("recovery-otp") : undefined}
      />
    );
  }
  if (auth === "biometric-setup") {
    return (
      <BiometricSetup
        enable={() => finishBiometricSetup(true)}
        skip={() => finishBiometricSetup(false)}
      />
    );
  }
  if (auth === "recovery-login" || auth === "recovery-otp") {
    return (
      <PinRecovery
        step={auth === "recovery-login" ? "login" : "otp"}
        next={() => setAuth(auth === "recovery-login" ? "recovery-otp" : "recovery-pin")}
        back={() => setAuth(auth === "recovery-login" ? "locked" : "recovery-login")}
      />
    );
  }
  if (auth !== "app") {
    return (
      <AuthFlow
        auth={auth}
        setAuth={navigateAuth}
        slide={slide}
        setSlide={setSlide}
        login={login}
        setRole={setRole}
        registrationAccount={registrationAccount}
        startRegistration={() => setRegistrationAccount(true)}
        startLogin={() => setRegistrationAccount(false)}
      />
    );
  }

  return (
    <div className="page-shell">
      <div className="phone-app">
        <div className="statusbar">
          <span>09:41</span>
          <span className="status-icons">● ᯤ ▰</span>
        </div>
        {view === "main" ? (
          <>
            <header className="topbar">
              <BrandLogo
                layout="symbol"
                surface="dark"
                size="xs"
                className="topbar-brand-mark"
                decorative
              />
              <div>
                {activeCommunity ? (
                  <button
                    className="community-header-switch"
                    onClick={() => go("community-switcher")}
                  >
                    {activeCommunity.shortName} <span>⌄</span>
                  </button>
                ) : (
                  <span className="eyebrow">AKUN RUKUNIN</span>
                )}
                <h1>
                  {!activeCommunity
                    ? tab === "profile"
                      ? "Profil"
                      : tab === "community"
                        ? "Undangan Komunitas"
                        : "Selamat Datang!"
                    : tab === "home"
                      ? role === "admin"
                        ? "Dashboard Pengurus"
                        : "Selamat pagi, Dewi"
                      : navItems.find((n) => n.id === tab)?.label}
                </h1>
              </div>
              <button
                className="icon-button"
                onClick={() => go("notifications")}
                aria-label="Notifikasi"
              >
                <Icon name="bell" />
                {unreadNotificationCount > 0 && (
                  <span className="badge">{unreadNotificationCount}</span>
                )}
              </button>
            </header>
            <main className="screen-content">
              {!activeCommunity ? (
                <>
                  {tab === "home" && (
                    <NoCommunityState
                      join={() => go("join-community")}
                      invitations={() => go("my-invitations")}
                    />
                  )}
                  {tab === "community" && (
                    <InvitationLanding
                      membership={membership}
                      join={() => go("join-community")}
                      invitations={() => go("my-invitations")}
                    />
                  )}
                  {tab === "profile" && (
                    <Profile
                      role="member"
                      setRole={changeRole}
                      openSecurity={() => go("security")}
                      logout={logoutCurrent}
                      notify={notify}
                      communityName={undefined}
                      go={go}
                      session={session}
                    />
                  )}
                </>
              ) : (
                <>
                  {tab === "home" &&
                    (contentLoading ? (
                      <SkeletonDashboard />
                    ) : (
                      <Home
                        role={role}
                        go={go}
                        notify={notify}
                        social={social}
                        community={activeCommunity}
                        accountId={session?.userId || "guest"}
                      />
                    ))}
                  {tab === "community" && (
                    <Community
                      role={role}
                      go={go}
                      notify={notify}
                      community={activeCommunity}
                      announcementPublished={addAnnouncementNotification}
                      invitationCount={
                        membership.invitations.filter((item) => item.status === "pending").length
                      }
                    />
                  )}
                  {tab === "finance" && (
                    <Finance
                      role={role}
                      go={go}
                      setModal={setModal}
                      social={social}
                      community={activeCommunity}
                      accountId={session?.userId || "guest"}
                    />
                  )}
                  {tab === "activity" && (
                    <Activity go={go} notify={notify} community={activeCommunity} />
                  )}
                  {tab === "profile" && (
                    <Profile
                      role={role}
                      setRole={changeRole}
                      openSecurity={() => go("security")}
                      logout={logoutCurrent}
                      notify={notify}
                      communityName={activeCommunity.name}
                      go={go}
                      session={session}
                    />
                  )}
                </>
              )}
            </main>
            <nav className="bottom-nav">
              {(activeCommunity
                ? navItems
                : navItems.filter((item) => ["home", "community", "profile"].includes(item.id))
              ).map((item) => (
                <button
                  key={item.id}
                  className={tab === item.id ? "active" : ""}
                  onClick={() => {
                    setTab(item.id);
                    setView("main");
                  }}
                >
                  <span className="nav-icon">
                    <Icon name={item.icon} size={21} />
                  </span>
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </>
        ) : (
          <DetailView
            view={view}
            role={role}
            go={go}
            paid={paid}
            setPaid={setPaid}
            setModal={setModal}
            notify={notify}
            notifications={visibleNotifications}
            markAllNotificationsRead={markVisibleNotificationsRead}
            openNotification={openNotification}
            social={social}
            setSocial={setSocial}
            session={session}
            updateSession={updateSession}
            logout={logoutCurrent}
            requestSensitive={requestSensitiveAction}
            membership={membership}
            updateMembership={updateMembership}
            switchCommunity={switchCommunity}
            contentLoading={contentLoading}
            investmentPublished={addInvestmentNotification}
            openCommunity={() => {
              setView("main");
              setTab("community");
            }}
          />
        )}
        {modal && (
          <Modal
            type={modal}
            close={() => setModal(null)}
            notify={notify}
            onPaymentComplete={() => setPaid(true)}
            requestSensitive={requestSensitiveAction}
            community={activeCommunity}
          />
        )}
        {toast && (
          <div className="toast">
            <span className="toast-check">
              <Icon name="check" size={14} />
            </span>
            {toast}
          </div>
        )}
        {sensitiveRequest && session && (
          <ReauthOverlay
            request={sensitiveRequest}
            session={session}
            verify={verifySessionPin}
            close={() => setSensitiveRequest(null)}
            confirm={() => {
              const action = sensitiveRequest.action;
              setSensitiveRequest(null);
              action();
            }}
          />
        )}
      </div>
      <div className="desktop-note">
        <BrandLogo layout="horizontal" size="lg" />
        <p>Prototipe aplikasi komunitas yang transparan, aman, dan mudah digunakan.</p>
        <span>393 × 852 mobile experience</span>
      </div>
    </div>
  );
}

function Splash() {
  return (
    <div className="splash">
      <div className="splash-glow one" />
      <div className="splash-glow two" />
      <BrandLogo layout="vertical" surface="dark" size="xl" className="splash-brand" />
      <p className="splash-tagline">Kelola Bersama, Transparan untuk Semua.</p>
      <div className="loader">
        <span />
      </div>
    </div>
  );
}

function SkeletonText({ width = "70%" }: { width?: string }) {
  return <span className="skeleton skeleton-text" style={{ width }} aria-hidden="true" />;
}

function SkeletonAvatar() {
  return <span className="skeleton skeleton-avatar" aria-hidden="true" />;
}

function SkeletonButton() {
  return <span className="skeleton skeleton-button" aria-hidden="true" />;
}

function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <SkeletonAvatar />
      <div>
        {Array.from({ length: lines }).map((_, index) => (
          <SkeletonText key={index} width={index === lines - 1 ? "52%" : "88%"} />
        ))}
      </div>
    </div>
  );
}

function SkeletonList({ count = 4 }: { count?: number }) {
  return (
    <div className="skeleton-list" aria-label="Memuat data">
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} lines={2} />
      ))}
    </div>
  );
}

function SkeletonFinancialSummary() {
  return (
    <div className="skeleton-financial" aria-label="Memuat ringkasan keuangan">
      <SkeletonText width="44%" />
      <SkeletonText width="72%" />
      <div>
        <SkeletonText />
        <SkeletonText />
      </div>
    </div>
  );
}

function SkeletonDashboard() {
  return (
    <div className="skeleton-dashboard" aria-label="Memuat dashboard">
      <SkeletonCard lines={2} />
      <SkeletonFinancialSummary />
      <div className="skeleton-button-grid">
        {Array.from({ length: 4 }).map((_, index) => (
          <SkeletonButton key={index} />
        ))}
      </div>
      <SkeletonCard />
    </div>
  );
}

function PinDots({ value, error = false }: { value: string; error?: boolean }) {
  return (
    <div className={`pin-dots ${error ? "error" : ""}`} aria-label={`${value.length} digit terisi`}>
      {Array.from({ length: 6 }).map((_, index) => (
        <span key={index} className={index < value.length ? "filled" : ""} />
      ))}
    </div>
  );
}

function NumericKeypad({
  value,
  setValue,
  disabled = false,
}: {
  value: string;
  setValue: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="pin-keypad">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((number) => (
        <button
          key={number}
          disabled={disabled}
          onClick={() => value.length < 6 && setValue(`${value}${number}`)}
        >
          {number}
        </button>
      ))}
      <span />
      <button disabled={disabled} onClick={() => value.length < 6 && setValue(`${value}0`)}>
        0
      </button>
      <button
        className="pin-delete"
        disabled={disabled || !value}
        onClick={() => setValue(value.slice(0, -1))}
        aria-label="Hapus angka"
      >
        Hapus
      </button>
    </div>
  );
}

function PinSetup({
  recovery,
  save,
  back,
}: {
  recovery: boolean;
  save: (pin: string) => Promise<void>;
  back?: () => void;
}) {
  const [step, setStep] = useState<"create" | "confirm">("create");
  const [firstPin, setFirstPin] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function continueSetup() {
    if (pin.length !== 6) {
      setError("PIN harus terdiri dari enam digit.");
      return;
    }
    if (step === "create") {
      setFirstPin(pin);
      setPin("");
      setError("");
      setStep("confirm");
      return;
    }
    if (pin !== firstPin) {
      setPin("");
      setError("PIN tidak cocok. Masukkan ulang PIN konfirmasi.");
      return;
    }
    setSaving(true);
    await save(pin);
    setSaving(false);
  }

  return (
    <div className="auth-page security-auth-page pin-setup-page">
      {back && (
        <div className="security-back">
          <Back onClick={back} />
        </div>
      )}
      <div className="security-brand">
        <BrandLogo layout="horizontal" size="sm" />
      </div>
      <span className="security-kicker">
        {recovery ? "PEMULIHAN KEAMANAN" : "KEAMANAN APLIKASI"}
      </span>
      <h1>
        {step === "create" ? (recovery ? "Buat PIN Baru" : "Buat PIN Aplikasi") : "Konfirmasi PIN"}
      </h1>
      <p>
        {step === "create"
          ? "Gunakan enam digit yang berbeda dari kata sandi akun."
          : "Masukkan kembali PIN untuk memastikan tidak ada kesalahan."}
      </p>
      <PinDots value={pin} error={Boolean(error)} />
      <div className="pin-feedback">
        {error || "PIN tidak akan disimpan dalam bentuk teks asli."}
      </div>
      <NumericKeypad
        value={pin}
        setValue={(value) => {
          setPin(value);
          setError("");
        }}
        disabled={saving}
      />
      <Button className="full security-primary" onClick={continueSetup} disabled={saving}>
        {saving ? "Mengamankan PIN..." : step === "create" ? "Lanjutkan" : "Aktifkan PIN"}
      </Button>
      <div className="prototype-security-note">
        <Icon name="shield" size={17} />
        <span>
          Simulasi prototype. Produksi memerlukan secure storage Android dan sesi backend.
        </span>
      </div>
    </div>
  );
}

function AppLock({
  session,
  unlock,
  biometric,
  forgotPin,
}: {
  session: DemoSession;
  unlock: (pin: string) => Promise<{ success: boolean; remaining: number; lockoutUntil: number }>;
  biometric: () => void;
  forgotPin: () => void;
}) {
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState("");
  const [checking, setChecking] = useState(false);
  const [, setClock] = useState(0);
  const secondsLeft = Math.max(0, Math.ceil((session.lockoutUntil - Date.now()) / 1000));

  useEffect(() => {
    if (!session.lockoutUntil || secondsLeft <= 0) return;
    const timer = window.setInterval(() => setClock((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [session.lockoutUntil, secondsLeft]);

  async function confirmPin() {
    if (pin.length !== 6 || secondsLeft > 0) return;
    setChecking(true);
    const result = await unlock(pin);
    setChecking(false);
    if (!result.success) {
      setPin("");
      setMessage(
        result.lockoutUntil
          ? "Terlalu banyak percobaan. Coba kembali setelah 30 detik."
          : `PIN salah. Tersisa ${result.remaining} percobaan.`,
      );
    }
  }

  return (
    <div className="auth-page app-lock-page">
      <div className="lock-background" />
      <div className="lock-content">
        <BrandLogo layout="horizontal" surface="dark" size="md" className="lock-logo" />
        <span className="lock-icon">
          <Icon name="lock" size={26} />
        </span>
        <h1>Aplikasi Terkunci</h1>
        <p>Masukkan PIN untuk melanjutkan</p>
        <div className="locked-identity">
          <span>{session.role === "admin" ? "SA" : "DL"}</span>
          <div>
            <strong>{session.userName}</strong>
            <small>{session.communityName}</small>
          </div>
        </div>
        <PinDots value={pin} error={Boolean(message)} />
        <div className="lock-message">
          {secondsLeft > 0 ? `Coba lagi dalam ${secondsLeft} detik` : message}
        </div>
        <NumericKeypad
          value={pin}
          setValue={(value) => {
            setPin(value);
            setMessage("");
          }}
          disabled={checking || secondsLeft > 0}
        />
        <Button
          className="full security-primary"
          onClick={confirmPin}
          disabled={pin.length !== 6 || checking || secondsLeft > 0}
        >
          {checking ? "Memeriksa..." : "Buka Aplikasi"}
        </Button>
        {session.biometricEnabled && (
          <Button variant="outline" className="full biometric-unlock" onClick={biometric}>
            <Icon name="fingerprint" size={20} /> Gunakan Biometrik
          </Button>
        )}
        <button className="forgot-pin-link" onClick={forgotPin}>
          Lupa PIN?
        </button>
        <small className="lock-privacy">
          Informasi keuangan disembunyikan sampai aplikasi dibuka.
        </small>
      </div>
    </div>
  );
}

function BiometricSetup({ enable, skip }: { enable: () => void; skip: () => void }) {
  return (
    <div className="auth-page security-auth-page biometric-setup-page">
      <div className="security-brand">
        <BrandLogo layout="horizontal" size="sm" />
      </div>
      <span className="biometric-visual">
        <Icon name="fingerprint" size={62} />
      </span>
      <h1>Aktifkan Biometrik?</h1>
      <p>
        Buka RUKUNIN lebih cepat dengan sidik jari atau pengenalan wajah jika perangkat mendukung.
      </p>
      <div className="biometric-benefits">
        <p>
          <Icon name="check" size={16} /> PIN tetap tersedia sebagai alternatif.
        </p>
        <p>
          <Icon name="check" size={16} /> Dapat dinonaktifkan melalui Keamanan Akun.
        </p>
        <p>
          <Icon name="shield" size={16} /> Ini hanya simulasi antarmuka prototype.
        </p>
      </div>
      <Button className="full security-primary" onClick={enable}>
        <Icon name="fingerprint" size={20} /> Aktifkan Biometrik
      </Button>
      <Button variant="ghost" className="full" onClick={skip}>
        Lewati untuk Sekarang
      </Button>
      <small className="security-disclaimer">
        Produksi Android harus menggunakan API biometrik resmi perangkat.
      </small>
    </div>
  );
}

function PinRecovery({
  step,
  next,
  back,
}: {
  step: "login" | "otp";
  next: () => void;
  back: () => void;
}) {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  return (
    <div className="auth-page form-page recovery-page">
      <Back onClick={back} />
      <div className="security-brand small">
        <BrandLogo layout="horizontal" size="sm" />
      </div>
      <span className="security-kicker">PEMULIHAN PIN</span>
      <h1>{step === "login" ? "Verifikasi Identitas" : "Verifikasi OTP"}</h1>
      <p>
        {step === "login"
          ? "Masuk ulang dengan nomor ponsel dan kata sandi akun."
          : "Masukkan kode yang dikirim ke nomor terdaftar."}
      </p>
      {step === "login" ? (
        <>
          <Field
            label="Nomor Ponsel"
            placeholder="08xx xxxx xxxx"
            icon="phone"
            value={phone}
            onChange={setPhone}
          />
          <Field
            label="Kata Sandi"
            placeholder="Masukkan kata sandi"
            password
            value={password}
            onChange={setPassword}
          />
        </>
      ) : (
        <div className="otp-row recovery-otp">
          {["4", "8", "2", "1", "9", "6"].map((digit, index) => (
            <input key={index} value={digit} readOnly aria-label={`Digit ${index + 1}`} />
          ))}
        </div>
      )}
      {error && <div className="auth-form-notice error">{error}</div>}
      <Button
        className="full security-primary"
        onClick={() => {
          if (step === "login" && (!phone.trim() || !password)) {
            setError("Nomor ponsel dan kata sandi wajib diisi.");
            return;
          }
          setError("");
          next();
        }}
      >
        {step === "login" ? "Lanjutkan Verifikasi" : "Verifikasi & Buat PIN Baru"}
      </Button>
      <div className="prototype-security-note">
        <Icon name="lock" size={17} />
        <span>Tidak ada jalur melewati PIN tanpa verifikasi identitas.</span>
      </div>
    </div>
  );
}

function AuthFlow({
  auth,
  setAuth,
  slide,
  setSlide,
  login,
  setRole,
  registrationAccount,
  startRegistration,
  startLogin,
}: {
  auth: string;
  setAuth: (v: any) => void;
  slide: number;
  setSlide: (v: number) => void;
  login: (e: FormEvent) => void;
  setRole: (r: Role) => void;
  registrationAccount: boolean;
  startRegistration: () => void;
  startLogin: () => void;
}) {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [formNotice, setFormNotice] = useState("");
  const slides = [
    {
      icon: "users",
      title: "Semua urusan warga,\ndalam satu tempat",
      text: "Kelola arisan, kas, dan komunikasi komunitas jadi lebih mudah dan transparan.",
    },
    {
      icon: "chart",
      title: "Keuangan terbuka,\nwarga lebih percaya",
      text: "Pantau iuran, kas, dan laporan komunitas dengan catatan yang jelas.",
    },
    {
      icon: "shield",
      title: "Tumbuh bersama,\ndengan aman",
      text: "Kelola dana komunitas dan temukan informasi perlindungan dari sumber resmi.",
    },
  ];
  if (auth === "onboarding") {
    const s = slides[slide];
    return (
      <div className="auth-page onboarding">
        <BrandLogo layout="horizontal" size="sm" className="onboarding-brand" />
        <button className="skip" onClick={() => setAuth("login")}>
          Lewati
        </button>
        <div className="onboard-visual">
          {slide === 0 ? (
            <img src={BRAND_ASSETS.mascot} alt="Maskot resmi RUKUNIN melambaikan tangan" />
          ) : (
            <div className="feature-orbit">
              <Icon name={s.icon} size={56} />
              <i />
              <i />
              <i />
            </div>
          )}
        </div>
        <div className="onboard-copy">
          <div className="dots">
            {slides.map((_, i) => (
              <span key={i} className={i === slide ? "active" : ""} />
            ))}
          </div>
          <h1>{s.title}</h1>
          <p>{s.text}</p>
          <Button
            className="full"
            onClick={() => (slide < 2 ? setSlide(slide + 1) : setAuth("login"))}
          >
            {slide < 2 ? "Lanjut" : "Mulai Sekarang"} <span>→</span>
          </Button>
        </div>
      </div>
    );
  }
  if (auth === "otp")
    return (
      <div className="auth-page form-page">
        <Back onClick={() => setAuth("register")} />
        <div className="auth-brand small">
          <BrandLogo layout="horizontal" size="sm" />
        </div>
        <h1>Verifikasi nomor Anda</h1>
        <p>
          Kami mengirim 6 digit kode ke <strong>0812 •••• 7821</strong>
        </p>
        <div className="otp-row">
          {["4", "8", "2", "", "", ""].map((n, i) => (
            <input key={i} value={n} readOnly aria-label={`Digit ${i + 1}`} />
          ))}
        </div>
        <p className="timer">
          Kirim ulang dalam <strong>00:42</strong>
        </p>
        <Button
          className="full"
          onClick={() => setAuth(registrationAccount ? "pin-setup" : "community")}
        >
          Verifikasi & Lanjut
        </Button>
      </div>
    );
  if (auth === "community")
    return (
      <div className="auth-page form-page">
        <div className="auth-brand small">
          <BrandLogo layout="horizontal" size="sm" />
        </div>
        <span className="step-label">LANGKAH TERAKHIR</span>
        <h1>Pilih komunitas Anda</h1>
        <p>Anda dapat berpindah komunitas kapan saja.</p>
        <button
          className="community-choice selected"
          onClick={() => setFormNotice("Desa Sukamaju RT 05 RW 03 dipilih")}
        >
          <span className="community-avatar">SM</span>
          <span>
            <strong>Desa Sukamaju RT 05 RW 03</strong>
            <small>Desa Sukamaju · 126 anggota</small>
          </span>
          <span className="radio">
            <Icon name="check" size={14} />
          </span>
        </button>
        <div className="community-choice unavailable" aria-disabled="true">
          <span className="community-avatar alt">KT</span>
          <span>
            <strong>Karang Taruna Desa Sukamaju RW 03</strong>
            <small>Memerlukan undangan komunitas</small>
          </span>
          <span className="radio" />
        </div>
        {formNotice && <div className="auth-form-notice">{formNotice}</div>}
        <Button className="full community-continue" onClick={() => setAuth("pin-setup")}>
          Masuk ke Komunitas
        </Button>
      </div>
    );
  const register = auth === "register";
  function submitAuth(event: FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (register && !fullName.trim()) nextErrors.fullName = "Nama lengkap wajib diisi.";
    if (!phone.trim()) nextErrors.phone = "Nomor ponsel wajib diisi.";
    else if (!/^08[0-9]{8,12}$/.test(phone.replace(/\s/g, "")))
      nextErrors.phone = "Gunakan nomor Indonesia yang valid, diawali 08.";
    if (!password) nextErrors.password = "Kata sandi wajib diisi.";
    else if (register && password.length < 8)
      nextErrors.password = "Kata sandi minimal 8 karakter.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      if (register) setAuth("otp");
      else login(event);
    }, 650);
  }

  function clearError(field: string) {
    if (errors[field]) setErrors({ ...errors, [field]: "" });
  }

  function switchEntry(next: "login" | "register") {
    setErrors({});
    setFormNotice("");
    setLoading(false);
    setFullName("");
    setPhone("");
    setPassword("");
    if (next === "register") startRegistration();
    else startLogin();
    setAuth(next);
  }

  return (
    <div className={`auth-page form-page auth-entry ${register ? "auth-register" : "auth-login"}`}>
      {register && (
        <div className="auth-entry-back">
          <Back onClick={() => switchEntry("login")} />
        </div>
      )}
      <div className="auth-entry-brand">
        <div className="auth-entry-brand-copy">
          <BrandLogo layout="horizontal" size={register ? "md" : "sm"} />
          <p className="auth-tagline">Kelola Bersama, Transparan untuk Semua.</p>
        </div>
        {!register && (
          <img
            className="auth-mascot"
            src={BRAND_ASSETS.mascot}
            alt="Maskot 3D RUKUNIN melambaikan tangan"
          />
        )}
      </div>
      <div className="auth-welcome">
        <h1>{register ? "Buat Akun RUKUNIN" : "Selamat Datang!"}</h1>
        <p>
          {register
            ? "Mulai terhubung dan berkolaborasi dengan komunitas Anda."
            : "Masuk untuk melanjutkan aktivitas komunitas Anda."}
        </p>
      </div>
      <form className="auth-form" onSubmit={submitAuth} noValidate>
        {register && (
          <Field
            label="Nama Lengkap"
            placeholder="Masukkan nama lengkap"
            value={fullName}
            onChange={(value) => {
              setFullName(value);
              clearError("fullName");
            }}
            error={errors.fullName}
            autoComplete="name"
          />
        )}
        <Field
          label="Nomor Ponsel"
          placeholder="08xx xxxx xxxx"
          icon="phone"
          inputMode="numeric"
          autoComplete="tel"
          value={phone}
          onChange={(value) => {
            setPhone(value);
            clearError("phone");
          }}
          error={errors.phone}
        />
        <Field
          label="Kata Sandi"
          placeholder="Masukkan kata sandi"
          password
          autoComplete={register ? "new-password" : "current-password"}
          value={password}
          onChange={(value) => {
            setPassword(value);
            clearError("password");
          }}
          error={errors.password}
          hint={register && !errors.password ? "Minimal 8 karakter." : undefined}
        />
        {!register && (
          <button
            type="button"
            className="forgot"
            onClick={() =>
              setFormNotice("Petunjuk pemulihan kata sandi siap dikirim ke nomor Anda.")
            }
          >
            Lupa Kata Sandi?
          </button>
        )}
        {formNotice && <div className="auth-form-notice">{formNotice}</div>}
        <Button type="submit" className="full auth-submit" disabled={loading}>
          {loading ? (
            <>
              <span className="button-spinner" /> {register ? "Menyiapkan akun..." : "Memproses..."}
            </>
          ) : register ? (
            "Daftar Sekarang"
          ) : (
            "Masuk"
          )}
        </Button>
      </form>
      {!register && (
        <div className="demo-role">
          <strong>Akses Cepat Prototype</strong>
          <span>Mode akses cepat untuk demonstrasi prototype.</span>
          <div>
            <button
              type="button"
              onClick={() => {
                startLogin();
                setRole("member");
                setAuth("community");
              }}
            >
              <span>
                <Icon name="user" size={17} />
              </span>
              <div>
                Masuk sebagai<strong>Anggota</strong>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                startLogin();
                setRole("admin");
                setAuth("community");
              }}
            >
              <span>
                <Icon name="shield" size={17} />
              </span>
              <div>
                Masuk sebagai<strong>Pengurus</strong>
              </div>
            </button>
          </div>
        </div>
      )}
      <p className="auth-switch">
        {register ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
        <button onClick={() => switchEntry(register ? "login" : "register")}>
          {register ? "Masuk" : "Daftar"}
        </button>
      </p>
      <p className="terms">
        Dengan melanjutkan, Anda menyetujui{" "}
        <button
          type="button"
          onClick={() => setFormNotice("Ketentuan Layanan dibuka dalam prototype.")}
        >
          Ketentuan Layanan
        </button>{" "}
        dan{" "}
        <button
          type="button"
          onClick={() => setFormNotice("Kebijakan Privasi dibuka dalam prototype.")}
        >
          Kebijakan Privasi
        </button>{" "}
        RUKUNIN.
      </p>
    </div>
  );
}

function Field({
  label,
  placeholder,
  password = false,
  icon,
  inputMode,
  autoComplete,
  value,
  onChange,
  error,
  hint,
}: {
  label: string;
  placeholder: string;
  password?: boolean;
  icon?: string;
  inputMode?: "numeric" | "tel" | "text";
  autoComplete?: string;
  value?: string;
  onChange?: (value: string) => void;
  error?: string;
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label className={`field ${error ? "has-error" : ""}`}>
      <span>{label}</span>
      <div>
        {icon && <Icon name={icon} size={18} className="field-leading-icon" />}
        <input
          type={password && !visible ? "password" : "text"}
          placeholder={placeholder}
          inputMode={inputMode}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        />
        {password && (
          <button
            type="button"
            className="password-toggle"
            onClick={(event) => {
              event.preventDefault();
              setVisible(!visible);
            }}
            aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          >
            <Icon name={visible ? "eyeOff" : "eye"} size={18} />
          </button>
        )}
      </div>
      {error ? (
        <small className="field-message error">{error}</small>
      ) : hint ? (
        <small className="field-message">{hint}</small>
      ) : null}
    </label>
  );
}

function Back({ onClick }: { onClick: () => void }) {
  return (
    <button className="back-button" onClick={onClick}>
      <Icon name="back" />
    </button>
  );
}

function NoCommunityState({ join, invitations }: { join: () => void; invitations: () => void }) {
  return (
    <div className="no-community-state">
      <div className="empty-community-visual">
        <span>
          <Icon name="users" size={42} />
        </span>
        <i />
        <i />
      </div>
      <span className="empty-kicker">AKUN BERHASIL DIBUAT</span>
      <h2>Selamat Datang di RUKUNIN!</h2>
      <p>
        Anda belum tergabung dalam komunitas mana pun. Bergabunglah dengan komunitas Anda untuk
        mulai menikmati layanan RUKUNIN.
      </p>
      <Button className="full" onClick={join}>
        <Icon name="plus" size={18} /> Masukkan Kode Undangan
      </Button>
      <Button variant="outline" className="full" onClick={invitations}>
        <Icon name="send" size={18} /> Lihat Undangan Saya
      </Button>
      <div className="empty-community-help">
        <Icon name="chat" size={18} />
        <span>Belum memiliki undangan? Hubungi pengurus komunitas Anda.</span>
      </div>
      <div className="empty-community-privacy">
        <Icon name="shield" size={18} />
        <span>Informasi keuangan hanya tersedia setelah Anda menyetujui undangan komunitas.</span>
      </div>
    </div>
  );
}

function InvitationLanding({
  membership,
  join,
  invitations,
}: {
  membership: MembershipState;
  join: () => void;
  invitations: () => void;
}) {
  const pending = membership.invitations.filter((item) => item.status === "pending").length;
  return (
    <div className="invitation-landing">
      <div className="invitation-landing-card">
        <span>
          <Icon name="send" size={25} />
        </span>
        <div>
          <small>UNDANGAN KOMUNITAS</small>
          <h2>{pending ? `${pending} undangan baru` : "Belum ada undangan baru"}</h2>
          <p>Setiap undangan memerlukan persetujuan Anda sebelum keanggotaan aktif.</p>
        </div>
      </div>
      <button className="invitation-choice" onClick={join}>
        <span>
          <Icon name="plus" />
        </span>
        <div>
          <strong>Masukkan Kode Undangan</strong>
          <small>Gunakan kode unik dari pengurus</small>
        </div>
        <Icon name="chevron" />
      </button>
      <button className="invitation-choice" onClick={invitations}>
        <span>
          <Icon name="file" />
        </span>
        <div>
          <strong>Lihat Undangan Saya</strong>
          <small>Undangan aktif dan riwayat respons</small>
        </div>
        {pending > 0 && <b>{pending}</b>}
        <Icon name="chevron" />
      </button>
      <div className="prototype-session-note">
        <Icon name="shield" />
        <p>
          Kode dan notifikasi pada prototype menggunakan data simulasi. Validasi produksi wajib
          dilakukan di backend.
        </p>
      </div>
    </div>
  );
}

function Home({
  role,
  go,
  notify,
  social,
  community,
  accountId,
}: {
  role: Role;
  go: (v: View) => void;
  notify: (s: string) => void;
  social: SocialState;
  community: CommunityMembership;
  accountId: string;
}) {
  const insurance = loadInsuranceState(accountId, community.id);
  return (
    <>
      <div className="role-banner">
        <span className="avatar">DL</span>
        <div>
          <strong>{role === "admin" ? community.chairName : "Dewi Lestari"}</strong>
          <small>{role === "admin" ? "Ketua · Pengurus Komunitas" : "Anggota sejak 2022"}</small>
        </div>
        <span className={`role-chip ${role}`}>{role === "admin" ? "PENGURUS" : "ANGGOTA"}</span>
      </div>
      {role === "admin" ? (
        <AdminSummary go={go} notify={notify} community={community} />
      ) : (
        <MemberSummary go={go} community={community} />
      )}
      <SectionHead title="Akses cepat" />
      <div className="quick-grid">
        <Quick
          icon="coins"
          label={role === "admin" ? "RukunArisan" : "Arisan Saya"}
          color="blue"
          onClick={() => go("arisan")}
        />
        <Quick
          icon="wallet"
          label={role === "admin" ? "Catat Kas" : "Kas Warga"}
          color="yellow"
          onClick={() => go("cash")}
        />
        <Quick icon="chart" label="RukunInvest" color="teal" onClick={() => go("invest")} />
        <Quick icon="video" label="Pertemuan" color="violet" onClick={() => go("meeting")} />
      </div>
      <button className={`peduli-home-card ${role}`} onClick={() => go("peduli")}>
        <span className="peduli-home-icon">
          <Icon name="heart" />
        </span>
        <div>
          <span>RUKUNPEDULI · {community.shortName}</span>
          <strong>{rupiah(socialBalance(social, community.finance.socialBalance))}</strong>
          <small>
            {role === "admin"
              ? "2 pengajuan perlu ditinjau · 1 darurat"
              : "Dana sosial tersedia · Bantuan terbaru terverifikasi"}
          </small>
        </div>
        <span className="peduli-home-action">
          {role === "admin" ? "Kelola" : "Lihat · Ajukan"} <Icon name="chevron" size={14} />
        </span>
      </button>
      <button className="insurance-home-card" onClick={() => go("insurance")}>
        <span>
          <Icon name="shield" />
        </span>
        <div>
          <small>RUKUNASURANSI · AGREGATOR INFORMASI</small>
          <strong>Temukan perlindungan yang tepat</strong>
          <p>{insurance.savedProductIds.length} produk tersimpan · Katalog penyedia resmi</p>
        </div>
        <b>
          Lihat Perlindungan <Icon name="chevron" size={14} />
        </b>
      </button>
      <SectionHead title="Pengumuman terbaru" action="Lihat semua" />
      <article className="announcement-card">
        <div className="announce-icon">
          <Icon name="megaphone" />
        </div>
        <div>
          <span className="official">RESMI · PENGURUS</span>
          <h3>{community.announcementTitle}</h3>
          <p>Minggu, 22 Juni pukul 07.00. Titik kumpul di Balai Warga.</p>
          <small>2 jam lalu</small>
        </div>
      </article>
      <div className="meeting-strip" onClick={() => go("meeting")}>
        <div className="date-box">
          <strong>24</strong>
          <span>JUN</span>
        </div>
        <div>
          <small>PERTEMUAN BERIKUTNYA</small>
          <strong>{community.meetingTitle}</strong>
          <span>19.30 WIB · Online</span>
        </div>
        <Icon name="chevron" />
      </div>
    </>
  );
}

function MemberSummary({
  go,
  community,
}: {
  go: (v: View) => void;
  community: CommunityMembership;
}) {
  const investment = loadInvestmentState(
    community.id,
    community.finance.cashBalance,
    community.chairName,
  );
  return (
    <section className="hero-card">
      <div className="hero-top">
        <span>{community.finance.arisanName}</span>
        <span className="status pending">Jatuh tempo 3 hari</span>
      </div>
      <h2>{rupiah(community.finance.arisanDue)}</h2>
      <p>Iuran periode Juni 2025</p>
      <div className="hero-actions">
        <Button variant="secondary" onClick={() => go("payment")}>
          Bayar sekarang
        </Button>
        <button onClick={() => go("arisan")}>
          Lihat detail <Icon name="chevron" size={15} />
        </button>
      </div>
      <div className="hero-stats">
        <div>
          <span>Saldo kas</span>
          <strong>{rupiah(community.finance.cashBalance)}</strong>
        </div>
        <div>
          <span>Status iuran</span>
          <strong className="good">Lunas</strong>
        </div>
        <div>
          <span>RukunInvest</span>
          <strong>{rupiah(investment.currentInvestmentValue)}</strong>
        </div>
      </div>
    </section>
  );
}

function AdminSummary({
  go,
  notify,
  community,
}: {
  go: (v: View) => void;
  notify: (s: string) => void;
  community: CommunityMembership;
}) {
  const investment = loadInvestmentState(
    community.id,
    community.finance.cashBalance,
    community.chairName,
  );
  return (
    <section className="admin-hero">
      <div className="admin-hero-head">
        <div>
          <span>Dana terpantau</span>
          <h2>{rupiah(community.finance.cashBalance + investment.currentInvestmentValue)}</h2>
          <small>Kas aktual + nilai investasi aktual simulasi</small>
        </div>
        <div className="secure">
          <Icon name="shield" size={18} /> Aman
        </div>
      </div>
      <div className="admin-metrics">
        <div>
          <span>Kas aktif</span>
          <strong>{rupiah(community.finance.cashBalance)}</strong>
          <small>+8,4% bulan ini</small>
        </div>
        <div>
          <span>RukunInvest</span>
          <strong>{rupiah(investment.currentInvestmentValue)}</strong>
          <small>Pokok {rupiah(investment.investedPrincipal)} · rencana tidak dihitung</small>
        </div>
      </div>
      <Button variant="secondary" className="admin-action" onClick={() => go("cash")}>
        Tinjau laporan bulan ini
      </Button>
    </section>
  );
}

function Quick({
  icon,
  label,
  color,
  onClick,
}: {
  icon: string;
  label: string;
  color: string;
  onClick: () => void;
}) {
  return (
    <button className="quick" onClick={onClick}>
      <span className={color}>
        <Icon name={icon} />
      </span>
      <strong>{label}</strong>
    </button>
  );
}
function SectionHead({ title, action }: { title: string; action?: string }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {action && <span className="section-caption">{action}</span>}
    </div>
  );
}

function MascotGuide({ title, text }: { title: string; text: string }) {
  return (
    <aside className="mascot-guide">
      <img src={BRAND_ASSETS.mascot} alt="" aria-hidden="true" />
      <div>
        <span>TIPS DARI RUKI</span>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
    </aside>
  );
}

function Finance({
  role,
  go,
  setModal,
  social,
  community,
  accountId,
}: {
  role: Role;
  go: (v: View) => void;
  setModal: (v: string) => void;
  social: SocialState;
  community: CommunityMembership;
  accountId: string;
}) {
  const investment = loadInvestmentState(
    community.id,
    community.finance.cashBalance,
    community.chairName,
  );
  return (
    <>
      <div className="finance-total">
        <span>
          Total dana terpantau <Icon name="eye" size={16} />
        </span>
        <h2>{rupiah(community.finance.cashBalance + investment.currentInvestmentValue)}</h2>
        <small>Kas aktual + nilai investasi aktual · dana sosial ditampilkan terpisah</small>
      </div>
      <div className="separation-note">
        <Icon name="shield" size={20} />
        <div>
          <strong>Dana tercatat secara terpisah</strong>
          <span>Setiap transaksi memiliki kategori dan jejak audit.</span>
        </div>
      </div>
      <SectionHead title="Keuangan komunitas" />
      <button className="finance-card arisan" onClick={() => go("arisan")}>
        <div className="finance-card-icon">
          <Icon name="users" />
        </div>
        <div>
          <span>RUKUNARISAN · ARISAN DIGITAL</span>
          <h3>{community.finance.arisanName}</h3>
          <p>18 dari 20 anggota sudah membayar</p>
          <Progress value={90} />
        </div>
        <Icon name="chevron" />
      </button>
      <button className="finance-card cash" onClick={() => go("cash")}>
        <div className="finance-card-icon">
          <Icon name="wallet" />
        </div>
        <div>
          <span>RUKUNKAS · KAS KOMUNITAS</span>
          <h3>{rupiah(community.finance.cashBalance)}</h3>
          <p>Masuk Rp4,8 jt · Keluar Rp2,1 jt</p>
          <div className="mini-bars">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
        <Icon name="chevron" />
      </button>
      <button className="invest-card" onClick={() => go("invest")}>
        <div className="invest-card-top">
          <span className="invest-logo">
            <Icon name="chart" />
          </span>
          <div>
            <span>RUKUNINVEST</span>
            <h3>{role === "admin" ? "Kelola rencana investasi" : "Laporan investasi komunitas"}</h3>
          </div>
          <Icon name="chevron" />
        </div>
        <div className="invest-numbers">
          <div>
            <span>Dana dialokasikan</span>
            <strong>{rupiah(investment.currentInvestmentValue)}</strong>
          </div>
          <div>
            <span>Perkembangan</span>
            <strong>+4,8%</strong>
          </div>
        </div>
        <div className="access-note">
          <Icon name={role === "admin" ? "shield" : "eye"} size={15} />
          {role === "admin"
            ? "Akses pengelolaan aktif untuk Pengurus"
            : "Mode lihat saja · Dipublikasikan Pengurus"}
        </div>
      </button>
      <button className="peduli-finance-card" onClick={() => go("peduli")}>
        <span className="peduli-finance-icon">
          <Icon name="heart" />
        </span>
        <div>
          <span>RUKUNPEDULI · DANA SOSIAL</span>
          <h3>{rupiah(socialBalance(social, community.finance.socialBalance))}</h3>
          <p>
            {role === "admin"
              ? "2 pengajuan menunggu pemeriksaan"
              : "Dari warga, untuk warga · Bantuan bukan pinjaman"}
          </p>
        </div>
        <Icon name="chevron" />
      </button>
      <button className="insurance-finance-card" onClick={() => go("insurance")}>
        <span>
          <Icon name="shield" />
        </span>
        <div>
          <small>RUKUNASURANSI · AKSES PENYEDIA RESMI</small>
          <h3>Agregator informasi asuransi</h3>
          <p>
            {loadInsuranceState(accountId, community.id).savedProductIds.length} produk tersimpan ·
            Transaksi dilakukan di website penyedia
          </p>
        </div>
        <Icon name="chevron" />
      </button>
      {role === "admin" && (
        <Button className="full add-transaction" onClick={() => setModal("cash")}>
          <Icon name="plus" size={18} /> Catat transaksi
        </Button>
      )}
    </>
  );
}

function Community({
  role,
  go,
  notify,
  community,
  invitationCount,
  announcementPublished,
}: {
  role: Role;
  go: (view: View) => void;
  notify: (s: string) => void;
  community: CommunityMembership;
  invitationCount: number;
  announcementPublished: (announcement: CommunityAnnouncement) => void;
}) {
  const [tab, setTab] = useState<"chat" | "announcements" | "members">("chat");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState(() => loadMessages(community.id));
  const [attachmentMenu, setAttachmentMenu] = useState(false);
  const [attachment, setAttachment] = useState("");
  const [announcements, setAnnouncements] = useState(() =>
    loadAnnouncements(community.id, community.name),
  );
  const [announcementFilter, setAnnouncementFilter] = useState<"all" | "important" | "latest">(
    "all",
  );
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<CommunityAnnouncement | null>(
    null,
  );
  const [announcementEditor, setAnnouncementEditor] = useState(false);
  const [previewAnnouncement, setPreviewAnnouncement] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<string | null>(null);
  const [announcementError, setAnnouncementError] = useState("");
  const [announcementForm, setAnnouncementForm] = useState({
    title: "",
    category: "Informasi Umum",
    body: "",
    attachment: "",
    priority: "Normal" as CommunityAnnouncement["priority"],
    pinned: false,
  });
  const [memberQuery, setMemberQuery] = useState("");
  const [memberFilter, setMemberFilter] = useState<"all" | "admins" | "members" | "active">("all");
  const [selectedMember, setSelectedMember] = useState<DemoMember | null>(null);

  useEffect(() => {
    setMessages(loadMessages(community.id));
    setAnnouncements(loadAnnouncements(community.id, community.name));
    setSelectedAnnouncement(null);
    setSelectedMember(null);
    setTab("chat");
  }, [community.id, community.name]);

  function sendMessage() {
    const clean = message.trim();
    if (!clean && !attachment) return;
    const next = [
      ...messages,
      {
        id: `${community.id}:message-${Date.now()}`,
        communityId: community.id,
        sender: role === "admin" ? community.chairName : "Dewi Lestari",
        initials: role === "admin" ? "SA" : "DL",
        body: clean || `Lampiran: ${attachment}`,
        own: true,
        sentAt: Date.now(),
        status: "terkirim" as const,
        attachment: attachment || undefined,
      },
    ];
    setMessages(next);
    saveMessages(community.id, next);
    setMessage("");
    setAttachment("");
    notify("Pesan ditambahkan ke percakapan lokal");
  }

  function openAnnouncement(item: CommunityAnnouncement) {
    const next = announcements.map((announcement) =>
      announcement.id === item.id ? { ...announcement, read: true } : announcement,
    );
    setAnnouncements(next);
    saveAnnouncements(community.id, next);
    setSelectedAnnouncement({ ...item, read: true });
  }

  function startAnnouncementEditor(item?: CommunityAnnouncement) {
    if (role !== "admin") {
      notify("Hanya Pengurus yang dapat mengelola pengumuman");
      return;
    }
    setEditingAnnouncementId(item?.id || null);
    setAnnouncementForm({
      title: item?.title || "",
      category: item?.category || "Informasi Umum",
      body: item?.body || "",
      attachment: item?.attachment || "",
      priority: item?.priority || "Normal",
      pinned: item?.pinned || false,
    });
    setAnnouncementError("");
    setPreviewAnnouncement(false);
    setAnnouncementEditor(true);
  }

  function reviewAnnouncement() {
    if (role !== "admin") return;
    if (announcementForm.title.trim().length < 5 || announcementForm.body.trim().length < 15) {
      setAnnouncementError("Judul minimal 5 karakter dan isi minimal 15 karakter.");
      return;
    }
    setAnnouncementError("");
    setPreviewAnnouncement(true);
  }

  function publishAnnouncement() {
    if (role !== "admin" || !previewAnnouncement) return;
    const saved: CommunityAnnouncement = {
      id: editingAnnouncementId || `${community.id}:announcement-${Date.now()}`,
      communityId: community.id,
      title: announcementForm.title.trim(),
      category: announcementForm.category,
      summary: announcementForm.body.trim().slice(0, 100),
      body: announcementForm.body.trim(),
      attachment: announcementForm.attachment.trim() || undefined,
      priority: announcementForm.priority,
      pinned: announcementForm.pinned,
      author: `${community.chairName} · Ketua`,
      publishedAt: Date.now(),
      read: true,
      createdBy: "demo-admin",
    };
    const next = editingAnnouncementId
      ? announcements.map((item) => (item.id === editingAnnouncementId ? saved : item))
      : [saved, ...announcements];
    setAnnouncements(next);
    saveAnnouncements(community.id, next);
    announcementPublished(saved);
    setAnnouncementEditor(false);
    setPreviewAnnouncement(false);
    setConfirmPublish(false);
    setSelectedAnnouncement(saved);
    notify(editingAnnouncementId ? "Pengumuman diperbarui" : "Pengumuman dipublikasikan");
  }

  function updateAnnouncement(
    item: CommunityAnnouncement,
    changes: Partial<CommunityAnnouncement>,
  ) {
    if (role !== "admin") return;
    const next = announcements.map((announcement) =>
      announcement.id === item.id ? { ...announcement, ...changes } : announcement,
    );
    setAnnouncements(next);
    saveAnnouncements(community.id, next);
    setSelectedAnnouncement({ ...item, ...changes });
  }

  const members = demoMembers(community.id);
  const visibleMembers = members.filter((member) => {
    const matchesQuery = member.name.toLowerCase().includes(memberQuery.trim().toLowerCase());
    const matchesFilter =
      memberFilter === "all" ||
      (memberFilter === "admins" && member.role !== "Anggota") ||
      (memberFilter === "members" && member.role === "Anggota") ||
      (memberFilter === "active" && member.membership === "Aktif");
    return matchesQuery && matchesFilter;
  });
  const visibleAnnouncements = [...announcements]
    .filter((item) =>
      announcementFilter === "important"
        ? item.pinned || item.priority !== "Normal"
        : announcementFilter === "latest"
          ? Date.now() - item.publishedAt < 3 * 24 * 60 * 60_000
          : true,
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.publishedAt - a.publishedAt);

  if (announcementEditor) {
    return (
      <div className="community-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setAnnouncementEditor(false)} />
          <div>
            <h2>{editingAnnouncementId ? "Edit Pengumuman" : "Buat Pengumuman"}</h2>
            <p>Khusus Pengurus · {community.shortName}</p>
          </div>
        </div>
        {previewAnnouncement ? (
          <>
            <span className="preview-label">PREVIEW PENGUMUMAN</span>
            <article className="announcement-detail">
              <span className={`priority ${announcementForm.priority.toLowerCase()}`}>
                {announcementForm.priority}
              </span>
              <h2>{announcementForm.title}</h2>
              <small>
                {announcementForm.category} · {community.chairName}
              </small>
              <p>{announcementForm.body}</p>
              {announcementForm.attachment && <b>Lampiran: {announcementForm.attachment}</b>}
            </article>
            <div className="editor-actions">
              <Button variant="outline" onClick={() => setPreviewAnnouncement(false)}>
                Kembali Edit
              </Button>
              <Button onClick={() => setConfirmPublish(true)}>Publikasikan</Button>
            </div>
          </>
        ) : (
          <>
            <Field
              label="Judul pengumuman"
              placeholder="Masukkan judul"
              value={announcementForm.title}
              onChange={(title) => setAnnouncementForm({ ...announcementForm, title })}
            />
            <label className="field">
              <span>Kategori</span>
              <select
                value={announcementForm.category}
                onChange={(event) =>
                  setAnnouncementForm({ ...announcementForm, category: event.target.value })
                }
              >
                {[
                  "Informasi Umum",
                  "Kegiatan Warga",
                  "Arisan",
                  "Keuangan",
                  "Dana Sosial",
                  "Musyawarah",
                  "Keadaan Darurat",
                ].map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <label className="social-textarea">
              <span>Isi pengumuman</span>
              <textarea
                value={announcementForm.body}
                onChange={(event) =>
                  setAnnouncementForm({ ...announcementForm, body: event.target.value })
                }
                placeholder="Tulis informasi lengkap"
              />
            </label>
            <Field
              label="Lampiran opsional"
              placeholder="Nama dokumen atau tautan simulasi"
              value={announcementForm.attachment}
              onChange={(attachment) => setAnnouncementForm({ ...announcementForm, attachment })}
            />
            <label className="field">
              <span>Tingkat prioritas</span>
              <select
                value={announcementForm.priority}
                onChange={(event) =>
                  setAnnouncementForm({
                    ...announcementForm,
                    priority: event.target.value as CommunityAnnouncement["priority"],
                  })
                }
              >
                <option>Normal</option>
                <option>Penting</option>
                <option>Mendesak</option>
              </select>
            </label>
            <label className="consent-check">
              <input
                type="checkbox"
                checked={announcementForm.pinned}
                onChange={(event) =>
                  setAnnouncementForm({ ...announcementForm, pinned: event.target.checked })
                }
              />
              <span>Sematkan pengumuman di bagian atas</span>
            </label>
            {announcementError && <div className="auth-form-notice error">{announcementError}</div>}
            <Button className="full" onClick={reviewAnnouncement}>
              Lihat Preview
            </Button>
          </>
        )}
        {confirmPublish && (
          <div className="inline-confirm">
            <strong>Publikasikan pengumuman ini?</strong>
            <p>Pengumuman akan tampil untuk anggota komunitas aktif.</p>
            <div>
              <Button variant="outline" onClick={() => setConfirmPublish(false)}>
                Batal
              </Button>
              <Button onClick={publishAnnouncement}>Ya, Publikasikan</Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (selectedAnnouncement) {
    return (
      <div className="community-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setSelectedAnnouncement(null)} />
          <div>
            <h2>Detail Pengumuman</h2>
            <p>{community.shortName}</p>
          </div>
        </div>
        <article className="announcement-detail">
          {selectedAnnouncement.pinned && <span className="pinned-label">DISEMATKAN</span>}
          <span className={`priority ${selectedAnnouncement.priority.toLowerCase()}`}>
            {selectedAnnouncement.priority}
          </span>
          <h2>{selectedAnnouncement.title}</h2>
          <small>
            {selectedAnnouncement.category} · {selectedAnnouncement.author} ·{" "}
            {new Date(selectedAnnouncement.publishedAt).toLocaleDateString("id-ID")}
          </small>
          <p>{selectedAnnouncement.body}</p>
          {selectedAnnouncement.attachment && <b>Lampiran: {selectedAnnouncement.attachment}</b>}
        </article>
        {role === "admin" && selectedAnnouncement.createdBy === "demo-admin" && (
          <div className="announcement-admin-actions">
            <Button variant="outline" onClick={() => startAnnouncementEditor(selectedAnnouncement)}>
              Edit
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                updateAnnouncement(selectedAnnouncement, { pinned: !selectedAnnouncement.pinned })
              }
            >
              {selectedAnnouncement.pinned ? "Lepas Sematan" : "Sematkan"}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!window.confirm("Hapus pengumuman ini? Tindakan tidak dapat dibatalkan."))
                  return;
                const next = announcements.filter((item) => item.id !== selectedAnnouncement.id);
                setAnnouncements(next);
                saveAnnouncements(community.id, next);
                setSelectedAnnouncement(null);
                notify("Pengumuman dihapus");
              }}
            >
              Hapus
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (selectedMember) {
    return (
      <div className="community-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setSelectedMember(null)} />
          <div>
            <h2>Detail Anggota</h2>
            <p>Informasi keanggotaan</p>
          </div>
        </div>
        <div className="member-detail-card">
          <span>{selectedMember.initials}</span>
          <h2>{selectedMember.name}</h2>
          <b>{selectedMember.role}</b>
          <p>Status keanggotaan: {selectedMember.membership}</p>
          <p>{selectedMember.lastActive}</p>
          <p>Kontak terlindungi: {selectedMember.phone}</p>
          {role === "admin" && <small>ID administrasi: {selectedMember.id}</small>}
        </div>
        <div className="privacy-note">
          <Icon name="lock" />
          <p>Nomor lengkap dan data sensitif tidak ditampilkan pada daftar anggota.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="membership-access-row">
        <button onClick={() => go("join-community")}>
          <span>
            <Icon name="plus" />
          </span>
          <div>
            <strong>Masukkan Kode</strong>
            <small>Gabung komunitas lain</small>
          </div>
          <Icon name="chevron" />
        </button>
        <button onClick={() => go("my-invitations")}>
          <span>
            <Icon name="send" />
          </span>
          <div>
            <strong>Undangan Saya</strong>
            <small>
              {invitationCount ? `${invitationCount} menunggu respons` : "Lihat riwayat undangan"}
            </small>
          </div>
          {invitationCount > 0 && <b>{invitationCount}</b>}
          <Icon name="chevron" />
        </button>
        {role === "admin" && (
          <button onClick={() => go("member-management")}>
            <span>
              <Icon name="users" />
            </span>
            <div>
              <strong>Kelola Anggota</strong>
              <small>Undang & pantau keanggotaan</small>
            </div>
            <Icon name="chevron" />
          </button>
        )}
      </div>
      <div className="community-tabs">
        <button className={tab === "chat" ? "active" : ""} onClick={() => setTab("chat")}>
          Percakapan
        </button>
        <button
          className={tab === "announcements" ? "active" : ""}
          onClick={() => setTab("announcements")}
        >
          Pengumuman <span>{announcements.filter((item) => !item.read).length}</span>
        </button>
        <button className={tab === "members" ? "active" : ""} onClick={() => setTab("members")}>
          Anggota
        </button>
      </div>
      {tab === "chat" && (
        <>
          {messages.length ? (
            <div className="community-chat-list">
              {messages.map((item) => (
                <div className={`chat-row ${item.own ? "own" : ""}`} key={item.id}>
                  {!item.own && <span className="chat-avatar blue">{item.initials}</span>}
                  <div>
                    {!item.own && <small>{item.sender}</small>}
                    <p>{item.body}</p>
                    {item.attachment && <b>Lampiran · {item.attachment}</b>}
                    <span>
                      {new Date(item.sentAt).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      {item.own ? `· ${item.status}` : ""}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="community-empty">
              <Icon name="chat" size={30} />
              <strong>Belum ada percakapan</strong>
              <p>Mulai percakapan pertama untuk komunitas ini.</p>
            </div>
          )}
          <div className="local-simulation-note">
            Chat disimpan lokal pada perangkat ini dan belum real-time antarperangkat.
          </div>
          {attachmentMenu && (
            <div className="attachment-menu">
              {["Foto kegiatan", "Dokumen PDF", "Lokasi pertemuan"].map((item) => (
                <button
                  key={item}
                  onClick={() => {
                    setAttachment(item);
                    setAttachmentMenu(false);
                  }}
                >
                  <Icon
                    name={
                      item.includes("Foto")
                        ? "activity"
                        : item.includes("PDF")
                          ? "file"
                          : "calendar"
                    }
                  />
                  {item}
                </button>
              ))}
            </div>
          )}
          {attachment && (
            <div className="selected-attachment">
              {attachment} <button onClick={() => setAttachment("")}>Hapus</button>
            </div>
          )}
          <div className="chat-input">
            <button onClick={() => setAttachmentMenu(!attachmentMenu)} aria-label="Tambah lampiran">
              <Icon name="plus" size={18} />
            </button>
            <input
              placeholder="Tulis pesan..."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) sendMessage();
              }}
            />
            <button className="send" onClick={sendMessage} aria-label="Kirim pesan">
              <Icon name="send" size={18} />
            </button>
          </div>
        </>
      )}
      {tab === "announcements" && (
        <div className="announcement-tab">
          {role === "admin" && (
            <Button className="full" onClick={() => startAnnouncementEditor()}>
              <Icon name="plus" size={18} /> Buat Pengumuman
            </Button>
          )}
          <div className="filter-pills">
            {(["all", "important", "latest"] as const).map((filter) => (
              <button
                key={filter}
                className={announcementFilter === filter ? "active" : ""}
                onClick={() => setAnnouncementFilter(filter)}
              >
                {filter === "all" ? "Semua" : filter === "important" ? "Penting" : "Terbaru"}
              </button>
            ))}
          </div>
          {visibleAnnouncements.map((item) => (
            <button
              key={item.id}
              className={`announcement-list-card ${!item.read ? "unread" : ""}`}
              onClick={() => openAnnouncement(item)}
            >
              <span>
                <Icon name={item.pinned ? "megaphone" : "file"} />
              </span>
              <div>
                <small>
                  {item.category} · {item.priority}
                </small>
                <strong>{item.title}</strong>
                <p>{item.summary}</p>
                <small>
                  {item.author} · {new Date(item.publishedAt).toLocaleDateString("id-ID")}
                </small>
              </div>
              {!item.read && <i />}
              <Icon name="chevron" />
            </button>
          ))}
        </div>
      )}
      {tab === "members" && (
        <div className="member-tab">
          {role === "admin" && (
            <Button className="full" onClick={() => go("member-management")}>
              <Icon name="users" size={18} /> Kelola Anggota Komunitas
            </Button>
          )}
          <label className="member-search">
            <Icon name="users" size={18} />
            <input
              value={memberQuery}
              onChange={(event) => setMemberQuery(event.target.value)}
              placeholder="Cari nama anggota"
            />
          </label>
          <div className="filter-pills">
            {(["all", "admins", "members", "active"] as const).map((filter) => (
              <button
                key={filter}
                className={memberFilter === filter ? "active" : ""}
                onClick={() => setMemberFilter(filter)}
              >
                {filter === "all"
                  ? "Semua"
                  : filter === "admins"
                    ? "Pengurus"
                    : filter === "members"
                      ? "Anggota"
                      : "Status Aktif"}
              </button>
            ))}
          </div>
          <p className="sample-count">
            {members.length} contoh anggota dari {community.memberCount} anggota
          </p>
          {visibleMembers.map((member) => (
            <button
              className="member-list-card"
              key={member.id}
              onClick={() => setSelectedMember(member)}
            >
              <span>{member.initials}</span>
              <div>
                <strong>{member.name}</strong>
                <small>
                  {member.role} · {member.membership}
                </small>
                <p>{member.lastActive}</p>
              </div>
              {role === "admin" && <small>{member.phone}</small>}
              <Icon name="chevron" />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function Activity({
  go,
  notify,
  community,
}: {
  go: (v: View) => void;
  notify: (s: string) => void;
  community: CommunityMembership;
}) {
  const [activityTab, setActivityTab] = useState<"upcoming" | "history">("upcoming");
  return (
    <>
      <div className="activity-tabs">
        <button
          className={activityTab === "upcoming" ? "active" : ""}
          onClick={() => setActivityTab("upcoming")}
        >
          Akan datang
        </button>
        <button
          className={activityTab === "history" ? "active" : ""}
          onClick={() => setActivityTab("history")}
        >
          Riwayat
        </button>
      </div>
      {activityTab === "upcoming" ? (
        <div className="next-meeting">
          <span className="live-pill">PERTEMUAN TERDEKAT</span>
          <div className="meeting-title">
            <div className="calendar-big">
              <span>JUN</span>
              <strong>24</strong>
            </div>
            <div>
              <h2>{community.meetingTitle}</h2>
              <p>Selasa · 19.30–21.00 WIB</p>
              <small>{community.meetingRoomName}</small>
            </div>
          </div>
          <div className="agenda">
            <strong>Agenda</strong>
            <p>Evaluasi kas, persiapan HUT RI, dan persetujuan rencana RukunInvest.</p>
          </div>
          <Button className="full" onClick={() => go("meeting")}>
            <Icon name="video" size={18} /> Lihat detail pertemuan
          </Button>
        </div>
      ) : (
        <div className="activity-history-card">
          <Icon name="check" />
          <div>
            <strong>Musyawarah Mei selesai</strong>
            <p>Notulen dan keputusan telah dipublikasikan.</p>
            <small>28 Mei 2025</small>
          </div>
        </div>
      )}
      <SectionHead title="Aktivitas lainnya" />
      <Timeline
        icon="wallet"
        title="Laporan kas dipublikasikan"
        meta="Hari ini · 09.12"
        color="blue"
      />
      <Timeline
        icon="check"
        title="Pembayaran diverifikasi"
        meta="Kemarin · Arisan Melati"
        color="green"
      />
      <Timeline
        icon="users"
        title="Hasil musyawarah dicatat"
        meta="18 Juni · 42 peserta"
        color="yellow"
      />
      <button className="reminder" onClick={() => notify("Pengingat pertemuan diaktifkan")}>
        <Icon name="bell" />
        <span>
          <strong>Aktifkan pengingat kegiatan</strong>
          <small>Dapatkan notifikasi 30 menit sebelumnya</small>
        </span>
        <span className="toggle on">
          <i />
        </span>
      </button>
    </>
  );
}

function Timeline({
  icon,
  title,
  meta,
  color,
}: {
  icon: string;
  title: string;
  meta: string;
  color: string;
}) {
  return (
    <div className="timeline">
      <span className={color}>
        <Icon name={icon} size={18} />
      </span>
      <div>
        <strong>{title}</strong>
        <small>{meta}</small>
      </div>
      <Icon name="chevron" size={18} />
    </div>
  );
}

function Profile({
  role,
  setRole,
  openSecurity,
  logout,
  notify,
  communityName,
  go,
  session,
}: {
  role: Role;
  setRole: (v: Role) => void;
  openSecurity: () => void;
  logout: () => void;
  notify: (s: string) => void;
  communityName?: string;
  go: (view: View) => void;
  session: DemoSession | null;
}) {
  const profile = loadProfile(
    session?.userId || "guest",
    session?.userName || (role === "admin" ? "Hj. Siti Aminah" : "Dewi Lestari"),
  );
  return (
    <>
      <div className="profile-card">
        <span className="profile-avatar">{role === "admin" ? "SA" : "DL"}</span>
        <h2>{profile.fullName}</h2>
        <p>{maskPhone(profile.phone)}</p>
        <span className={`role-chip ${role}`}>
          {role === "admin" ? "KETUA · PENGURUS" : "ANGGOTA"}
        </span>
      </div>
      <div className="role-switcher">
        <div>
          <strong>Peran pada komunitas aktif</strong>
          <small>Hak akses mengikuti komunitas yang dipilih</small>
        </div>
        <div>
          <span className={`role-chip ${role}`}>{role === "admin" ? "PENGURUS" : "ANGGOTA"}</span>
        </div>
      </div>
      <div className="settings-list">
        <Setting
          icon="users"
          title="Informasi komunitas"
          subtitle={communityName || "Belum bergabung"}
          onClick={() => go("community-info")}
        />
        <Setting icon="user" title="Pengaturan akun" onClick={() => go("account-settings")} />
        <Setting
          icon="lock"
          title="Keamanan Akun"
          subtitle="PIN, biometrik & perangkat"
          onClick={openSecurity}
        />
        <Setting
          icon="bell"
          title="Pengaturan notifikasi"
          onClick={() => go("notification-settings")}
        />
        {role === "admin" && (
          <Setting
            icon="shield"
            title="Hak akses pengurus"
            subtitle="3 pengurus aktif"
            onClick={() => notify("Hak akses dikelola melalui Kelola Anggota")}
          />
        )}
        <Setting icon="chat" title="Pusat bantuan" onClick={() => go("help-center")} />
        <Setting icon="file" title="Kebijakan privasi" onClick={() => go("privacy-policy")} />
      </div>
      <Button variant="danger" className="full logout" onClick={logout}>
        <Icon name="logout" size={18} /> Keluar dari akun
      </Button>
      <p className="version">RUKUNIN versi 1.0 · Aman untuk komunitas</p>
    </>
  );
}
function Setting({
  icon,
  title,
  subtitle,
  onClick,
}: {
  icon: string;
  title: string;
  subtitle?: string;
  onClick?: () => void;
}) {
  return (
    <button onClick={onClick}>
      <span>
        <Icon name={icon} size={19} />
      </span>
      <div>
        <strong>{title}</strong>
        {subtitle && <small>{subtitle}</small>}
      </div>
      <Icon name="chevron" size={18} />
    </button>
  );
}

function CommunityInformation({ community }: { community: CommunityMembership | null }) {
  if (!community) {
    return (
      <div className="community-empty">
        <Icon name="users" size={30} />
        <strong>Belum ada komunitas aktif</strong>
        <p>Gabung komunitas untuk melihat informasi lengkap.</p>
      </div>
    );
  }
  const managers = demoMembers(community.id).filter((member) => member.role !== "Anggota");
  return (
    <div className="profile-detail-page">
      <div className="community-info-hero">
        <span>{community.shortName.slice(0, 2)}</span>
        <div>
          <small>KOMUNITAS AKTIF</small>
          <h2>{community.name}</h2>
          <p>{community.region}</p>
        </div>
      </div>
      <div className="info-grid">
        <p>
          <span>Ketua</span>
          <strong>{community.chairName}</strong>
        </p>
        <p>
          <span>Jumlah anggota</span>
          <strong>{community.memberCount} orang</strong>
        </p>
        <p>
          <span>Dibentuk</span>
          <strong>12 Januari 2018</strong>
        </p>
        <p>
          <span>Kegiatan rutin</span>
          <strong>Arisan, kerja bakti, musyawarah</strong>
        </p>
      </div>
      <SectionHead title="Tentang Komunitas" />
      <p className="detail-intro">
        Wadah gotong royong warga {community.region} untuk mengelola komunikasi, kegiatan, serta
        laporan dana secara transparan.
      </p>
      <SectionHead title="Pengurus" />
      {managers.map((member) => (
        <div className="member-list-card static" key={member.id}>
          <span>{member.initials}</span>
          <div>
            <strong>{member.name}</strong>
            <small>{member.role}</small>
          </div>
        </div>
      ))}
      <div className="manager-note">
        <Icon name="chat" />
        <div>
          <strong>Kontak Pengurus</strong>
          <p>Gunakan Percakapan Komunitas. Nomor lengkap dilindungi.</p>
        </div>
      </div>
    </div>
  );
}

function AccountSettings({
  session,
  updateSession,
  notify,
}: {
  session: DemoSession;
  updateSession: (session: DemoSession) => void;
  notify: (message: string) => void;
}) {
  const saved = loadProfile(session.userId, session.userName);
  const [profile, setProfile] = useState(saved);
  const [draft, setDraft] = useState(saved);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [otp, setOtp] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  function save() {
    if (draft.fullName.trim().length < 3) {
      setError("Nama lengkap minimal tiga karakter.");
      return;
    }
    if (!/^08[0-9]{8,12}$/.test(draft.phone.replace(/\s/g, ""))) {
      setError("Nomor HP harus valid dan diawali 08.");
      return;
    }
    if (draft.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(draft.email)) {
      setError("Format email tidak valid.");
      return;
    }
    if (draft.phone !== profile.phone && !otp) {
      setOtp(true);
      setError("");
      return;
    }
    if (otp && otpCode !== "482196") {
      setError("Kode OTP simulasi tidak sesuai.");
      return;
    }
    saveProfile(session.userId, draft);
    setProfile(draft);
    updateSession({ ...session, userName: draft.fullName });
    setEditing(false);
    setOtp(false);
    notify("Perubahan profil berhasil disimpan");
  }

  return (
    <div className="profile-detail-page">
      <div className="account-profile-head">
        <span>
          {profile.fullName
            .split(" ")
            .map((part) => part[0])
            .slice(0, 2)
            .join("")}
        </span>
        <div>
          <h2>{profile.fullName}</h2>
          <p>ID akun: {session.userId}</p>
        </div>
      </div>
      {editing ? (
        <>
          <Field
            label="Nama lengkap"
            placeholder="Nama lengkap"
            value={draft.fullName}
            onChange={(fullName) => setDraft({ ...draft, fullName })}
          />
          <Field
            label="Nomor HP"
            placeholder="08xxxxxxxxxx"
            value={draft.phone}
            onChange={(phone) => setDraft({ ...draft, phone })}
          />
          <Field
            label="Email"
            placeholder="nama@email.com"
            value={draft.email}
            onChange={(email) => setDraft({ ...draft, email })}
          />
          {otp && (
            <div className="otp-simulation">
              <strong>Verifikasi nomor baru</strong>
              <p>Masukkan kode simulasi 482196 untuk melanjutkan.</p>
              <Field label="Kode OTP" placeholder="482196" value={otpCode} onChange={setOtpCode} />
            </div>
          )}
          {error && <div className="auth-form-notice error">{error}</div>}
          <div className="editor-actions">
            <Button
              variant="outline"
              onClick={() => {
                setDraft(profile);
                setEditing(false);
                setOtp(false);
                setOtpCode("");
                setError("");
              }}
            >
              Batal
            </Button>
            <Button onClick={save}>{otp ? "Verifikasi & Simpan" : "Simpan Perubahan"}</Button>
          </div>
        </>
      ) : (
        <>
          <div className="info-grid">
            <p>
              <span>Nama lengkap</span>
              <strong>{profile.fullName}</strong>
            </p>
            <p>
              <span>Nomor HP</span>
              <strong>{maskPhone(profile.phone)}</strong>
            </p>
            <p>
              <span>Email</span>
              <strong>{profile.email || "Belum diisi"}</strong>
            </p>
            <p>
              <span>Status akun</span>
              <strong>Aktif</strong>
            </p>
          </div>
          <Button className="full" onClick={() => setEditing(true)}>
            Edit Profil
          </Button>
        </>
      )}
    </div>
  );
}

function NotificationSettings({
  accountId,
  notify,
}: {
  accountId: string;
  notify: (message: string) => void;
}) {
  const [preferences, setPreferences] = useState(() => loadNotificationPreferences(accountId));
  function setAll(enabled: boolean) {
    setPreferences(
      Object.fromEntries(Object.keys(notificationPreferenceLabels).map((key) => [key, enabled])),
    );
  }
  return (
    <div className="profile-detail-page">
      <p className="detail-intro">
        Pilih informasi yang ingin ditampilkan pada notifikasi prototype.
      </p>
      <div className="bulk-toggle-actions">
        <Button variant="outline" onClick={() => setAll(true)}>
          Aktifkan Semua
        </Button>
        <Button variant="outline" onClick={() => setAll(false)}>
          Nonaktifkan Semua
        </Button>
      </div>
      <div className="preference-list">
        {Object.entries(notificationPreferenceLabels).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setPreferences({ ...preferences, [key]: !preferences[key] })}
          >
            <span>
              <strong>{label}</strong>
              <small>{preferences[key] ? "Aktif" : "Nonaktif"}</small>
            </span>
            <span className={`toggle ${preferences[key] ? "on" : ""}`}>
              <i />
            </span>
          </button>
        ))}
      </div>
      <Button
        className="full"
        onClick={() => {
          saveNotificationPreferences(accountId, preferences);
          notify("Preferensi notifikasi disimpan");
        }}
      >
        Simpan Preferensi
      </Button>
      <div className="local-simulation-note">
        Push notification lintas perangkat belum terhubung ke backend.
      </div>
    </div>
  );
}

const helpItems = [
  [
    "Akun dan keamanan",
    "Bagaimana mengubah PIN?",
    "Buka Profil → Keamanan Akun → PIN Aplikasi. Verifikasi PIN saat ini sebelum membuat PIN baru.",
  ],
  [
    "Komunitas",
    "Bagaimana berpindah komunitas?",
    "Tekan nama komunitas pada header, lalu pilih komunitas yang sudah Anda ikuti.",
  ],
  [
    "Arisan",
    "Siapa yang dapat mengikuti kocokan?",
    "Peserta aktif yang sudah membayar dan belum menerima pada periode yang sama.",
  ],
  [
    "Kas komunitas",
    "Siapa yang mengelola kas?",
    "Bendahara mencatat transaksi. Anggota melihat laporan yang dipublikasikan.",
  ],
  [
    "RukunInvest",
    "Apakah RukunScore rekomendasi investasi?",
    "Tidak. RukunScore adalah simulasi alat bantu evaluasi internal komunitas.",
  ],
  [
    "RukunPeduli",
    "Apakah data kesehatan terlihat publik?",
    "Tidak. Laporan anggota hanya menampilkan ringkasan tanpa data kesehatan atau identitas sensitif.",
  ],
  [
    "RukunAsuransi",
    "Apakah RUKUNIN menjual atau menerbitkan polis?",
    "Tidak. RUKUNIN hanya membantu mengenali kebutuhan, membandingkan informasi, dan membuka website resmi penyedia.",
  ],
  [
    "Pembayaran dan QRIS",
    "Apakah QRIS prototype memproses uang?",
    "Tidak. QRIS pada prototype hanya simulasi visual dan tidak memproses transaksi nyata.",
  ],
] as const;

function HelpCenter({ community }: { community: CommunityMembership | null }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="profile-detail-page">
      <div className="help-hero">
        <img src={BRAND_ASSETS.mascot} alt="Asisten bantuan RUKUNIN" />
        <div>
          <span>ASISTEN KOMUNITAS</span>
          <h2>Apa yang dapat kami bantu?</h2>
          <p>Panduan penggunaan RUKUNIN</p>
        </div>
      </div>
      <div className="faq-list">
        {helpItems.map(([category, question, answer]) => (
          <button
            key={question}
            className={open === question ? "open" : ""}
            onClick={() => setOpen(open === question ? null : question)}
          >
            <small>{category}</small>
            <strong>{question}</strong>
            {open === question && <p>{answer}</p>}
            <Icon name="chevron" />
          </button>
        ))}
      </div>
      <div className="manager-note">
        <Icon name="users" />
        <div>
          <strong>Hubungi Pengurus</strong>
          <p>
            {community
              ? `Gunakan chat ${community.name}.`
              : "Gabung komunitas untuk menghubungi pengurus."}
          </p>
        </div>
      </div>
    </div>
  );
}

function PrivacyPolicy() {
  const sections = [
    [
      "Informasi yang dikumpulkan",
      "Data akun, keanggotaan, aktivitas komunitas, dan catatan transaksi simulasi yang diperlukan untuk menjalankan fitur.",
    ],
    [
      "Tujuan penggunaan data",
      "Menyediakan layanan komunitas, keamanan akun, laporan, dan komunikasi.",
    ],
    [
      "Data anggota",
      "Data digunakan sesuai peran dan tidak boleh dimanfaatkan di luar kebutuhan komunitas.",
    ],
    [
      "Informasi keuangan",
      "Kas, arisan, investasi, dan dana sosial dipisahkan serta dibatasi sesuai hak akses.",
    ],
    [
      "Data kesehatan dan bantuan",
      "Diagnosis, dokumen kesehatan, alamat detail, dan identitas penerima Dana Sosial tidak boleh ditampilkan kepada seluruh anggota.",
    ],
    ["Hak akses", "Pengurus hanya mengakses informasi yang diperlukan untuk tugas administrasi."],
    [
      "Penyimpanan data",
      "Prototype menyimpan data lokal di browser. Produksi memerlukan server dan kebijakan retensi.",
    ],
    [
      "Pihak ketiga",
      "Data tidak boleh dibagikan tanpa dasar, persetujuan, dan perlindungan yang sesuai.",
    ],
    [
      "Hak pengguna",
      "Pengguna dapat meminta koreksi, pembatasan, atau penghapusan sesuai ketentuan yang berlaku.",
    ],
    [
      "Kontak pengelola",
      "Hubungi pengurus komunitas melalui fitur Percakapan untuk pertanyaan privasi.",
    ],
  ];
  return (
    <div className="profile-detail-page privacy-page">
      <div className="draft-label">DRAFT PROTOTYPE · PERLU TINJAUAN HUKUM</div>
      <p className="detail-intro">
        Ringkasan ini menggunakan bahasa sederhana dan belum menjadi kebijakan komersial final.
      </p>
      {sections.map(([title, body], index) => (
        <section key={title}>
          <span>{index + 1}</span>
          <div>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        </section>
      ))}
    </div>
  );
}

function AccountSecurity({
  session,
  updateSession,
  logout,
  notify,
  requestSensitive,
}: {
  session: DemoSession;
  updateSession: (session: DemoSession) => void;
  logout: () => void;
  notify: (message: string) => void;
  requestSensitive: (title: string, detail: string, action: () => void) => void;
}) {
  const [screen, setScreen] = useState<"main" | "change-pin">("main");
  const [confirmAll, setConfirmAll] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [firstPin, setFirstPin] = useState("");
  const [pinStep, setPinStep] = useState<"new" | "confirm">("new");
  const [pinError, setPinError] = useState("");
  const [devices, setDevices] = useState<DemoDevice[]>(() => loadDevices(session.userId));
  const [deviceToRevoke, setDeviceToRevoke] = useState<DemoDevice | null>(null);

  async function saveChangedPin() {
    if (newPin.length !== 6) {
      setPinError("PIN harus terdiri dari enam digit.");
      return;
    }
    if (pinStep === "new") {
      setFirstPin(newPin);
      setNewPin("");
      setPinError("");
      setPinStep("confirm");
      return;
    }
    if (newPin !== firstPin) {
      setNewPin("");
      setPinError("Konfirmasi PIN tidak cocok.");
      return;
    }
    const salt = createPinSalt();
    const pinHash = await hashPin(newPin, salt);
    updateSession({
      ...session,
      pinSalt: salt,
      pinHash,
      failedPinAttempts: 0,
      lockoutUntil: 0,
    });
    notify("PIN aplikasi berhasil diubah");
    setScreen("main");
  }

  if (screen === "change-pin") {
    return (
      <div className="security-settings">
        <div className="security-inner-head">
          <Back onClick={() => setScreen("main")} />
          <div>
            <h2>{pinStep === "new" ? "Buat PIN Baru" : "Konfirmasi PIN Baru"}</h2>
            <p>Gunakan enam digit yang mudah Anda ingat tetapi sulit ditebak.</p>
          </div>
        </div>
        <div className="change-pin-card">
          <span className="security-card-icon">
            <Icon name="lock" />
          </span>
          <PinDots value={newPin} error={Boolean(pinError)} />
          <p>{pinError || "PIN asli tidak pernah ditampilkan atau disimpan langsung."}</p>
          <NumericKeypad
            value={newPin}
            setValue={(value) => {
              setNewPin(value);
              setPinError("");
            }}
          />
          <Button className="full" onClick={saveChangedPin}>
            {pinStep === "new" ? "Lanjutkan" : "Simpan PIN Baru"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="security-settings">
      <div className="security-summary">
        <span>
          <Icon name="shield" size={25} />
        </span>
        <div>
          <small>STATUS KEAMANAN</small>
          <h2>Terlindungi</h2>
          <p>PIN aktif · Auto-lock 5 menit</p>
        </div>
      </div>
      <SectionHead title="Keamanan Aplikasi" />
      <div className="security-settings-list">
        <button
          onClick={() =>
            requestSensitive(
              "Ubah PIN aplikasi",
              "Verifikasi PIN saat ini sebelum membuat PIN baru.",
              () => setScreen("change-pin"),
            )
          }
        >
          <span>
            <Icon name="lock" />
          </span>
          <div>
            <strong>PIN Aplikasi</strong>
            <small>Aktif · Ubah PIN enam digit</small>
          </div>
          <Icon name="chevron" />
        </button>
        <button onClick={() => notify("Auto-lock tetap diatur selama 5 menit")}>
          <span>
            <Icon name="clock" />
          </span>
          <div>
            <strong>Auto-lock</strong>
            <small>Setelah 5 menit tidak aktif</small>
          </div>
          <strong className="setting-value">5 menit</strong>
        </button>
        <button
          onClick={() =>
            requestSensitive(
              session.biometricEnabled ? "Nonaktifkan biometrik" : "Aktifkan biometrik",
              "Perubahan keamanan memerlukan autentikasi ulang.",
              () => {
                updateSession({ ...session, biometricEnabled: !session.biometricEnabled });
                notify(
                  session.biometricEnabled ? "Biometrik dinonaktifkan" : "Biometrik diaktifkan",
                );
              },
            )
          }
        >
          <span>
            <Icon name="fingerprint" />
          </span>
          <div>
            <strong>Keamanan Biometrik</strong>
            <small>PIN selalu tersedia sebagai alternatif</small>
          </div>
          <span className={`toggle ${session.biometricEnabled ? "on" : ""}`}>
            <i />
          </span>
        </button>
      </div>

      <SectionHead title="Perangkat Terhubung" />
      <div className="device-list">
        {devices.map((device) => (
          <div className={!device.active ? "revoked" : ""} key={device.id}>
            <span>
              <Icon name="smartphone" />
            </span>
            <div>
              <strong>{device.name}</strong>
              <small>
                {device.lastActive} · {device.location}
              </small>
              <small>Status: {device.active ? "Aktif" : "Sesi dicabut"}</small>
            </div>
            {device.current ? (
              <span className="device-current">PERANGKAT INI</span>
            ) : device.active ? (
              <button className="device-revoke" onClick={() => setDeviceToRevoke(device)}>
                Keluar
              </button>
            ) : (
              <span className="device-status inactive">Tidak aktif</span>
            )}
          </div>
        ))}
      </div>
      <div className="prototype-session-note">
        <Icon name="shield" />
        <p>
          Daftar perangkat dan pencabutan sesi adalah simulasi prototype. Produksi memerlukan
          konfirmasi server.
        </p>
      </div>

      <SectionHead title="Pengelolaan Sesi" />
      <Button variant="outline" className="full session-action" onClick={logout}>
        <Icon name="logout" size={18} /> Keluar dari Perangkat Ini
      </Button>
      <Button variant="danger" className="full session-action" onClick={() => setConfirmAll(true)}>
        <Icon name="logout" size={18} /> Keluar dari Semua Perangkat
      </Button>

      {confirmAll && (
        <div className="modal-overlay">
          <div className="session-confirm-sheet">
            <span className="danger-icon">
              <Icon name="logout" />
            </span>
            <h2>Keluar dari Semua Perangkat?</h2>
            <p>Anda akan keluar dari semua perangkat yang terhubung dengan akun ini.</p>
            <div className="two-actions">
              <Button variant="outline" onClick={() => setConfirmAll(false)}>
                Batal
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setConfirmAll(false);
                  requestSensitive(
                    "Cabut seluruh sesi",
                    "Masukkan PIN untuk mengonfirmasi pencabutan seluruh sesi demo.",
                    () => {
                      const revoked = devices.map((device) => ({
                        ...device,
                        active: false,
                        revokedAt: Date.now(),
                      }));
                      saveDevices(session.userId, revoked);
                      logout();
                    },
                  );
                }}
              >
                Lanjutkan
              </Button>
            </div>
          </div>
        </div>
      )}
      {deviceToRevoke && (
        <div className="modal-overlay">
          <div className="session-confirm-sheet">
            <span className="danger-icon">
              <Icon name="smartphone" />
            </span>
            <h2>Keluar dari {deviceToRevoke.name}?</h2>
            <p>
              Perangkat tersebut akan kehilangan akses ke akun RUKUNIN. Perangkat ini dan perangkat
              lain tidak akan terpengaruh.
            </p>
            <div className="two-actions">
              <Button variant="outline" onClick={() => setDeviceToRevoke(null)}>
                Batal
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  const target = deviceToRevoke;
                  setDeviceToRevoke(null);
                  requestSensitive(
                    `Keluar dari ${target.name}`,
                    "Masukkan PIN untuk mencabut hanya sesi perangkat yang dipilih.",
                    () => {
                      const updated = devices.map((device) =>
                        device.id === target.id
                          ? { ...device, active: false, revokedAt: Date.now() }
                          : device,
                      );
                      setDevices(updated);
                      saveDevices(session.userId, updated);
                      notify(`Sesi ${target.name} berhasil dicabut`);
                    },
                  );
                }}
              >
                Lanjutkan
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function invitationStatusLabel(status: CommunityInvitation["status"]) {
  return {
    pending: "Menunggu Respons",
    accepted: "Diterima",
    rejected: "Ditolak",
    expired: "Kedaluwarsa",
    cancelled: "Dibatalkan",
  }[status];
}

function acceptCommunityInvitation(membership: MembershipState, invitation: CommunityInvitation) {
  const joined: CommunityMembership = { ...invitation.community, role: "member" };
  return {
    ...membership,
    invitations: membership.invitations.map((item) =>
      item.id === invitation.id
        ? { ...item, status: "accepted" as const, respondedAt: Date.now() }
        : item,
    ),
    memberships: membership.memberships.some((item) => item.id === joined.id)
      ? membership.memberships
      : [...membership.memberships, joined],
    codeAttempts: 0,
    codeLockoutUntil: 0,
  };
}

function InvitationDetailCard({
  invitation,
  accept,
  reject,
}: {
  invitation: CommunityInvitation;
  accept: () => void;
  reject: () => void;
}) {
  return (
    <div className="invitation-detail-card">
      <div className="invitation-community-mark">{invitation.community.shortName.slice(0, 2)}</div>
      <span className="invitation-new-label">UNDANGAN KOMUNITAS BARU</span>
      <h2>{invitation.community.name}</h2>
      <p>{invitation.community.region}</p>
      <div className="invitation-detail-grid">
        <p>
          <span>Pengundang</span>
          <strong>{invitation.inviterName}</strong>
        </p>
        <p>
          <span>Jabatan</span>
          <strong>{invitation.inviterRole}</strong>
        </p>
        <p>
          <span>Tanggal</span>
          <strong>{new Date(invitation.invitedAt).toLocaleDateString("id-ID")}</strong>
        </p>
        <p>
          <span>Berlaku hingga</span>
          <strong>{new Date(invitation.expiresAt).toLocaleDateString("id-ID")}</strong>
        </p>
      </div>
      {invitation.message && <div className="invitation-message">“{invitation.message}”</div>}
      <div className="invitation-consent-note">
        <Icon name="shield" size={18} />
        <span>Anda akan bergabung sebagai Anggota. Undangan tidak memberikan hak Pengurus.</span>
      </div>
      <div className="two-actions">
        <Button variant="danger" onClick={reject}>
          Tolak Undangan
        </Button>
        <Button onClick={accept}>Terima Undangan</Button>
      </div>
    </div>
  );
}

function JoinCommunity({
  membership,
  updateMembership,
  switchCommunity,
  notify,
}: {
  membership: MembershipState;
  updateMembership: (state: MembershipState) => void;
  switchCommunity: (communityId: string) => void;
  notify: (message: string) => void;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [invitation, setInvitation] = useState<CommunityInvitation | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [success, setSuccess] = useState(false);
  const lockedSeconds = Math.max(0, Math.ceil((membership.codeLockoutUntil - Date.now()) / 1000));

  function fail(message: string) {
    const attempts = membership.codeAttempts + 1;
    updateMembership({
      ...membership,
      codeAttempts: attempts,
      codeLockoutUntil: attempts >= 5 ? Date.now() + 30_000 : 0,
    });
    setError(attempts >= 5 ? "Terlalu banyak percobaan. Coba lagi dalam 30 detik." : message);
  }

  function validateCode() {
    if (lockedSeconds > 0) {
      setError(`Coba kembali dalam ${lockedSeconds} detik.`);
      return;
    }
    const normalized = code.trim().toUpperCase();
    const existing = membership.invitations.find((item) => item.code === normalized);
    const candidate =
      existing ||
      demoInvitationCatalog(membership.accountPhone).find((item) => item.code === normalized);
    if (!candidate) return fail("Kode undangan tidak valid.");
    if (candidate.expiresAt <= Date.now() || candidate.status === "expired")
      return fail("Undangan sudah kedaluwarsa.");
    if (candidate.status === "accepted") return fail("Kode undangan sudah pernah digunakan.");
    if (candidate.status === "rejected")
      return fail("Undangan sudah ditolak dan tidak dapat digunakan kembali.");
    if (candidate.status === "cancelled") return fail("Undangan telah dibatalkan oleh pengurus.");
    if (candidate.targetPhone !== membership.accountPhone)
      return fail("Kode ini ditujukan untuk nomor ponsel lain.");
    const nextInvitations = existing
      ? membership.invitations
      : [...membership.invitations, candidate];
    updateMembership({
      ...membership,
      invitations: nextInvitations,
      codeAttempts: 0,
      codeLockoutUntil: 0,
    });
    setInvitation(candidate);
    setError("");
  }

  function reject() {
    if (!invitation) return;
    updateMembership({
      ...membership,
      invitations: membership.invitations.map((item) =>
        item.id === invitation.id ? { ...item, status: "rejected", respondedAt: Date.now() } : item,
      ),
    });
    setInvitation(null);
    setCode("");
    notify("Undangan ditolak. Anda belum menjadi anggota komunitas.");
  }

  if (success && invitation) {
    return (
      <div className="invitation-success">
        <span>
          <Icon name="check" size={34} />
        </span>
        <small>KEANGGOTAAN AKTIF</small>
        <h2>Selamat! Anda berhasil bergabung dengan komunitas.</h2>
        <p>Peran awal Anda adalah Anggota di {invitation.community.name}.</p>
        <Button className="full" onClick={() => switchCommunity(invitation.community.id)}>
          Masuk ke Komunitas
        </Button>
      </div>
    );
  }

  if (invitation) {
    return (
      <>
        <InvitationDetailCard
          invitation={invitation}
          accept={() => setConfirming(true)}
          reject={reject}
        />
        {confirming && (
          <div className="modal-overlay">
            <div className="join-confirm-sheet">
              <span>
                <Icon name="users" size={26} />
              </span>
              <h2>Bergabung ke {invitation.community.name}?</h2>
              <p>
                Nomor {maskPhone(membership.accountPhone)} telah sesuai. Keanggotaan baru aktif
                setelah Anda menyetujui.
              </p>
              <div className="two-actions">
                <Button variant="outline" onClick={() => setConfirming(false)}>
                  Batal
                </Button>
                <Button
                  onClick={() => {
                    updateMembership(acceptCommunityInvitation(membership, invitation));
                    setConfirming(false);
                    setSuccess(true);
                    notify("Undangan berhasil diterima");
                  }}
                >
                  Ya, Bergabung
                </Button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="join-community-page">
      <div className="join-code-hero">
        <span>
          <Icon name="users" size={28} />
        </span>
        <h2>Masukkan Kode Undangan</h2>
        <p>
          Kode bersifat pribadi, hanya berlaku satu kali, dan tidak langsung memasukkan Anda tanpa
          persetujuan.
        </p>
      </div>
      <label className={`invite-code-input ${error ? "error" : ""}`}>
        <span>Kode Undangan</span>
        <input
          value={code}
          onChange={(event) => {
            setCode(event.target.value.toUpperCase());
            setError("");
          }}
          placeholder="RKN-XXXXX"
          maxLength={12}
        />
      </label>
      {error && (
        <div className="invite-error">
          <Icon name="shield" size={16} />
          {error}
        </div>
      )}
      <Button className="full" onClick={validateCode} disabled={!code.trim()}>
        Periksa Kode
      </Button>
      <div className="demo-code-card">
        <strong>Kode demo yang dapat dicoba</strong>
        <p>
          <button onClick={() => setCode("RKN-RT503")}>RKN-RT503</button> Valid
        </p>
        <p>
          <button onClick={() => setCode("RKN-EXPIRED")}>RKN-EXPIRED</button> Kedaluwarsa
        </p>
        <p>
          <button onClick={() => setCode("RKN-USED01")}>RKN-USED01</button> Sudah digunakan
        </p>
        <p>
          <button onClick={() => setCode("RKN-OTHER1")}>RKN-OTHER1</button> Nomor berbeda
        </p>
      </div>
      <div className="prototype-session-note">
        <Icon name="shield" />
        <p>
          Prototype memvalidasi mock data lokal. Produksi wajib memvalidasi kode, token, nomor
          ponsel, dan status di backend.
        </p>
      </div>
    </div>
  );
}

function MyInvitations({
  membership,
  updateMembership,
  switchCommunity,
  notify,
}: {
  membership: MembershipState;
  updateMembership: (state: MembershipState) => void;
  switchCommunity: (communityId: string) => void;
  notify: (message: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "pending" | "history">("all");
  const [selected, setSelected] = useState<CommunityInvitation | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [success, setSuccess] = useState<CommunityInvitation | null>(null);
  const items = membership.invitations.filter((item) =>
    filter === "pending"
      ? item.status === "pending"
      : filter === "history"
        ? item.status !== "pending"
        : true,
  );

  if (success) {
    return (
      <div className="invitation-success">
        <span>
          <Icon name="check" size={34} />
        </span>
        <small>UNDANGAN DITERIMA</small>
        <h2>Selamat! Anda berhasil bergabung dengan komunitas.</h2>
        <p>{success.community.name} kini tersedia pada pemilih komunitas.</p>
        <Button className="full" onClick={() => switchCommunity(success.community.id)}>
          Masuk ke Komunitas
        </Button>
        <Button variant="ghost" className="full" onClick={() => setSuccess(null)}>
          Kembali ke Undangan
        </Button>
      </div>
    );
  }

  if (selected) {
    return (
      <>
        <InvitationDetailCard
          invitation={selected}
          accept={() => setConfirming(true)}
          reject={() => {
            updateMembership({
              ...membership,
              invitations: membership.invitations.map((item) =>
                item.id === selected.id
                  ? { ...item, status: "rejected", respondedAt: Date.now() }
                  : item,
              ),
            });
            setSelected(null);
            notify("Undangan berhasil ditolak");
          }}
        />
        <Button variant="ghost" className="full" onClick={() => setSelected(null)}>
          Kembali
        </Button>
        {confirming && (
          <div className="modal-overlay">
            <div className="join-confirm-sheet">
              <span>
                <Icon name="users" size={26} />
              </span>
              <h2>Konfirmasi Keanggotaan</h2>
              <p>Anda akan bergabung sebagai Anggota di {selected.community.name}.</p>
              <div className="two-actions">
                <Button variant="outline" onClick={() => setConfirming(false)}>
                  Batal
                </Button>
                <Button
                  onClick={() => {
                    updateMembership(acceptCommunityInvitation(membership, selected));
                    setConfirming(false);
                    setSuccess(selected);
                    setSelected(null);
                    notify("Undangan berhasil diterima");
                  }}
                >
                  Terima
                </Button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="my-invitations">
      <div className="invitation-filters">
        <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>
          Semua
        </button>
        <button
          className={filter === "pending" ? "active" : ""}
          onClick={() => setFilter("pending")}
        >
          Menunggu Respons
        </button>
        <button
          className={filter === "history" ? "active" : ""}
          onClick={() => setFilter("history")}
        >
          Riwayat
        </button>
      </div>
      {items.length ? (
        items.map((item) => (
          <button
            className={`invitation-list-card ${item.status}`}
            key={item.id}
            onClick={() => item.status === "pending" && setSelected(item)}
          >
            <span className="invite-list-mark">{item.community.shortName.slice(0, 2)}</span>
            <div>
              <small>
                {item.inviterName} · {item.inviterRole}
              </small>
              <strong>{item.community.name}</strong>
              <p>Berlaku hingga {new Date(item.expiresAt).toLocaleDateString("id-ID")}</p>
            </div>
            <span className={`invite-status ${item.status}`}>
              {invitationStatusLabel(item.status)}
            </span>
            {item.status === "pending" && <Icon name="chevron" />}
          </button>
        ))
      ) : (
        <div className="invitation-empty">
          <Icon name="send" size={30} />
          <strong>Tidak ada undangan</strong>
          <p>Undangan yang sesuai filter akan tampil di sini.</p>
        </div>
      )}
    </div>
  );
}

function MemberManagement({
  membership,
  invite,
  sent,
}: {
  membership: MembershipState;
  invite: () => void;
  sent: () => void;
}) {
  const active = membership.memberships.find((item) => item.id === membership.activeCommunityId);
  return (
    <div className="member-management">
      <div className="management-summary">
        <span>
          <Icon name="users" size={25} />
        </span>
        <div>
          <small>KOMUNITAS AKTIF</small>
          <h2>{active?.name}</h2>
          <p>{active?.memberCount || 0} anggota terdaftar</p>
        </div>
      </div>
      <div className="authority-note">
        <Icon name="shield" />
        <p>
          Akses undangan aktif untuk Ketua, Wakil Ketua, Bendahara, dan Sekretaris pada komunitas
          ini.
        </p>
      </div>
      <button className="management-action" onClick={invite}>
        <span>
          <Icon name="plus" />
        </span>
        <div>
          <strong>Undang Anggota</strong>
          <small>Buat kode dan tautan undangan personal</small>
        </div>
        <Icon name="chevron" />
      </button>
      <button className="management-action" onClick={sent}>
        <span>
          <Icon name="send" />
        </span>
        <div>
          <strong>Undangan Terkirim</strong>
          <small>{membership.sentInvitations.length} undangan tercatat</small>
        </div>
        <Icon name="chevron" />
      </button>
      <SectionHead title="Anggota terbaru" />
      {[
        "Dewi Lestari|Anggota|Aktif",
        "Budi Santoso|Bendahara|Aktif",
        "Rina Andayani|Anggota|Aktif",
      ].map((row) => {
        const [name, memberRole, status] = row.split("|");
        return (
          <div className="managed-member" key={name}>
            <span>
              {name
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </span>
            <div>
              <strong>{name}</strong>
              <small>{memberRole}</small>
            </div>
            <b>{status}</b>
          </div>
        );
      })}
    </div>
  );
}

function InviteMember({
  membership,
  updateMembership,
  notify,
}: {
  membership: MembershipState;
  updateMembership: (state: MembershipState) => void;
  notify: (message: string) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(
    "Mari bergabung dan kelola kegiatan komunitas bersama di RUKUNIN.",
  );
  const [error, setError] = useState("");
  const [created, setCreated] = useState<CommunityInvitation | null>(null);
  const active = membership.memberships.find((item) => item.id === membership.activeCommunityId);

  function sendInvitation() {
    const normalized = phone.replace(/\s/g, "");
    if (!/^08[0-9]{8,12}$/.test(normalized)) {
      setError("Masukkan nomor HP Indonesia yang valid.");
      return;
    }
    if (!active) return;
    const { role: _role, ...community } = active;
    const now = Date.now();
    const invitation: CommunityInvitation = {
      id: `inv-sent-${now}`,
      code: uniqueInvitationCode(),
      token: `tok_${now}_${Math.random().toString(36).slice(2, 10)}`,
      community,
      targetPhone: normalized,
      candidateName: name || undefined,
      inviterName: "Hj. Siti Aminah",
      inviterRole: "Ketua",
      invitedAt: now,
      expiresAt: now + 7 * 24 * 60 * 60 * 1000,
      status: "pending",
      message: message || undefined,
      createdBy: "demo-admin",
    };
    updateMembership({
      ...membership,
      sentInvitations: [invitation, ...membership.sentInvitations],
    });
    setCreated(invitation);
    notify("Undangan berhasil dibuat");
  }

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard permission may be unavailable in an embedded preview.
    }
    notify(`${label} disalin`);
  }

  if (created) {
    const link = `https://rukunin.app/invite/${created.token}`;
    return (
      <div className="invite-created">
        <span className="success-icon">
          <Icon name="check" size={28} />
        </span>
        <small>UNDANGAN BERHASIL DIBUAT</small>
        <h2>{created.candidateName || "Calon anggota"}</h2>
        <p>{maskPhone(created.targetPhone)} · Berlaku 7 hari</p>
        <div className="generated-code">
          <span>KODE UNDANGAN</span>
          <strong>{created.code}</strong>
          <button onClick={() => copy(created.code, "Kode undangan")}>Salin Kode</button>
        </div>
        <div className="generated-link">
          <span>TAUTAN PERSONAL</span>
          <p>{link}</p>
          <button onClick={() => copy(link, "Tautan undangan")}>Salin Tautan</button>
        </div>
        <div className="simulation-label">SIMULASI — BELUM TERHUBUNG KE WHATSAPP ATAU SMS</div>
        <div className="two-actions">
          <Button variant="outline" onClick={() => notify("Simulasi berbagi WhatsApp dibuka")}>
            WhatsApp
          </Button>
          <Button variant="outline" onClick={() => notify("Simulasi berbagi SMS dibuka")}>
            SMS
          </Button>
        </div>
        <Button
          variant="ghost"
          className="full"
          onClick={() => {
            setCreated(null);
            setName("");
            setPhone("");
          }}
        >
          Buat Undangan Lain
        </Button>
      </div>
    );
  }

  return (
    <div className="invite-member-form">
      <div className="active-community-field">
        <span>KOMUNITAS TUJUAN</span>
        <strong>{active?.name}</strong>
        <small>Otomatis mengikuti komunitas aktif</small>
      </div>
      <Field
        label="Nama calon anggota (opsional)"
        placeholder="Masukkan nama"
        value={name}
        onChange={setName}
      />
      <Field
        label="Nomor HP calon anggota"
        placeholder="08xx xxxx xxxx"
        icon="phone"
        inputMode="numeric"
        value={phone}
        onChange={(value) => {
          setPhone(value);
          setError("");
        }}
        error={error}
      />
      <label className="social-textarea">
        <span>Pesan undangan (opsional)</span>
        <textarea value={message} onChange={(event) => setMessage(event.target.value)} />
      </label>
      <div className="invite-security-list">
        <p>
          <Icon name="check" size={14} /> Kode unik dan hanya dapat digunakan satu kali
        </p>
        <p>
          <Icon name="check" size={14} /> Masa berlaku default tujuh hari
        </p>
        <p>
          <Icon name="check" size={14} /> Calon anggota harus menyetujui sendiri
        </p>
      </div>
      <Button className="full" onClick={sendInvitation}>
        <Icon name="send" size={18} /> Kirim Undangan
      </Button>
      <div className="prototype-session-note">
        <Icon name="shield" />
        <p>Pengiriman adalah simulasi. Produksi memerlukan layanan pesan dan validasi backend.</p>
      </div>
    </div>
  );
}

function SentInvitations({
  membership,
  updateMembership,
  notify,
}: {
  membership: MembershipState;
  updateMembership: (state: MembershipState) => void;
  notify: (message: string) => void;
}) {
  const [selected, setSelected] = useState<CommunityInvitation | null>(null);

  function updateInvitation(id: string, change: Partial<CommunityInvitation>) {
    const sentInvitations = membership.sentInvitations.map((item) =>
      item.id === id ? { ...item, ...change } : item,
    );
    updateMembership({ ...membership, sentInvitations });
    setSelected((current) => (current?.id === id ? { ...current, ...change } : current));
  }

  function copy(text: string, label: string) {
    navigator.clipboard?.writeText(text).catch(() => undefined);
    notify(`${label} disalin`);
  }

  if (selected) {
    const link = `https://rukunin.app/invite/${selected.token}`;
    return (
      <div className="sent-invite-detail">
        <div className="sent-detail-head">
          <span>{selected.candidateName?.slice(0, 2).toUpperCase() || "CA"}</span>
          <div>
            <small>CALON ANGGOTA</small>
            <h2>{selected.candidateName || "Tanpa nama"}</h2>
            <p>{maskPhone(selected.targetPhone)}</p>
          </div>
          <b className={`invite-status ${selected.status}`}>
            {invitationStatusLabel(selected.status)}
          </b>
        </div>
        <div className="review-details">
          <p>
            <span>Kode</span>
            <strong>{selected.code}</strong>
          </p>
          <p>
            <span>Dikirim</span>
            <strong>{new Date(selected.invitedAt).toLocaleString("id-ID")}</strong>
          </p>
          <p>
            <span>Kedaluwarsa</span>
            <strong>{new Date(selected.expiresAt).toLocaleDateString("id-ID")}</strong>
          </p>
          <p>
            <span>Dibuat oleh</span>
            <strong>
              {selected.inviterName} · {selected.inviterRole}
            </strong>
          </p>
        </div>
        <div className="sent-actions">
          <Button variant="outline" onClick={() => copy(selected.code, "Kode")}>
            Salin Kode
          </Button>
          <Button variant="outline" onClick={() => copy(link, "Tautan")}>
            Salin Tautan
          </Button>
          {selected.status === "pending" && (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  updateInvitation(selected.id, {
                    invitedAt: Date.now(),
                    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
                  });
                  notify("Undangan dikirim ulang secara simulasi");
                }}
              >
                Kirim Ulang
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  updateInvitation(selected.id, {
                    status: "cancelled",
                    cancelledBy: "Hj. Siti Aminah",
                  });
                  notify("Undangan dibatalkan");
                }}
              >
                Batalkan Undangan
              </Button>
            </>
          )}
        </div>
        <SectionHead title="Aktivitas undangan" />
        <div className="invite-audit">
          <p>
            <Icon name="check" size={14} />
            <span>
              <strong>Undangan dibuat</strong>
              <small>
                {selected.inviterName} · {new Date(selected.invitedAt).toLocaleString("id-ID")}
              </small>
            </span>
          </p>
          {selected.status === "cancelled" && (
            <p>
              <Icon name="logout" size={14} />
              <span>
                <strong>Undangan dibatalkan</strong>
                <small>{selected.cancelledBy} · Sekarang</small>
              </span>
            </p>
          )}
        </div>
        <Button variant="ghost" className="full" onClick={() => setSelected(null)}>
          Kembali ke Daftar
        </Button>
      </div>
    );
  }

  return (
    <div className="sent-invitations">
      <div className="sent-overview">
        <div>
          <span>Menunggu</span>
          <strong>
            {membership.sentInvitations.filter((item) => item.status === "pending").length}
          </strong>
        </div>
        <div>
          <span>Diterima</span>
          <strong>
            {membership.sentInvitations.filter((item) => item.status === "accepted").length}
          </strong>
        </div>
        <div>
          <span>Riwayat</span>
          <strong>{membership.sentInvitations.length}</strong>
        </div>
      </div>
      {membership.sentInvitations.length ? (
        membership.sentInvitations.map((item) => (
          <button className="sent-invite-card" key={item.id} onClick={() => setSelected(item)}>
            <span>{item.candidateName?.slice(0, 2).toUpperCase() || "CA"}</span>
            <div>
              <strong>{item.candidateName || "Calon anggota"}</strong>
              <small>
                {maskPhone(item.targetPhone)} · {item.code}
              </small>
              <p>Kedaluwarsa {new Date(item.expiresAt).toLocaleDateString("id-ID")}</p>
            </div>
            <b className={`invite-status ${item.status}`}>{invitationStatusLabel(item.status)}</b>
            <Icon name="chevron" />
          </button>
        ))
      ) : (
        <div className="invitation-empty">
          <Icon name="send" size={30} />
          <strong>Belum ada undangan terkirim</strong>
          <p>Buat undangan personal untuk calon anggota.</p>
        </div>
      )}
    </div>
  );
}

function CommunitySwitcher({
  membership,
  switchCommunity,
  openInvitations,
}: {
  membership: MembershipState;
  switchCommunity: (communityId: string) => void;
  openInvitations: () => void;
}) {
  const pending = membership.invitations.filter((item) => item.status === "pending").length;
  return (
    <div className="community-switcher-page">
      <p className="detail-intro">
        Peran dan data mengikuti komunitas aktif. Saldo serta laporan tidak dicampurkan.
      </p>
      {membership.memberships.map((item) => (
        <button
          className={`switch-community-card ${item.id === membership.activeCommunityId ? "active" : ""}`}
          key={item.id}
          onClick={() => switchCommunity(item.id)}
        >
          <span>{item.shortName.slice(0, 2)}</span>
          <div>
            <strong>{item.name}</strong>
            <small>
              {item.region} · {item.memberCount} anggota
            </small>
          </div>
          <b className={`role-chip ${item.role}`}>
            {item.role === "admin" ? "PENGURUS" : "ANGGOTA"}
          </b>
          {item.id === membership.activeCommunityId ? (
            <Icon name="check" />
          ) : (
            <Icon name="chevron" />
          )}
        </button>
      ))}
      <button className="pending-switch-invite" onClick={openInvitations}>
        <Icon name="send" />
        <div>
          <strong>Undangan Komunitas</strong>
          <small>{pending} menunggu respons</small>
        </div>
        <Icon name="chevron" />
      </button>
    </div>
  );
}

function MembershipAccessDenied() {
  return (
    <div className="membership-denied">
      <span>
        <Icon name="lock" size={28} />
      </span>
      <h2>Akses Pengurus Diperlukan</h2>
      <p>
        Peran Anda pada komunitas aktif tidak memiliki kewenangan mengundang atau mengelola anggota.
      </p>
    </div>
  );
}

function DetailView({
  view,
  role,
  go,
  paid,
  setPaid,
  setModal,
  notify,
  notifications,
  markAllNotificationsRead,
  openNotification,
  social,
  setSocial,
  session,
  updateSession,
  logout,
  requestSensitive,
  membership,
  updateMembership,
  switchCommunity,
  contentLoading,
  investmentPublished,
  openCommunity,
}: {
  view: View;
  role: Role;
  go: (v: View) => void;
  paid: boolean;
  setPaid: (v: boolean) => void;
  setModal: (v: string) => void;
  notify: (s: string) => void;
  notifications: AppNotification[];
  markAllNotificationsRead: () => void;
  openNotification: (notification: AppNotification) => void;
  social: SocialState;
  setSocial: (v: SocialState) => void;
  session: DemoSession | null;
  updateSession: (v: DemoSession) => void;
  logout: () => void;
  requestSensitive: (title: string, detail: string, action: () => void) => void;
  membership: MembershipState;
  updateMembership: (state: MembershipState) => void;
  switchCommunity: (communityId: string) => void;
  contentLoading: boolean;
  investmentPublished: (
    communityId: string,
    title: string,
    message: string,
    notificationId: string,
  ) => void;
  openCommunity: () => void;
}) {
  const community =
    membership.memberships.find((item) => item.id === membership.activeCommunityId) || null;
  const titles: Record<View, string> = {
    main: "",
    notifications: "Notifikasi",
    arisan: "RukunArisan",
    payment: "Pembayaran Iuran",
    cash: "Kas Komunitas",
    invest: "RukunInvest",
    meeting: "Pertemuan",
    peduli: "RukunPeduli",
    insurance: "RukunAsuransi",
    security: "Keamanan Akun",
    "join-community": "Gabung Komunitas",
    "my-invitations": "Undangan Saya",
    "member-management": "Kelola Anggota",
    "invite-member": "Undang Anggota",
    "sent-invitations": "Undangan Terkirim",
    "community-switcher": "Pilih Komunitas",
    "community-info": "Informasi Komunitas",
    "account-settings": "Pengaturan Akun",
    "notification-settings": "Pengaturan Notifikasi",
    "help-center": "Pusat Bantuan",
    "privacy-policy": "Kebijakan Privasi",
  };
  return (
    <>
      <header className="detail-header">
        <Back
          onClick={() =>
            go(
              view === "payment"
                ? "arisan"
                : view === "invite-member" || view === "sent-invitations"
                  ? "member-management"
                  : "main",
            )
          }
        />
        <h1>{titles[view]}</h1>
        {view === "notifications" ? (
          notifications.some((notification) => !notification.readAt) ? (
            <button onClick={markAllNotificationsRead}>Baca semua</button>
          ) : (
            <span />
          )
        ) : (
          <span />
        )}
      </header>
      <main className="detail-content">
        {contentLoading &&
        [
          "notifications",
          "arisan",
          "cash",
          "invest",
          "peduli",
          "insurance",
          "member-management",
        ].includes(view) ? (
          view === "notifications" || view === "member-management" ? (
            <SkeletonList />
          ) : (
            <>
              <SkeletonFinancialSummary />
              <SkeletonList count={3} />
            </>
          )
        ) : null}
        {!contentLoading && view === "notifications" && (
          <Notifications items={notifications} openNotification={openNotification} />
        )}
        {!contentLoading && view === "arisan" && community && (
          <Arisan
            paid={paid}
            go={go}
            role={role}
            community={community}
            requestSensitive={requestSensitive}
            notify={notify}
          />
        )}
        {view === "payment" && community && (
          <Payment paid={paid} onPay={() => setModal("payment")} community={community} />
        )}
        {!contentLoading && view === "cash" && community && (
          <Cash role={role} setModal={setModal} community={community} />
        )}
        {!contentLoading && view === "invest" && community && (
          <Invest
            role={role}
            setModal={setModal}
            community={community}
            notify={notify}
            accountId={session?.userId || "guest"}
            userName={session?.userName || "Pengguna RUKUNIN"}
            investmentPublished={investmentPublished}
          />
        )}
        {view === "meeting" && community && <Meeting notify={notify} community={community} />}
        {!contentLoading && view === "peduli" && community && (
          <RukunPeduli
            role={role}
            social={social}
            setSocial={setSocial}
            notify={notify}
            requestSensitive={requestSensitive}
            community={community}
          />
        )}
        {!contentLoading && view === "insurance" && community && (
          <Insurance
            role={role}
            communityId={community.id}
            communityName={community.name}
            accountId={session?.userId || "guest"}
            userName={session?.userName || "Pengguna RUKUNIN"}
            notify={notify}
            openPeduli={() => go("peduli")}
            openCommunity={openCommunity}
          />
        )}
        {view === "security" && session && (
          <AccountSecurity
            session={session}
            updateSession={updateSession}
            logout={logout}
            notify={notify}
            requestSensitive={requestSensitive}
          />
        )}
        {view === "community-info" && <CommunityInformation community={community} />}
        {view === "account-settings" && session && (
          <AccountSettings session={session} updateSession={updateSession} notify={notify} />
        )}
        {view === "notification-settings" && session && (
          <NotificationSettings accountId={session.userId} notify={notify} />
        )}
        {view === "help-center" && <HelpCenter community={community} />}
        {view === "privacy-policy" && <PrivacyPolicy />}
        {view === "join-community" && (
          <JoinCommunity
            membership={membership}
            updateMembership={updateMembership}
            switchCommunity={switchCommunity}
            notify={notify}
          />
        )}
        {view === "my-invitations" && (
          <MyInvitations
            membership={membership}
            updateMembership={updateMembership}
            switchCommunity={switchCommunity}
            notify={notify}
          />
        )}
        {view === "community-switcher" && (
          <CommunitySwitcher
            membership={membership}
            switchCommunity={switchCommunity}
            openInvitations={() => go("my-invitations")}
          />
        )}
        {!contentLoading &&
          view === "member-management" &&
          (role === "admin" ? (
            <MemberManagement
              membership={membership}
              invite={() => go("invite-member")}
              sent={() => go("sent-invitations")}
            />
          ) : (
            <MembershipAccessDenied />
          ))}
        {view === "invite-member" &&
          (role === "admin" ? (
            <InviteMember
              membership={membership}
              updateMembership={updateMembership}
              notify={notify}
            />
          ) : (
            <MembershipAccessDenied />
          ))}
        {view === "sent-invitations" &&
          (role === "admin" ? (
            <SentInvitations
              membership={membership}
              updateMembership={updateMembership}
              notify={notify}
            />
          ) : (
            <MembershipAccessDenied />
          ))}
      </main>
      {view === "payment" && !paid && (
        <div className="sticky-action">
          <Button className="full" onClick={() => setModal("payment")}>
            Konfirmasi Pembayaran
          </Button>
        </div>
      )}
      {view === "cash" && role === "admin" && (
        <div className="sticky-action">
          <Button className="full" onClick={() => setModal("cash")}>
            <Icon name="plus" size={18} /> Catat transaksi
          </Button>
        </div>
      )}
      {view === "meeting" && (
        <div className="sticky-action">
          <Button className="full" onClick={() => setModal("video")}>
            <Icon name="video" size={18} /> Bergabung ke pertemuan
          </Button>
        </div>
      )}
      {view === "payment" && paid && (
        <div className="payment-success">
          <Icon name="check" size={28} />
          <strong>Pembayaran berhasil dicatat</strong>
        </div>
      )}
      {view === "main" && <button onClick={() => setPaid(true)} />}
    </>
  );
}

function Notifications({
  items,
  openNotification,
}: {
  items: AppNotification[];
  openNotification: (notification: AppNotification) => void;
}) {
  const unreadCount = items.filter((item) => !item.readAt).length;
  const appearance = {
    invitation: ["send", "blue"],
    arisan: ["wallet", "yellow"],
    announcement: ["megaphone", "blue"],
    meeting: ["calendar", "violet"],
    invest: ["chart", "green"],
    social: ["heart", "yellow"],
    insurance: ["shield", "blue"],
    security: ["shield", "blue"],
  } as const;

  if (!items.length) {
    return (
      <div className="notification-empty-state">
        <span>
          <Icon name="bell" size={32} />
        </span>
        <h2>Belum Ada Notifikasi</h2>
        <p>Notifikasi undangan dan informasi komunitas akan muncul di sini setelah tersedia.</p>
      </div>
    );
  }

  return (
    <>
      <p className="detail-intro">
        {unreadCount ? `${unreadCount} informasi belum dibaca` : "Semua informasi sudah dibaca"}
      </p>
      <div className="notification-list">
        {items.map((item) => {
          const [icon, color] = appearance[item.category];
          return (
            <article
              key={item.id}
              className={!item.readAt ? "unread" : ""}
              role={item.targetView ? "button" : undefined}
              tabIndex={item.targetView ? 0 : undefined}
              onClick={() => item.targetView && openNotification(item)}
              onKeyDown={(event) => {
                if (item.targetView && (event.key === "Enter" || event.key === " "))
                  openNotification(item);
              }}
            >
              <span className={color}>
                <Icon name={icon} size={19} />
              </span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.message}</p>
                <small>{notificationTime(item.createdAt)}</small>
              </div>
              {!item.readAt && <i />}
            </article>
          );
        })}
      </div>
    </>
  );
}

function Arisan({
  paid,
  go,
  role,
  community,
  requestSensitive,
  notify,
}: {
  paid: boolean;
  go: (v: View) => void;
  role: Role;
  community: CommunityMembership;
  requestSensitive: (title: string, detail: string, action: () => void) => void;
  notify: (message: string) => void;
}) {
  const periodValue = community.finance.arisanDue * 20;
  const [drawScreen, setDrawScreen] = useState(false);
  const [drawResults, setDrawResults] = useState(() => loadDrawResults(community.id));
  const [confirmDraw, setConfirmDraw] = useState(false);
  const [rollingName, setRollingName] = useState("");
  const [drawing, setDrawing] = useState(false);
  const [pendingWinner, setPendingWinner] = useState<(typeof drawParticipants)[number] | null>(
    null,
  );
  const [resultToCancel, setResultToCancel] = useState<DrawResult | null>(null);
  const [cancellationReason, setCancellationReason] = useState("");
  const period = "Juni 2025 · Periode 8";
  const eligible = drawParticipants.filter(
    (participant) => participant.active && participant.paid && !participant.previousWinner,
  );
  const existingResult = drawResults.find(
    (result) => result.period === period && !result.cancelledAt,
  );
  const latestValidResult = drawResults.find((result) => !result.cancelledAt);

  function runDraw() {
    if (role !== "admin" || drawing || existingResult || !eligible.length) return;
    setConfirmDraw(false);
    setDrawing(true);
    let count = 0;
    const timer = window.setInterval(() => {
      setRollingName(eligible[count % eligible.length].name);
      count += 1;
      if (count >= 18) {
        window.clearInterval(timer);
        const winner = eligible[Math.floor(Math.random() * eligible.length)];
        setRollingName(winner.name);
        setPendingWinner(winner);
        setDrawing(false);
      }
    }, 90);
  }

  function recordWinner() {
    if (role !== "admin" || !pendingWinner || existingResult) return;
    const result: DrawResult = {
      id: `${community.id}:draw:${Date.now()}`,
      communityId: community.id,
      period,
      winnerId: pendingWinner.id,
      winnerName: pendingWinner.name,
      winnerInitials: pendingWinner.initials,
      amount: periodValue,
      drawnAt: Date.now(),
      eligibleCount: eligible.length,
      operator: community.chairName,
    };
    const next = [result, ...drawResults];
    setDrawResults(next);
    saveDrawResults(community.id, next);
    setPendingWinner(null);
  }

  if (drawScreen) {
    return (
      <div className="draw-management">
        <div className="inline-page-head">
          <Back onClick={() => setDrawScreen(false)} />
          <div>
            <h2>Kelola Pengundian</h2>
            <p>{community.finance.arisanName}</p>
          </div>
        </div>
        <div className="draw-summary-grid">
          <div>
            <span>Periode</span>
            <strong>8 / 20</strong>
          </div>
          <div>
            <span>Total peserta</span>
            <strong>20</strong>
          </div>
          <div>
            <span>Sudah membayar</span>
            <strong>18</strong>
          </div>
          <div>
            <span>Belum membayar</span>
            <strong>2</strong>
          </div>
          <div>
            <span>Contoh eligible</span>
            <strong>{eligible.length}</strong>
          </div>
          <div>
            <span>Jadwal</span>
            <strong>29 Juni</strong>
          </div>
        </div>
        <p className="sample-count">
          8 data contoh dari 20 peserta arisan. Status kelayakan dihitung dari status aktif,
          pembayaran, dan riwayat penerima.
        </p>
        <SectionHead title="Pemeriksaan Peserta" />
        <div className="draw-participants">
          {drawParticipants.map((participant) => {
            const qualified = participant.active && participant.paid && !participant.previousWinner;
            return (
              <div key={participant.id} className={qualified ? "eligible" : "ineligible"}>
                <span>{participant.initials}</span>
                <div>
                  <strong>{participant.name}</strong>
                  <small>
                    {!participant.active
                      ? "Tidak aktif"
                      : !participant.paid
                        ? "Belum membayar"
                        : participant.previousWinner
                          ? "Sudah pernah menerima"
                          : "Memenuhi syarat"}
                  </small>
                </div>
                <b>{qualified ? "ELIGIBLE" : "TIDAK ELIGIBLE"}</b>
              </div>
            );
          })}
        </div>
        {(drawing || pendingWinner) && (
          <div className={`draw-roller ${drawing ? "rolling" : "finished"}`}>
            <span>{drawing ? "MENGACAK NAMA" : "HASIL KOCOKAN"}</span>
            <strong>{rollingName}</strong>
            {!drawing && pendingWinner && (
              <>
                <p>
                  {period} · {rupiah(periodValue)} · {eligible.length} peserta eligible
                </p>
                <Button onClick={recordWinner}>Konfirmasi & Catat Hasil</Button>
              </>
            )}
          </div>
        )}
        {existingResult ? (
          <div className="draw-locked">
            <Icon name="shield" />
            <div>
              <strong>Pengundian periode ini sudah tercatat</strong>
              <p>
                {existingResult.winnerName} ·{" "}
                {new Date(existingResult.drawnAt).toLocaleString("id-ID")}
              </p>
            </div>
          </div>
        ) : (
          <Button
            className="full"
            disabled={drawing || Boolean(pendingWinner)}
            onClick={() => role === "admin" && setConfirmDraw(true)}
          >
            Mulai Kocokan
          </Button>
        )}
        <div className="local-simulation-note">
          Simulasi lokal ini tidak menggunakan randomisasi yang dapat diaudit secara independen.
        </div>
        <SectionHead title="Riwayat Pengundian" />
        {drawResults.length ? (
          drawResults.map((result) => (
            <div className="draw-history" key={result.id}>
              <span>{result.winnerInitials}</span>
              <div>
                <strong>{result.winnerName}</strong>
                <small>
                  {result.period} · dijalankan {result.operator}
                </small>
              </div>
              <b>{result.cancelledAt ? "DIBATALKAN" : rupiah(result.amount)}</b>
              {role === "admin" && !result.cancelledAt && (
                <button onClick={() => setResultToCancel(result)}>Batalkan</button>
              )}
            </div>
          ))
        ) : (
          <div className="community-empty">
            <strong>Belum ada hasil tersimpan</strong>
            <p>Riwayat tidak akan dihapus ketika periode berganti.</p>
          </div>
        )}
        {confirmDraw && (
          <div className="inline-confirm">
            <strong>Mulai kocokan periode 8?</strong>
            <p>
              Sistem memilih satu nama secara acak dari {eligible.length} peserta contoh yang
              memenuhi syarat.
            </p>
            <div>
              <Button variant="outline" onClick={() => setConfirmDraw(false)}>
                Batal
              </Button>
              <Button onClick={runDraw}>Konfirmasi</Button>
            </div>
          </div>
        )}
        {resultToCancel && (
          <div className="inline-confirm draw-cancel-confirm">
            <strong>Batalkan hasil {resultToCancel.winnerName}?</strong>
            <p>Alasan akan disimpan pada audit dan riwayat hasil tidak dihapus.</p>
            <label className="social-textarea">
              <span>Alasan pembatalan</span>
              <textarea
                value={cancellationReason}
                onChange={(event) => setCancellationReason(event.target.value)}
                placeholder="Jelaskan alasan secara spesifik"
              />
            </label>
            <div>
              <Button
                variant="outline"
                onClick={() => {
                  setResultToCancel(null);
                  setCancellationReason("");
                }}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                disabled={cancellationReason.trim().length < 10}
                onClick={() => {
                  const target = resultToCancel;
                  const reason = cancellationReason.trim();
                  setResultToCancel(null);
                  setCancellationReason("");
                  requestSensitive(
                    "Batalkan hasil pengundian",
                    "Masukkan PIN untuk mencatat pembatalan dan alasan ke audit lokal.",
                    () => {
                      const next = drawResults.map((item) =>
                        item.id === target.id
                          ? { ...item, cancelledAt: Date.now(), cancellationReason: reason }
                          : item,
                      );
                      setDrawResults(next);
                      saveDrawResults(community.id, next);
                      notify("Pembatalan hasil dicatat pada riwayat");
                    },
                  );
                }}
              >
                Lanjutkan
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="arisan-management-head">
        <span>
          <Icon name="coins" size={24} />
        </span>
        <div>
          <small>RUKUNARISAN · 1 KELOMPOK AKTIF</small>
          <h2>{community.finance.arisanName}</h2>
          <p>
            {role === "admin" ? "Dashboard pengelolaan arisan" : "Ringkasan arisan yang Anda ikuti"}
          </p>
        </div>
      </div>
      <div className="arisan-group-card">
        <div>
          <span>KELOMPOK ARISAN</span>
          <strong>{community.finance.arisanName}</strong>
          <small>20 peserta · Iuran {rupiah(community.finance.arisanDue)} · setiap bulan</small>
        </div>
        <span className="status approved">Aktif</span>
      </div>
      <MascotGuide
        title="Arisan tertib, warga tenang"
        text="Pastikan status pembayaran terverifikasi sebelum pengundian dan simpan hasil untuk transparansi bersama."
      />
      <section className="arisan-hero">
        <div>
          <span>ARISAN AKTIF</span>
          <h2>{rupiah(periodValue)}</h2>
          <p>Nilai penerimaan per periode</p>
        </div>
        <span className="round">
          8 / 20<small>periode</small>
        </span>
      </section>
      <SectionHead title="Status Peserta & Pembayaran" action="8 contoh dari 20 peserta" />
      <div className="arisan-participant-list">
        {drawParticipants.map((participant) => (
          <div key={participant.id}>
            <span>{participant.initials}</span>
            <div>
              <strong>{participant.name}</strong>
              <small>{participant.active ? "Peserta aktif" : "Tidak aktif"}</small>
            </div>
            <b className={participant.paid ? "paid" : "unpaid"}>
              {participant.paid ? "LUNAS" : "BELUM BAYAR"}
            </b>
          </div>
        ))}
      </div>
      {role === "admin" && (
        <div className="arisan-admin-actions">
          <Button variant="outline" onClick={() => notify("Daftar verifikasi pembayaran dibuka")}>
            Verifikasi Pembayaran
          </Button>
          <Button variant="outline" onClick={() => notify("Laporan arisan Juni dibuka")}>
            Laporan Arisan
          </Button>
        </div>
      )}
      <div className="payment-status">
        <div>
          <span>Status pembayaran Anda</span>
          <strong className={paid ? "good" : "warning"}>{paid ? "Lunas" : "Belum dibayar"}</strong>
        </div>
        <div>
          <span>Nominal</span>
          <strong>{rupiah(community.finance.arisanDue)}</strong>
        </div>
        <div>
          <span>Jatuh tempo</span>
          <strong>28 Juni 2025</strong>
        </div>
        {!paid && (
          <Button className="full" onClick={() => go("payment")}>
            Bayar dengan QRIS
          </Button>
        )}
      </div>
      <SectionHead title="Progres pembayaran" action="Lihat anggota" />
      <div className="progress-card">
        <div>
          <strong>18 dari 20 anggota</strong>
          <span>90% terkumpul</span>
        </div>
        <Progress value={90} />
        <p>
          {rupiah(community.finance.arisanDue * 18)} dari {rupiah(periodValue)}
        </p>
      </div>
      <SectionHead title="Pengundian berikutnya" />
      <div className="draw-card">
        <span className="draw-date">
          <strong>29</strong>JUN
        </span>
        <div>
          <strong>Pengundian periode 8</strong>
          <p>Balai Warga · 19.30 WIB</p>
        </div>
        <Icon name="chevron" />
      </div>
      <SectionHead title="Riwayat penerima" />
      {[
        "Siti Rahmawati|Periode 7 · Mei 2025",
        "Agus Setiawan|Periode 6 · April 2025",
        "Nina Marlina|Periode 5 · Maret 2025",
      ].map((x, i) => {
        const [a, b] = x.split("|");
        return (
          <div className="winner" key={a}>
            <span>{i + 1}</span>
            <div>
              <strong>{a}</strong>
              <small>{b}</small>
            </div>
            <strong>{rupiah(periodValue)}</strong>
          </div>
        );
      })}
      {role === "admin" && (
        <button className="admin-inline" onClick={() => setDrawScreen(true)}>
          <Icon name="shield" />
          <div>
            <strong>Kelola Pengundian</strong>
            <span>Periksa peserta dan jalankan kocokan</span>
          </div>
          <Icon name="chevron" />
        </button>
      )}
      {role === "member" && latestValidResult && (
        <div className="draw-public-result">
          <span>{latestValidResult.winnerInitials}</span>
          <div>
            <strong>Hasil Pengundian Terbaru</strong>
            <p>
              {latestValidResult.winnerName} · {latestValidResult.period}
            </p>
          </div>
        </div>
      )}
    </>
  );
}

function Payment({
  paid,
  onPay,
  community,
}: {
  paid: boolean;
  onPay: () => void;
  community: CommunityMembership;
}) {
  return (
    <>
      <div className="payment-summary">
        <span>Jumlah pembayaran</span>
        <h2>{rupiah(community.finance.arisanDue)}</h2>
        <p>{community.finance.arisanName} · Periode Juni 2025</p>
      </div>
      <div className="qris-card">
        <span className="qris-label">QRIS</span>
        <div className="fake-qr">
          {Array.from({ length: 81 }).map((_, i) => (
            <i key={i} className={(i * 7 + (i % 5)) % 3 === 0 ? "dark" : ""} />
          ))}
        </div>
        <strong>{community.qrisMerchantName}</strong>
        <small>NMID: ID1025384759302</small>
      </div>
      <ol className="pay-steps">
        <li>
          <span>1</span>Buka aplikasi pembayaran pilihan Anda
        </li>
        <li>
          <span>2</span>Pindai QRIS dan pastikan nominal sesuai
        </li>
        <li>
          <span>3</span>Simpan bukti, lalu konfirmasi di bawah
        </li>
      </ol>
      <div className="secure-note">
        <Icon name="shield" />
        <p>Ini adalah simulasi prototipe. Tidak ada transaksi uang nyata yang diproses.</p>
      </div>
      {paid && (
        <Button className="full" onClick={onPay}>
          Lihat bukti pembayaran
        </Button>
      )}
    </>
  );
}

function Cash({
  role,
  setModal,
  community,
}: {
  role: Role;
  setModal: (s: string) => void;
  community: CommunityMembership;
}) {
  return (
    <>
      <div className="cash-balance">
        <span>Saldo kas tersedia</span>
        <h2>{rupiah(community.finance.cashBalance)}</h2>
        <small>Terakhir diperbarui hari ini, 09.32</small>
        <div>
          <p>
            <span>Pemasukan Juni</span>
            <strong>+ Rp4.850.000</strong>
          </p>
          <p>
            <span>Pengeluaran Juni</span>
            <strong>- Rp2.125.000</strong>
          </p>
        </div>
      </div>
      <div className="chart-card">
        <div>
          <strong>Arus kas 6 bulan</strong>
          <span>2025⌄</span>
        </div>
        <div className="bar-chart">
          {[45, 58, 42, 70, 55, 83].map((h, i) => (
            <div key={i}>
              <i style={{ height: `${h}%` }} />
              <b style={{ height: `${h / 2}%` }} />
              <span>{["Jan", "Feb", "Mar", "Apr", "Mei", "Jun"][i]}</span>
            </div>
          ))}
        </div>
        <div className="legend">
          <span>
            <i className="income" />
            Pemasukan
          </span>
          <span>
            <i className="expense" />
            Pengeluaran
          </span>
        </div>
      </div>
      <SectionHead title="Transaksi terbaru" action="Lihat laporan" />
      <Transaction
        icon="wallet"
        title="Iuran warga Juni"
        date="Hari ini · Pemasukan"
        amount="+ Rp100.000"
        positive
      />
      <Transaction
        icon="file"
        title="Perbaikan lampu jalan"
        date="20 Jun · Pengeluaran"
        amount="- Rp850.000"
      />
      <Transaction
        icon="wallet"
        title="Iuran warga Juni"
        date="19 Jun · Pemasukan"
        amount="+ Rp300.000"
        positive
      />
      <Transaction
        icon="file"
        title="Konsumsi rapat warga"
        date="18 Jun · Pengeluaran"
        amount="- Rp475.000"
      />
      {role === "member" && (
        <div className="readonly-banner">
          <Icon name="eye" />
          <div>
            <strong>Laporan transparan untuk anggota</strong>
            <span>Data dikelola dan diverifikasi oleh Bendahara.</span>
          </div>
        </div>
      )}
      {role === "admin" && (
        <button className="export-report" onClick={() => setModal("report")}>
          <Icon name="file" />
          <span>
            <strong>Unduh laporan keuangan</strong>
            <small>PDF · Juni 2025</small>
          </span>
          <Icon name="chevron" />
        </button>
      )}
    </>
  );
}
function Transaction({
  icon,
  title,
  date,
  amount,
  positive = false,
}: {
  icon: string;
  title: string;
  date: string;
  amount: string;
  positive?: boolean;
}) {
  return (
    <div className="transaction">
      <span>
        <Icon name={icon} size={18} />
      </span>
      <div>
        <strong>{title}</strong>
        <small>{date}</small>
      </div>
      <strong className={positive ? "positive" : ""}>{amount}</strong>
    </div>
  );
}

function Invest({
  role,
  setModal,
  community,
  notify,
  accountId,
  userName,
  investmentPublished,
}: {
  role: Role;
  setModal: (s: string) => void;
  community: CommunityMembership;
  notify: (message: string) => void;
  accountId: string;
  userName: string;
  investmentPublished: (
    communityId: string,
    title: string,
    message: string,
    notificationId: string,
  ) => void;
}) {
  const [screen, setScreen] = useState<
    | "dashboard"
    | "instrument"
    | "score"
    | "compare"
    | "surplus"
    | "proposals"
    | "proposal-form"
    | "proposal-detail"
    | "meeting"
    | "execution"
    | "monitoring"
    | "reports"
    | "audit"
  >("dashboard");
  const [selectedInstrument, setSelectedInstrument] = useState<InvestmentInstrument>(
    investmentInstruments[2],
  );
  const [comparisonIds, setComparisonIds] = useState<string[]>(["money-market", "deposit", "sbn"]);
  const [investment, setInvestment] = useState<InvestmentState>(() =>
    loadInvestmentState(community.id, community.finance.cashBalance, community.chairName),
  );
  const [selectedProposalId, setSelectedProposalId] = useState<string | null>(
    investment.proposals[0]?.id || null,
  );
  const [proposalPreview, setProposalPreview] = useState(false);
  const [proposalError, setProposalError] = useState("");
  const [proposalForm, setProposalForm] = useState({
    name: "",
    purpose: "",
    source: "Surplus kas potensial",
    amount: "",
    instrumentId: "money-market",
    reason: "",
    term: "",
    risk: "",
    liquidity: "",
    provider: "",
    fee: "",
    alternative: "Deposito Bank",
    liquidationPlan: "",
    owner: community.chairName,
  });
  const [executionForm, setExecutionForm] = useState({
    date: "",
    provider: "",
    amount: "",
    reference: "",
    proof: "",
    notes: "",
  });
  const [redemptionForm, setRedemptionForm] = useState({
    reason: "",
    date: "",
    amount: "",
    proceeds: "",
    fee: "",
    proof: "",
    destination: "",
  });
  const selectedProposal =
    investment.proposals.find((proposal) => proposal.id === selectedProposalId) || null;

  useEffect(() => {
    const next = loadInvestmentState(
      community.id,
      community.finance.cashBalance,
      community.chairName,
    );
    setInvestment(next);
    setSelectedProposalId(next.proposals[0]?.id || null);
    setScreen("dashboard");
  }, [community.id, community.finance.cashBalance, community.chairName]);

  function persist(next: InvestmentState) {
    saveInvestmentState(next);
    setInvestment(next);
  }

  function audited(next: InvestmentState, action: string, detail: string) {
    persist(withAudit(next, action, userName, detail));
  }

  function openInstrument(instrument: InvestmentInstrument) {
    setSelectedInstrument(instrument);
    setScreen("instrument");
  }

  if (screen === "surplus") {
    if (role !== "admin") {
      return <MembershipAccessDenied />;
    }
    const obligations = investment.committedFunds + investment.unrealizedBudget;
    const reserves = investment.operatingReserve + investment.emergencyReserve;
    return (
      <div className="invest-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setScreen("dashboard")} />
          <div>
            <h2>Surplus Management</h2>
            <p>Perhitungan dana yang belum digunakan</p>
          </div>
        </div>
        <div className="surplus-overview">
          <p>
            <span>Kas aktual</span>
            <strong>{rupiah(investment.cashBalance)}</strong>
          </p>
          <p>
            <span>Total kewajiban</span>
            <strong>{rupiah(obligations)}</strong>
          </p>
          <p>
            <span>Total cadangan</span>
            <strong>{rupiah(reserves)}</strong>
          </p>
          <p className="highlight">
            <span>Surplus potensial</span>
            <strong>{rupiah(investment.potentialSurplus)}</strong>
          </p>
        </div>
        <div className="allocation-bar" aria-label="Grafik alokasi dana">
          {[
            investment.committedFunds,
            investment.unrealizedBudget,
            investment.operatingReserve,
            investment.emergencyReserve,
            investment.potentialSurplus,
          ].map((value, index) => (
            <span key={index} style={{ flex: Math.max(value, 1) }} />
          ))}
        </div>
        <span
          className={`surplus-status ${investment.surplusStatus.toLowerCase().replaceAll(" ", "-")}`}
        >
          {investment.surplusStatus}
        </span>
        <Field
          label="Dana terikat untuk kebutuhan mendatang"
          placeholder="Rp0"
          value={String(investment.committedFunds)}
          onChange={(value) =>
            setInvestment({
              ...investment,
              committedFunds: Math.max(0, Number(value.replace(/\D/g, "")) || 0),
            })
          }
        />
        <Field
          label="Anggaran belum direalisasikan"
          placeholder="Rp0"
          value={String(investment.unrealizedBudget)}
          onChange={(value) =>
            setInvestment({
              ...investment,
              unrealizedBudget: Math.max(0, Number(value.replace(/\D/g, "")) || 0),
            })
          }
        />
        <Field
          label="Dana cadangan operasional"
          placeholder="Rp0"
          value={String(investment.operatingReserve)}
          onChange={(value) =>
            setInvestment({
              ...investment,
              operatingReserve: Math.max(0, Number(value.replace(/\D/g, "")) || 0),
            })
          }
        />
        <Field
          label="Dana darurat"
          placeholder="Rp0"
          value={String(investment.emergencyReserve)}
          onChange={(value) =>
            setInvestment({
              ...investment,
              emergencyReserve: Math.max(0, Number(value.replace(/\D/g, "")) || 0),
            })
          }
        />
        <div className="formula-card">
          <strong>Rumus</strong>
          <p>
            Kas − dana terikat − anggaran belum direalisasikan − cadangan operasional − dana
            darurat.
          </p>
        </div>
        <Button
          className="full"
          onClick={() => {
            const potentialSurplus = calculatePotentialSurplus(investment);
            const totalDeductions =
              investment.committedFunds +
              investment.unrealizedBudget +
              investment.operatingReserve +
              investment.emergencyReserve;
            const status: InvestmentState["surplusStatus"] =
              potentialSurplus === 0
                ? "Tidak ada surplus"
                : totalDeductions > investment.cashBalance * 0.9
                  ? "Perlu evaluasi"
                  : "Surplus tersedia";
            audited(
              { ...investment, potentialSurplus, surplusStatus: status },
              "Surplus kas dihitung",
              `Surplus potensial ${rupiah(potentialSurplus)} dengan status ${status}.`,
            );
            notify("Perhitungan surplus kas disimpan");
          }}
        >
          Hitung Surplus Kas
        </Button>
        <div className="disclaimer">
          <Icon name="shield" />
          <p>
            Surplus potensial belum berarti dana telah disetujui untuk investasi. Pengurus tetap
            memerlukan mandat dan musyawarah.
          </p>
        </div>
      </div>
    );
  }

  if (screen === "proposal-form") {
    if (role !== "admin") return <MembershipAccessDenied />;
    const amount = Number(proposalForm.amount.replace(/\D/g, "")) || 0;
    const chosen = investmentInstruments.find((item) => item.id === proposalForm.instrumentId);
    function reviewProposal() {
      if (
        proposalForm.name.trim().length < 5 ||
        proposalForm.purpose.trim().length < 10 ||
        proposalForm.reason.trim().length < 10 ||
        amount <= 0
      ) {
        setProposalError("Nama, tujuan, alasan, dan nominal wajib diisi dengan lengkap.");
        return;
      }
      if (investment.surplusStatus !== "Surplus tersedia" || amount > investment.potentialSurplus) {
        setProposalError(
          "Nominal harus berada dalam surplus kas yang sudah dihitung dan tersedia.",
        );
        return;
      }
      setProposalError("");
      setProposalPreview(true);
    }
    function publishProposal() {
      if (role !== "admin" || !proposalPreview || !chosen) return;
      const proposal: InvestmentProposal = {
        id: `${community.id}:proposal:${Date.now()}`,
        communityId: community.id,
        ...proposalForm,
        amount,
        risk: proposalForm.risk || chosen.risk,
        liquidity: proposalForm.liquidity || chosen.liquidity,
        provider: proposalForm.provider || chosen.provider,
        fee: proposalForm.fee || chosen.fee,
        status: "Menunggu musyawarah",
        createdAt: Date.now(),
        publishedAt: Date.now(),
      };
      const next = {
        ...investment,
        proposedInvestment: investment.proposedInvestment + amount,
        proposals: [proposal, ...investment.proposals],
      };
      audited(
        next,
        "Proposal investasi dipublikasikan",
        `${proposal.name} senilai ${rupiah(amount)}.`,
      );
      investmentPublished(
        community.id,
        `Proposal RukunInvest: ${proposal.name}`,
        "Proposal baru menunggu musyawarah anggota.",
        proposal.id,
      );
      setSelectedProposalId(proposal.id);
      setProposalPreview(false);
      setScreen("proposal-detail");
      notify("Proposal dipublikasikan untuk musyawarah");
    }
    return (
      <div className="invest-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setScreen("dashboard")} />
          <div>
            <h2>Buat Proposal Investasi</h2>
            <p>Administrasi berdasarkan surplus dan mandat</p>
          </div>
        </div>
        {proposalPreview ? (
          <>
            <span className="preview-label">PREVIEW PROPOSAL · BELUM MENJADI INVESTASI</span>
            <div className="proposal-preview">
              <h2>{proposalForm.name}</h2>
              <p>{proposalForm.purpose}</p>
              <div className="info-grid">
                <p>
                  <span>Nominal</span>
                  <strong>{rupiah(amount)}</strong>
                </p>
                <p>
                  <span>Instrumen</span>
                  <strong>{chosen?.name}</strong>
                </p>
                <p>
                  <span>Sumber</span>
                  <strong>{proposalForm.source}</strong>
                </p>
                <p>
                  <span>Jangka waktu</span>
                  <strong>{proposalForm.term}</strong>
                </p>
                <p>
                  <span>Risiko</span>
                  <strong>{proposalForm.risk || chosen?.risk}</strong>
                </p>
                <p>
                  <span>Likuiditas</span>
                  <strong>{proposalForm.liquidity || chosen?.liquidity}</strong>
                </p>
              </div>
              <p>
                <strong>Alasan:</strong> {proposalForm.reason}
              </p>
              <p>
                <strong>Rencana pencairan:</strong> {proposalForm.liquidationPlan}
              </p>
            </div>
            <div className="editor-actions">
              <Button variant="outline" onClick={() => setProposalPreview(false)}>
                Kembali Edit
              </Button>
              <Button onClick={publishProposal}>Publikasikan Proposal</Button>
            </div>
          </>
        ) : (
          <>
            <Field
              label="Nama proposal"
              placeholder="Contoh: Dana fasilitas warga"
              value={proposalForm.name}
              onChange={(name) => setProposalForm({ ...proposalForm, name })}
            />
            <label className="social-textarea">
              <span>Tujuan investasi</span>
              <textarea
                value={proposalForm.purpose}
                onChange={(event) =>
                  setProposalForm({ ...proposalForm, purpose: event.target.value })
                }
              />
            </label>
            <Field
              label="Sumber dana"
              placeholder="Surplus kas potensial"
              value={proposalForm.source}
              onChange={(source) => setProposalForm({ ...proposalForm, source })}
            />
            <Field
              label="Nominal yang diusulkan"
              placeholder="Rp0"
              value={proposalForm.amount}
              onChange={(amountValue) => setProposalForm({ ...proposalForm, amount: amountValue })}
            />
            <label className="field">
              <span>Instrumen</span>
              <select
                value={proposalForm.instrumentId}
                onChange={(event) =>
                  setProposalForm({ ...proposalForm, instrumentId: event.target.value })
                }
              >
                {investmentInstruments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="social-textarea">
              <span>Alasan pemilihan instrumen</span>
              <textarea
                value={proposalForm.reason}
                onChange={(event) =>
                  setProposalForm({ ...proposalForm, reason: event.target.value })
                }
              />
            </label>
            <Field
              label="Jangka waktu"
              placeholder="Contoh: 12 bulan"
              value={proposalForm.term}
              onChange={(term) => setProposalForm({ ...proposalForm, term })}
            />
            <Field
              label="Risiko"
              placeholder={chosen?.risk || "Risiko"}
              value={proposalForm.risk}
              onChange={(risk) => setProposalForm({ ...proposalForm, risk })}
            />
            <Field
              label="Likuiditas"
              placeholder={chosen?.liquidity || "Likuiditas"}
              value={proposalForm.liquidity}
              onChange={(liquidity) => setProposalForm({ ...proposalForm, liquidity })}
            />
            <Field
              label="Penyedia produk"
              placeholder="Penyedia terverifikasi"
              value={proposalForm.provider}
              onChange={(provider) => setProposalForm({ ...proposalForm, provider })}
            />
            <Field
              label="Biaya"
              placeholder="Mengikuti dokumen resmi"
              value={proposalForm.fee}
              onChange={(fee) => setProposalForm({ ...proposalForm, fee })}
            />
            <Field
              label="Alternatif pembanding"
              placeholder="Instrumen alternatif"
              value={proposalForm.alternative}
              onChange={(alternative) => setProposalForm({ ...proposalForm, alternative })}
            />
            <label className="social-textarea">
              <span>Rencana pencairan</span>
              <textarea
                value={proposalForm.liquidationPlan}
                onChange={(event) =>
                  setProposalForm({ ...proposalForm, liquidationPlan: event.target.value })
                }
              />
            </label>
            <Field
              label="Penanggung jawab"
              placeholder="Nama pengurus"
              value={proposalForm.owner}
              onChange={(owner) => setProposalForm({ ...proposalForm, owner })}
            />
            {proposalError && <div className="auth-form-notice error">{proposalError}</div>}
            <Button className="full" onClick={reviewProposal}>
              Lihat Preview Proposal
            </Button>
          </>
        )}
      </div>
    );
  }

  if (screen === "proposals") {
    const visible =
      role === "admin"
        ? investment.proposals
        : investment.proposals.filter((proposal) => proposal.publishedAt);
    return (
      <div className="invest-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setScreen("dashboard")} />
          <div>
            <h2>Proposal Investasi</h2>
            <p>{role === "admin" ? "Kelola proposal komunitas" : "Proposal yang dipublikasikan"}</p>
          </div>
        </div>
        {role === "admin" && (
          <Button className="full" onClick={() => setScreen("proposal-form")}>
            <Icon name="plus" size={17} /> Buat Proposal Investasi
          </Button>
        )}
        {visible.map((proposal) => (
          <button
            className="proposal-list-card"
            key={proposal.id}
            onClick={() => {
              setSelectedProposalId(proposal.id);
              setScreen("proposal-detail");
            }}
          >
            <span>
              <Icon name="file" />
            </span>
            <div>
              <strong>{proposal.name}</strong>
              <small>
                {proposal.status} · {rupiah(proposal.amount)}
              </small>
              <p>{proposal.purpose}</p>
            </div>
            <Icon name="chevron" />
          </button>
        ))}
        {!visible.length && (
          <div className="community-empty">
            <strong>Belum ada proposal</strong>
            <p>Proposal terpublikasi akan muncul di sini.</p>
          </div>
        )}
      </div>
    );
  }

  if (screen === "proposal-detail" && selectedProposal) {
    const decision = investment.decisions.find((item) => item.proposalId === selectedProposal.id);
    return (
      <div className="invest-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setScreen("proposals")} />
          <div>
            <h2>Detail Proposal</h2>
            <p>{selectedProposal.status}</p>
          </div>
        </div>
        <article className="proposal-preview">
          <span className="preview-label">PROPOSAL · BUKAN TRANSAKSI</span>
          <h2>{selectedProposal.name}</h2>
          <p>{selectedProposal.purpose}</p>
          <div className="info-grid">
            <p>
              <span>Nominal</span>
              <strong>{rupiah(selectedProposal.amount)}</strong>
            </p>
            <p>
              <span>Instrumen</span>
              <strong>
                {
                  investmentInstruments.find((item) => item.id === selectedProposal.instrumentId)
                    ?.name
                }
              </strong>
            </p>
            <p>
              <span>Sumber dana</span>
              <strong>{selectedProposal.source}</strong>
            </p>
            <p>
              <span>Jangka waktu</span>
              <strong>{selectedProposal.term}</strong>
            </p>
            <p>
              <span>Risiko</span>
              <strong>{selectedProposal.risk}</strong>
            </p>
            <p>
              <span>Likuiditas</span>
              <strong>{selectedProposal.liquidity}</strong>
            </p>
          </div>
          <p>
            <strong>Alasan:</strong> {selectedProposal.reason}
          </p>
          <p>
            <strong>Alternatif:</strong> {selectedProposal.alternative}
          </p>
          <p>
            <strong>Rencana pencairan:</strong> {selectedProposal.liquidationPlan}
          </p>
        </article>
        <Button className="full" onClick={() => setScreen("meeting")}>
          Buka Musyawarah RukunInvest
        </Button>
        {role === "admin" && selectedProposal.status === "Disetujui" && (
          <Button variant="outline" className="full" onClick={() => setScreen("execution")}>
            Catat Realisasi Investasi
          </Button>
        )}
        {decision && (
          <div className="decision">
            <span>
              <Icon name="check" />
            </span>
            <div>
              <strong>Hasil keputusan tercatat</strong>
              <p>
                {decision.agree} setuju · {decision.disagree} tidak setuju · {decision.abstain}{" "}
                abstain
              </p>
              <small>{decision.summary}</small>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (screen === "meeting" && selectedProposal) {
    const existingVote = investment.votes.find(
      (vote) => vote.proposalId === selectedProposal.id && vote.accountId === accountId,
    );
    const proposalVotes = investment.votes.filter(
      (vote) => vote.proposalId === selectedProposal.id,
    );
    const closed = investment.decisions.some(
      (decision) => decision.proposalId === selectedProposal.id,
    );
    function vote(choice: "Setuju" | "Tidak setuju" | "Abstain") {
      if (existingVote || closed) {
        notify(
          existingVote ? "Satu akun hanya dapat mengirim satu suara" : "Musyawarah sudah ditutup",
        );
        return;
      }
      const next = {
        ...investment,
        votes: [
          ...investment.votes,
          { proposalId: selectedProposal.id, accountId, choice, votedAt: Date.now() },
        ],
        proposals: investment.proposals.map((proposal) =>
          proposal.id === selectedProposal.id
            ? { ...proposal, status: "Sedang dibahas" as const }
            : proposal,
        ),
      };
      audited(next, "Suara musyawarah dicatat", `${choice} untuk ${selectedProposal.name}.`);
      notify("Suara musyawarah berhasil dicatat dan tidak dapat diubah");
    }
    function closeMeeting() {
      if (role !== "admin" || closed) return;
      const agree = proposalVotes.filter((vote) => vote.choice === "Setuju").length;
      const disagree = proposalVotes.filter((vote) => vote.choice === "Tidak setuju").length;
      const abstain = proposalVotes.filter((vote) => vote.choice === "Abstain").length;
      const approved = agree > disagree && agree > 0;
      const next = {
        ...investment,
        approvedInvestment:
          investment.approvedInvestment + (approved ? selectedProposal.amount : 0),
        proposedInvestment: Math.max(0, investment.proposedInvestment - selectedProposal.amount),
        decisions: [
          ...investment.decisions,
          {
            proposalId: selectedProposal.id,
            participants: proposalVotes.length,
            agree,
            disagree,
            abstain,
            decidedAt: Date.now(),
            recordedBy: userName,
            summary: approved
              ? "Disetujui sesuai aturan komunitas."
              : "Belum memperoleh persetujuan.",
            minutesAttachment: "Berita Acara Simulasi.pdf",
            rule: "Mengikuti aturan persetujuan yang dikonfigurasi komunitas, bukan ketentuan universal.",
          },
        ],
        proposals: investment.proposals.map((proposal) =>
          proposal.id === selectedProposal.id
            ? { ...proposal, status: approved ? ("Disetujui" as const) : ("Ditolak" as const) }
            : proposal,
        ),
      };
      audited(
        next,
        "Musyawarah ditutup",
        `${agree}/${proposalVotes.length} suara setuju. Status ${approved ? "Disetujui" : "Ditolak"}.`,
      );
      notify("Hasil musyawarah dan berita acara disimpan");
    }
    return (
      <div className="invest-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setScreen("proposal-detail")} />
          <div>
            <h2>Musyawarah RukunInvest</h2>
            <p>{selectedProposal.name}</p>
          </div>
        </div>
        <div className="meeting-invest-card">
          <span>JADWAL SIMULASI</span>
          <h3>30 Juni 2025 · 19.30 WIB</h3>
          <p>Ruang Video {community.shortName}</p>
        </div>
        <div className="approval-rule">
          <strong>Aturan persetujuan komunitas</strong>
          <p>
            Keputusan mengikuti tata tertib yang disepakati komunitas. Tidak ada quorum universal
            yang ditetapkan aplikasi.
          </p>
        </div>
        <label className="social-textarea">
          <span>Tanggapan atau komentar</span>
          <textarea placeholder="Tulis tanggapan untuk pembahasan" />
        </label>
        {!closed && !existingVote && (
          <div className="vote-actions">
            <Button onClick={() => vote("Setuju")}>Setuju</Button>
            <Button variant="danger" onClick={() => vote("Tidak setuju")}>
              Tidak Setuju
            </Button>
            <Button variant="outline" onClick={() => vote("Abstain")}>
              Abstain
            </Button>
          </div>
        )}
        {existingVote && (
          <div className="readonly-banner">
            <Icon name="check" />
            <div>
              <strong>Suara Anda: {existingVote.choice}</strong>
              <span>Suara telah terkunci dan tidak dapat diubah.</span>
            </div>
          </div>
        )}
        <div className="meeting-result-grid">
          <p>
            <span>Peserta</span>
            <strong>{proposalVotes.length}</strong>
          </p>
          <p>
            <span>Setuju</span>
            <strong>{proposalVotes.filter((vote) => vote.choice === "Setuju").length}</strong>
          </p>
          <p>
            <span>Tidak setuju</span>
            <strong>{proposalVotes.filter((vote) => vote.choice === "Tidak setuju").length}</strong>
          </p>
          <p>
            <span>Abstain</span>
            <strong>{proposalVotes.filter((vote) => vote.choice === "Abstain").length}</strong>
          </p>
        </div>
        {role === "admin" && !closed && (
          <Button className="full" disabled={!proposalVotes.length} onClick={closeMeeting}>
            Tutup & Catat Keputusan
          </Button>
        )}
        {closed && (
          <div className="disclaimer">
            <Icon name="file" />
            <p>Musyawarah telah ditutup. Hasil dan berita acara tidak dapat diubah diam-diam.</p>
          </div>
        )}
      </div>
    );
  }

  if (screen === "execution" && selectedProposal) {
    if (role !== "admin" || selectedProposal.status !== "Disetujui")
      return <MembershipAccessDenied />;
    function saveExecution() {
      const amount = Number(executionForm.amount.replace(/\D/g, "")) || 0;
      if (
        !executionForm.date ||
        !executionForm.provider ||
        !executionForm.reference ||
        !executionForm.proof ||
        amount <= 0
      ) {
        notify("Tanggal, penyedia, nominal, referensi, dan bukti wajib diisi");
        return;
      }
      if (amount > selectedProposal.amount) {
        notify("Nominal realisasi tidak boleh melebihi proposal yang disetujui");
        return;
      }
      const execution = {
        id: `${community.id}:execution:${Date.now()}`,
        proposalId: selectedProposal.id,
        transactionDate: executionForm.date,
        instrument:
          investmentInstruments.find((item) => item.id === selectedProposal.instrumentId)?.name ||
          "Instrumen",
        provider: executionForm.provider,
        amount,
        reference: `••••${executionForm.reference.slice(-4)}`,
        proof: executionForm.proof,
        owner: userName,
        notes: executionForm.notes,
        status: "Telah Direalisasikan (Simulasi)" as const,
        createdAt: Date.now(),
      };
      const next = {
        ...investment,
        investedPrincipal: investment.investedPrincipal + amount,
        currentInvestmentValue: investment.currentInvestmentValue + amount,
        unrealizedReturn:
          investment.currentInvestmentValue + amount - (investment.investedPrincipal + amount),
        executions: [execution, ...investment.executions],
        proposals: investment.proposals.map((proposal) =>
          proposal.id === selectedProposal.id
            ? { ...proposal, status: "Selesai" as const }
            : proposal,
        ),
        valueHistory: [
          ...investment.valueHistory,
          { label: "Realisasi", value: investment.currentInvestmentValue + amount },
        ],
      };
      audited(
        next,
        "Realisasi investasi dicatat",
        `${rupiah(amount)} melalui ${execution.provider}; bukti ${execution.proof}.`,
      );
      setScreen("monitoring");
      notify("Realisasi investasi simulasi berhasil dicatat");
    }
    return (
      <div className="invest-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setScreen("proposal-detail")} />
          <div>
            <h2>Realisasi Investasi</h2>
            <p>Disetujui — Menunggu Pelaksanaan</p>
          </div>
        </div>
        <div className="simulation-label">PENCATATAN SIMULASI — BUKAN PEMBELIAN INVESTASI</div>
        <Field
          label="Tanggal transaksi"
          placeholder="YYYY-MM-DD"
          value={executionForm.date}
          onChange={(date) => setExecutionForm({ ...executionForm, date })}
        />
        <Field
          label="Penyedia"
          placeholder="Penyedia yang berwenang"
          value={executionForm.provider}
          onChange={(provider) => setExecutionForm({ ...executionForm, provider })}
        />
        <Field
          label="Nominal"
          placeholder="Rp0"
          value={executionForm.amount}
          onChange={(amount) => setExecutionForm({ ...executionForm, amount })}
        />
        <Field
          label="Nomor referensi"
          placeholder="Nomor akan disamarkan"
          value={executionForm.reference}
          onChange={(reference) => setExecutionForm({ ...executionForm, reference })}
        />
        <Field
          label="Bukti transaksi simulasi"
          placeholder="Nama dokumen"
          value={executionForm.proof}
          onChange={(proof) => setExecutionForm({ ...executionForm, proof })}
        />
        <label className="social-textarea">
          <span>Catatan realisasi</span>
          <textarea
            value={executionForm.notes}
            onChange={(event) => setExecutionForm({ ...executionForm, notes: event.target.value })}
          />
        </label>
        <Button className="full" onClick={saveExecution}>
          Simpan Pencatatan Realisasi
        </Button>
        <div className="disclaimer">
          <Icon name="shield" />
          <p>
            Pelaksanaan nyata harus melalui pihak berwenang dan dasar kepemilikan yang sah, bukan
            rekening pribadi pengurus.
          </p>
        </div>
      </div>
    );
  }

  if (screen === "monitoring") {
    const maxValue = Math.max(...investment.valueHistory.map((item) => item.value), 1);
    function recordRedemption() {
      if (role !== "admin") return;
      const amount = Number(redemptionForm.amount.replace(/\D/g, "")) || 0;
      const proceeds = Number(redemptionForm.proceeds.replace(/\D/g, "")) || 0;
      const fee = Number(redemptionForm.fee.replace(/\D/g, "")) || 0;
      if (!redemptionForm.reason || !redemptionForm.date || !redemptionForm.proof || amount <= 0) {
        notify("Alasan, tanggal, nominal, dan bukti pencairan wajib diisi");
        return;
      }
      const redemption = {
        id: `${community.id}:redemption:${Date.now()}`,
        reason: redemptionForm.reason,
        date: redemptionForm.date,
        amount,
        proceeds,
        fee,
        proof: redemptionForm.proof,
        destination: redemptionForm.destination,
        recordedBy: userName,
        createdAt: Date.now(),
      };
      const next = {
        ...investment,
        investedPrincipal: Math.max(0, investment.investedPrincipal - amount),
        currentInvestmentValue: Math.max(0, investment.currentInvestmentValue - proceeds),
        realizedReturn: investment.realizedReturn + proceeds - amount - fee,
        redemptions: [redemption, ...investment.redemptions],
      };
      audited(
        next,
        "Pencairan investasi dicatat",
        `${rupiah(proceeds)} untuk ${redemption.destination}.`,
      );
      notify("Pencairan simulasi dicatat");
    }
    return (
      <div className="invest-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setScreen("dashboard")} />
          <div>
            <h2>Monitoring Investasi</h2>
            <p>Nilai dan status dilaporkan</p>
          </div>
        </div>
        <div className="monitoring-summary">
          <p>
            <span>Pokok direalisasikan</span>
            <strong>{rupiah(investment.investedPrincipal)}</strong>
          </p>
          <p>
            <span>Nilai saat ini</span>
            <strong>{rupiah(investment.currentInvestmentValue)}</strong>
          </p>
          <p>
            <span>Belum direalisasikan</span>
            <strong className={investment.unrealizedReturn >= 0 ? "good" : "warning"}>
              {rupiah(investment.unrealizedReturn)}
            </strong>
          </p>
          <p>
            <span>Sudah direalisasikan</span>
            <strong>{rupiah(investment.realizedReturn)}</strong>
          </p>
        </div>
        <div className="investment-status-strip">
          <p>
            <span>Status</span>
            <strong>{investment.investedPrincipal > 0 ? "Aktif" : "Direncanakan"}</strong>
          </p>
          <p>
            <span>Tanggal pembelian</span>
            <strong>{investment.executions[0]?.transactionDate || "Belum direalisasikan"}</strong>
          </p>
          <p>
            <span>Jatuh tempo</span>
            <strong>{investment.proposals[0]?.term || "Mengikuti dokumen produk"}</strong>
          </p>
        </div>
        <div className="investment-value-chart">
          {investment.valueHistory.map((item) => (
            <div key={`${item.label}-${item.value}`}>
              <i style={{ height: `${Math.max(8, (item.value / maxValue) * 100)}%` }} />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
        <div className="simulation-label">
          NILAI SIMULASI — DATA AKTUAL PENYEDIA BELUM TERHUBUNG
        </div>
        <SectionHead title="Realisasi & Bukti" />
        {investment.executions.map((execution) => (
          <div className="investment-record" key={execution.id}>
            <span>
              <Icon name="file" />
            </span>
            <div>
              <strong>{execution.instrument}</strong>
              <small>
                {execution.transactionDate} · {execution.reference}
              </small>
              <p>
                {rupiah(execution.amount)} · {execution.status}
              </p>
            </div>
            <b>{execution.proof}</b>
          </div>
        ))}
        {role === "admin" && investment.investedPrincipal > 0 && (
          <div className="redemption-form">
            <SectionHead title="Catat Pencairan" action="Memerlukan persetujuan komunitas" />
            <Field
              label="Alasan pencairan"
              placeholder="Alasan sesuai keputusan"
              value={redemptionForm.reason}
              onChange={(reason) => setRedemptionForm({ ...redemptionForm, reason })}
            />
            <Field
              label="Tanggal pencairan"
              placeholder="YYYY-MM-DD"
              value={redemptionForm.date}
              onChange={(date) => setRedemptionForm({ ...redemptionForm, date })}
            />
            <Field
              label="Nominal pokok"
              placeholder="Rp0"
              value={redemptionForm.amount}
              onChange={(amount) => setRedemptionForm({ ...redemptionForm, amount })}
            />
            <Field
              label="Hasil pencairan"
              placeholder="Rp0"
              value={redemptionForm.proceeds}
              onChange={(proceeds) => setRedemptionForm({ ...redemptionForm, proceeds })}
            />
            <Field
              label="Biaya atau penalti"
              placeholder="Rp0"
              value={redemptionForm.fee}
              onChange={(fee) => setRedemptionForm({ ...redemptionForm, fee })}
            />
            <Field
              label="Bukti transaksi"
              placeholder="Nama dokumen"
              value={redemptionForm.proof}
              onChange={(proof) => setRedemptionForm({ ...redemptionForm, proof })}
            />
            <Field
              label="Tujuan penggunaan dana"
              placeholder="Kebutuhan komunitas"
              value={redemptionForm.destination}
              onChange={(destination) => setRedemptionForm({ ...redemptionForm, destination })}
            />
            <Button className="full" onClick={recordRedemption}>
              Simpan Pencairan Simulasi
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (screen === "reports") {
    const reports =
      role === "admin"
        ? investment.reports
        : investment.reports.filter((report) => report.published);
    const totalFees = investment.redemptions.reduce((sum, redemption) => sum + redemption.fee, 0);
    const usedInstruments = Array.from(
      new Set(investment.executions.map((execution) => execution.instrument)),
    );
    return (
      <div className="invest-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setScreen("dashboard")} />
          <div>
            <h2>Laporan RukunInvest</h2>
            <p>Transparansi tanpa data rekening sensitif</p>
          </div>
        </div>
        <div className="report-invest-summary">
          <p>
            <span>Disetujui</span>
            <strong>{rupiah(investment.approvedInvestment)}</strong>
          </p>
          <p>
            <span>Direalisasikan</span>
            <strong>{rupiah(investment.investedPrincipal)}</strong>
          </p>
          <p>
            <span>Nilai terkini</span>
            <strong>{rupiah(investment.currentInvestmentValue)}</strong>
          </p>
          <p>
            <span>Keuntungan/kerugian</span>
            <strong>{rupiah(investment.unrealizedReturn + investment.realizedReturn)}</strong>
          </p>
          <p>
            <span>Biaya tercatat</span>
            <strong>{rupiah(totalFees)}</strong>
          </p>
          <p>
            <span>Instrumen</span>
            <strong>{usedInstruments.join(", ") || "Belum ada"}</strong>
          </p>
        </div>
        {role === "admin" && (
          <Button
            className="full"
            onClick={() => {
              const report = {
                id: `${community.id}:report:${Date.now()}`,
                title: "Laporan RukunInvest Terbaru",
                period: "Juni 2025",
                published: true,
                publishedAt: Date.now(),
                createdAt: Date.now(),
              };
              audited(
                { ...investment, reports: [report, ...investment.reports] },
                "Laporan investasi dipublikasikan",
                report.title,
              );
              investmentPublished(
                community.id,
                report.title,
                "Laporan investasi terbaru tersedia untuk anggota.",
                report.id,
              );
              notify("Laporan dipublikasikan untuk anggota");
            }}
          >
            <Icon name="plus" size={17} /> Buat & Publikasikan Laporan
          </Button>
        )}
        {reports.map((report) => (
          <div className="investment-record" key={report.id}>
            <span>
              <Icon name="file" />
            </span>
            <div>
              <strong>{report.title}</strong>
              <small>{report.period}</small>
              <p>{report.published ? "Dipublikasikan" : "Draft"}</p>
            </div>
          </div>
        ))}
        {!reports.length && (
          <div className="community-empty">
            <strong>Belum ada laporan terpublikasi</strong>
            <p>Anggota hanya dapat melihat laporan yang sudah dipublikasikan.</p>
          </div>
        )}
        <SectionHead title="Riwayat Musyawarah" />
        {investment.decisions.map((decision) => (
          <div className="investment-record" key={decision.proposalId}>
            <span>
              <Icon name="users" />
            </span>
            <div>
              <strong>{decision.summary}</strong>
              <small>
                {decision.agree} setuju · {decision.disagree} tidak setuju · {decision.abstain}{" "}
                abstain
              </small>
              <p>{new Date(decision.decidedAt).toLocaleDateString("id-ID")}</p>
            </div>
          </div>
        ))}
        <SectionHead title="Riwayat Realisasi" />
        {investment.executions.map((execution) => (
          <div className="investment-record" key={execution.id}>
            <span>
              <Icon name="check" />
            </span>
            <div>
              <strong>{execution.instrument}</strong>
              <small>
                {execution.transactionDate} · {execution.provider}
              </small>
              <p>{rupiah(execution.amount)} · bukti tersedia</p>
            </div>
          </div>
        ))}
        <SectionHead title="Riwayat Pencairan" />
        {investment.redemptions.length ? (
          investment.redemptions.map((redemption) => (
            <div className="investment-record" key={redemption.id}>
              <span>
                <Icon name="wallet" />
              </span>
              <div>
                <strong>{redemption.reason}</strong>
                <small>
                  {redemption.date} · biaya {rupiah(redemption.fee)}
                </small>
                <p>
                  Hasil {rupiah(redemption.proceeds)} untuk {redemption.destination}
                </p>
              </div>
            </div>
          ))
        ) : (
          <p className="detail-intro">Belum ada pencairan tercatat.</p>
        )}
      </div>
    );
  }

  if (screen === "audit") {
    return (
      <div className="invest-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setScreen("dashboard")} />
          <div>
            <h2>Audit Trail RukunInvest</h2>
            <p>Riwayat tindakan tidak dapat dihapus dari UI</p>
          </div>
        </div>
        {investment.audit.map((item) => (
          <div className="audit-invest-row" key={item.id}>
            <span>
              <Icon name="check" />
            </span>
            <div>
              <strong>{item.action}</strong>
              <p>{item.detail}</p>
              <small>
                {item.actor} · {new Date(item.createdAt).toLocaleString("id-ID")}
              </small>
            </div>
          </div>
        ))}
        <div className="local-simulation-note">
          Audit prototype tersimpan lokal. Produksi memerlukan audit trail server yang append-only
          dan tidak dapat dimodifikasi bebas oleh klien.
        </div>
      </div>
    );
  }

  if (screen === "instrument") {
    return (
      <div className="invest-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setScreen("dashboard")} />
          <div>
            <h2>{selectedInstrument.name}</h2>
            <p>Detail edukasi instrumen</p>
          </div>
        </div>
        <div className="instrument-detail-hero">
          <span>RUKUNSCORE SIMULASI</span>
          <strong>{selectedInstrument.score}/100</strong>
          <p>{selectedInstrument.risk}</p>
        </div>
        <div className="education-definition">
          <strong>Pengertian</strong>
          <p>{selectedInstrument.description}</p>
          <strong>Cara kerja</strong>
          <p>
            Dana ditempatkan melalui penyedia yang sesuai ketentuan produk. Nilai dan pencairan
            mengikuti dokumen resmi, bukan angka yang ditentukan RUKUNIN.
          </p>
        </div>
        <div className="education-graph" aria-label="Ilustrasi fluktuasi, bukan data pasar aktual">
          {[42, 55, 48, 68, 61, 76, 72].map((height, index) => (
            <i key={index} style={{ height: `${height}%` }} />
          ))}
        </div>
        <small className="simulation-label">
          ILUSTRASI KARAKTERISTIK — BUKAN HARGA ATAU IMBAL HASIL AKTUAL
        </small>
        <div className="instrument-facts">
          <p>
            <span>Penyedia/Penerbit</span>
            <strong>{selectedInstrument.provider}</strong>
          </p>
          <p>
            <span>Jangka waktu</span>
            <strong>{selectedInstrument.term}</strong>
          </p>
          <p>
            <span>Likuiditas</span>
            <strong>{selectedInstrument.liquidity}</strong>
          </p>
          <p>
            <span>Biaya</span>
            <strong>{selectedInstrument.fee}</strong>
          </p>
        </div>
        <SectionHead title="Kelebihan" />
        <ul className="education-list">
          {selectedInstrument.advantages.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <SectionHead title="Kekurangan dan risiko" />
        <ul className="education-list warning">
          {selectedInstrument.disadvantages.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <SectionHead title="Hal yang perlu diperhatikan komunitas" />
        <ul className="education-list">
          {selectedInstrument.characteristics.map((item) => (
            <li key={item}>{item}</li>
          ))}
          <li>
            Potensi keuntungan dan kerugian mengikuti kondisi produk; keuntungan tidak dijamin.
          </li>
        </ul>
        <div className="disclaimer">
          <Icon name="shield" />
          <p>Materi ini bersifat edukasi. Tidak tersedia tombol pembelian atau penjualan nyata.</p>
        </div>
        <Button className="full" onClick={() => setScreen("score")}>
          Lihat Analisis RukunScore
        </Button>
      </div>
    );
  }

  if (screen === "score") {
    const criterionKeys = ["risk", "liquidity", "transparency", "cost", "term", "purpose"];
    const weighted = scoreWeights.reduce(
      (sum, [, weight], index) =>
        sum + selectedInstrument.criteria[criterionKeys[index]] * (weight / 100),
      0,
    );
    return (
      <div className="invest-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setScreen("dashboard")} />
          <div>
            <h2>Analisis RukunScore</h2>
            <p>{selectedInstrument.name}</p>
          </div>
        </div>
        <div className="score-analysis-hero">
          <div className="score-ring large">
            <strong>{Math.round(weighted)}</strong>
            <span>/100</span>
          </div>
          <div>
            <span>SKOR SIMULASI</span>
            <h3>
              {weighted >= 80
                ? "Sesuai untuk komunitas"
                : weighted >= 70
                  ? "Perlu kajian"
                  : "Risiko tinggi"}
            </h3>
            <p>Risiko {selectedInstrument.risk}</p>
          </div>
        </div>
        <SectionHead title="Breakdown dan bobot" />
        <div className="score-breakdown">
          {scoreWeights.map(([label, weight], index) => {
            const value = selectedInstrument.criteria[criterionKeys[index]];
            return (
              <div key={label}>
                <p>
                  <strong>{label}</strong>
                  <span>
                    {value}/100 · bobot {weight}%
                  </span>
                </p>
                <Progress value={value} color={value >= 80 ? "green" : "yellow"} />
                <small>Kontribusi: {((value * weight) / 100).toFixed(1)} poin</small>
              </div>
            );
          })}
        </div>
        <div className="calc-result">
          <span>Rata-rata tertimbang</span>
          <strong>
            {scoreWeights
              .map(
                ([label, weight], index) =>
                  `${selectedInstrument.criteria[criterionKeys[index]]}×${weight}%`,
              )
              .join(" + ")}{" "}
            = {weighted.toFixed(1)}
          </strong>
        </div>
        <div className="disclaimer">
          <Icon name="shield" />
          <p>
            RukunScore adalah alat evaluasi internal berbasis data ilustrasi, bukan penjamin
            keuntungan atau rekomendasi investasi personal.
          </p>
        </div>
        <div className="local-simulation-note">
          Penilaian berlabel SIMULASI dan belum lengkap sampai data produk, dokumen legal, biaya,
          serta penyedia diverifikasi.
        </div>
        <Button className="full" onClick={() => setScreen("compare")}>
          Bandingkan Instrumen
        </Button>
      </div>
    );
  }

  if (screen === "compare") {
    const compared = investmentInstruments.filter((item) => comparisonIds.includes(item.id));
    return (
      <div className="invest-subpage">
        <div className="inline-page-head">
          <Back onClick={() => setScreen("dashboard")} />
          <div>
            <h2>Bandingkan Instrumen</h2>
            <p>Pilih maksimal tiga instrumen</p>
          </div>
        </div>
        <div className="compare-selector">
          {investmentInstruments.map((item) => {
            const selected = comparisonIds.includes(item.id);
            return (
              <button
                key={item.id}
                className={selected ? "selected" : ""}
                onClick={() => {
                  if (selected) setComparisonIds(comparisonIds.filter((id) => id !== item.id));
                  else if (comparisonIds.length < 3) setComparisonIds([...comparisonIds, item.id]);
                  else notify("Maksimal tiga instrumen dapat dibandingkan");
                }}
              >
                <span>{selected ? <Icon name="check" size={14} /> : comparisonIds.length + 1}</span>
                {item.name}
              </button>
            );
          })}
        </div>
        {compared.length ? (
          <div className="comparison-table">
            <div className="comparison-row head">
              <span>Instrumen</span>
              <span>Skor</span>
              <span>Risiko</span>
            </div>
            {compared.map((item) => (
              <div className="comparison-row" key={item.id}>
                <strong>{item.name}</strong>
                <b>{item.score}</b>
                <span>{item.risk}</span>
                <small>Likuiditas: {item.liquidity}</small>
                <small>Jangka waktu: {item.term}</small>
                <small>Biaya: {item.fee}</small>
              </div>
            ))}
          </div>
        ) : (
          <div className="community-empty">
            <strong>Pilih instrumen</strong>
            <p>Minimal satu instrumen diperlukan.</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="invest-header">
        <div>
          <span className="invest-logo">
            <Icon name="chart" />
          </span>
          <div>
            <span>RUKUNINVEST</span>
            <h2>{role === "admin" ? "Dashboard Pengelolaan" : "Laporan Komunitas"}</h2>
          </div>
        </div>
        <span className={`role-chip ${role}`}>{role === "admin" ? "PENGURUS" : "LIHAT SAJA"}</span>
      </div>
      {role === "member" && (
        <div className="readonly-banner prominent">
          <Icon name="eye" />
          <div>
            <strong>Akses informasi terpublikasi</strong>
            <span>Anda dapat melihat laporan tanpa mengubah atau melakukan transaksi.</span>
          </div>
        </div>
      )}
      <div className="fund-card">
        <div>
          <span>Dana terpantau · tanpa double counting</span>
          <strong>{rupiah(investment.cashBalance + investment.currentInvestmentValue)}</strong>
        </div>
        <div className="fund-row">
          <p>
            <span>Kas aktual</span>
            <strong>{rupiah(investment.cashBalance)}</strong>
          </p>
          <p>
            <span>Investasi aktual</span>
            <strong>{rupiah(investment.currentInvestmentValue)}</strong>
          </p>
          <p>
            <span>Baru direncanakan</span>
            <strong>{rupiah(investment.proposedInvestment)}</strong>
          </p>
        </div>
      </div>
      <MascotGuide
        title="Investasi diputuskan bersama"
        text="Pelajari instrumen, cek surplus, lalu gunakan proposal dan musyawarah sebelum realisasi."
      />
      {role === "admin" && (
        <div className="potential-card">
          <div>
            <span>Surplus kas potensial</span>
            <h3>{rupiah(investment.potentialSurplus)}</h3>
            <small>{investment.surplusStatus} · cadangan diatur oleh Pengurus</small>
          </div>
          <button onClick={() => setScreen("surplus")}>Kelola Surplus</button>
        </div>
      )}
      <div className="invest-workflow-grid">
        {role === "admin" && (
          <button onClick={() => setScreen("surplus")}>
            <Icon name="wallet" />
            <span>
              <strong>Surplus Management</strong>
              <small>Hitung kas potensial</small>
            </span>
          </button>
        )}
        <button onClick={() => setScreen("proposals")}>
          <Icon name="file" />
          <span>
            <strong>Proposal Investasi</strong>
            <small>{investment.proposals.length} proposal tercatat</small>
          </span>
        </button>
        <button onClick={() => setScreen("monitoring")}>
          <Icon name="activity" />
          <span>
            <strong>Monitoring Investasi</strong>
            <small>Nilai dan realisasi simulasi</small>
          </span>
        </button>
        <button onClick={() => setScreen("reports")}>
          <Icon name="chart" />
          <span>
            <strong>Laporan RukunInvest</strong>
            <small>
              {investment.reports.filter((report) => report.published).length} laporan terpublikasi
            </small>
          </span>
        </button>
        {role === "admin" && (
          <button onClick={() => setScreen("audit")}>
            <Icon name="shield" />
            <span>
              <strong>Audit Trail</strong>
              <small>{investment.audit.length} aktivitas</small>
            </span>
          </button>
        )}
      </div>
      <SectionHead
        title="Proposal & rencana"
        action={role === "admin" ? "Pengurus" : "Terpublikasi"}
      />
      {investment.proposals.slice(0, 1).map((proposal) => (
        <button
          className="plan-card interactive"
          key={proposal.id}
          onClick={() => {
            setSelectedProposalId(proposal.id);
            setScreen("proposal-detail");
          }}
        >
          <div className="plan-top">
            <span className="plan-icon">
              <Icon name="chart" />
            </span>
            <div>
              <span>
                {investmentInstruments.find((item) => item.id === proposal.instrumentId)?.name}
              </span>
              <h3>{proposal.name}</h3>
            </div>
            <span className="status approved">{proposal.status}</span>
          </div>
          <div className="plan-stats">
            <p>
              <span>Nominal</span>
              <strong>{rupiah(proposal.amount)}</strong>
            </p>
            <p>
              <span>Jangka waktu</span>
              <strong>{proposal.term}</strong>
            </p>
            <p>
              <span>Status aset</span>
              <strong>
                {investment.executions.some((item) => item.proposalId === proposal.id)
                  ? "Direalisasikan"
                  : "Belum aktual"}
              </strong>
            </p>
          </div>
        </button>
      ))}
      {role === "admin" && (
        <Button className="full" onClick={() => setScreen("proposal-form")}>
          <Icon name="plus" size={17} /> Buat Proposal Investasi
        </Button>
      )}
      <SectionHead title="Pilihan Instrumen Investasi" action="Edukasi, bukan transaksi" />
      <div className="instrument-grid">
        {investmentInstruments.map((instrument) => (
          <article className="instrument-card" key={instrument.id}>
            <div>
              <span>{instrument.risk}</span>
              <b>{instrument.score}</b>
            </div>
            <h3>{instrument.name}</h3>
            <p>
              {instrument.term} · {instrument.liquidity}
            </p>
            <button onClick={() => openInstrument(instrument)}>Lihat Detail</button>
          </article>
        ))}
      </div>
      <button
        className="score-card"
        onClick={() => {
          setSelectedInstrument(investmentInstruments[2]);
          setScreen("score");
        }}
      >
        <div className="score-ring">
          <strong>82</strong>
          <span>/100</span>
        </div>
        <div>
          <span>RUKUNSCORE</span>
          <h3>Sesuai untuk komunitas</h3>
          <p>Risiko rendah · Likuiditas baik · Biaya wajar</p>
        </div>
        <Icon name="chevron" />
      </button>
      <Button
        variant="outline"
        className="full compare-launch"
        onClick={() => setScreen("compare")}
      >
        Bandingkan Instrumen
      </Button>
      <SectionHead title="Musyawarah & keputusan" />
      {investment.decisions.slice(0, 1).map((decision) => (
        <button
          className="decision interactive"
          key={decision.proposalId}
          onClick={() => {
            setSelectedProposalId(decision.proposalId);
            setScreen("meeting");
          }}
        >
          <span>
            <Icon name="check" />
          </span>
          <div>
            <strong>Keputusan musyawarah tercatat</strong>
            <p>
              {decision.agree} setuju · {decision.disagree} tidak setuju · {decision.abstain}{" "}
              abstain
            </p>
            <small>
              {new Date(decision.decidedAt).toLocaleDateString("id-ID")} · {decision.recordedBy}
            </small>
          </div>
        </button>
      ))}
      <SectionHead title="Ringkasan nilai investasi" action="Simulasi" />
      <div className="simulation">
        <div>
          <p>
            <span>Pokok investasi</span>
            <strong>{rupiah(investment.investedPrincipal)}</strong>
          </p>
          <p>
            <span>Nilai saat ini</span>
            <strong>{rupiah(investment.currentInvestmentValue)}</strong>
          </p>
        </div>
        <span>
          Selisih belum direalisasikan {rupiah(investment.unrealizedReturn)} · bukan imbal hasil
          pasar aktual
        </span>
      </div>
      <div className="disclaimer">
        <Icon name="shield" />
        <p>
          RUKUNIN bukan perusahaan investasi, manajer investasi, broker, atau tempat penitipan dana.
          RukunScore merupakan alat bantu evaluasi internal komunitas, bukan rekomendasi investasi,
          penilaian resmi regulator, atau jaminan keuntungan.
        </p>
      </div>
      {role === "admin" && (
        <button className="activity-log" onClick={() => setScreen("audit")}>
          <Icon name="file" />
          <span>
            <strong>Riwayat aktivitas & laporan</strong>
            <small>12 aktivitas tercatat</small>
          </span>
          <Icon name="chevron" />
        </button>
      )}
    </>
  );
}

function Meeting({
  notify,
  community,
}: {
  notify: (s: string) => void;
  community: CommunityMembership;
}) {
  return (
    <>
      <div className="meeting-detail">
        <span className="live-pill">SELASA · 24 JUNI 2025</span>
        <h2>{community.meetingTitle}</h2>
        <p>
          <Icon name="clock" size={17} /> 19.30–21.00 WIB
        </p>
        <p>
          <Icon name="video" size={17} /> {community.meetingRoomName}
        </p>
      </div>
      <div className="participant-stack">
        <div>
          <span>SA</span>
          <span>BS</span>
          <span>DL</span>
          <span>+39</span>
        </div>
        <p>
          <strong>42 warga</strong> akan hadir
        </p>
      </div>
      <SectionHead title="Agenda pertemuan" />
      {[
        "Evaluasi laporan kas bulan Mei",
        "Persiapan kegiatan HUT RI",
        "Persetujuan rencana RukunInvest",
        "Tanya jawab warga",
      ].map((x, i) => (
        <div className="agenda-row" key={x}>
          <span>{i + 1}</span>
          <p>{x}</p>
          <small>{[15, 25, 30, 20][i]} mnt</small>
        </div>
      ))}
      <div className="meeting-doc">
        <Icon name="file" />
        <div>
          <strong>Bahan musyawarah Juni.pdf</strong>
          <small>PDF · 2,4 MB</small>
        </div>
        <button onClick={() => notify("Dokumen dibuka")}>Buka</button>
      </div>
      <button className="reminder" onClick={() => notify("Pengingat aktif")}>
        <Icon name="bell" />
        <span>
          <strong>Ingatkan saya</strong>
          <small>30 menit sebelum dimulai</small>
        </span>
        <span className="toggle on">
          <i />
        </span>
      </button>
    </>
  );
}

type SocialScreen =
  | "dashboard"
  | "apply"
  | "status"
  | "contribution"
  | "report"
  | "requests"
  | "review"
  | "approval"
  | "disbursement"
  | "audit"
  | "assisted"
  | "info";

function RukunPeduli({
  role,
  social,
  setSocial,
  notify,
  requestSensitive,
  community,
}: {
  role: Role;
  social: SocialState;
  setSocial: (v: SocialState) => void;
  notify: (s: string) => void;
  requestSensitive: (title: string, detail: string, action: () => void) => void;
  community: CommunityMembership;
}) {
  const [screen, setScreen] = useState<SocialScreen>("dashboard");
  const [formStep, setFormStep] = useState(1);
  const [category, setCategory] = useState("Kesehatan");
  const [contribution, setContribution] = useState(100_000);
  const balance = socialBalance(social, community.finance.socialBalance);
  const aidRecorded = social.phase === "disbursed" || social.phase === "received";
  const totalAid = 750_000 + (aidRecorded ? 500_000 : 0);

  function open(next: SocialScreen) {
    setScreen(next);
    const container = document.querySelector(".detail-content");
    if (container) container.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (screen === "apply") {
    return (
      <SocialApplication
        step={formStep}
        setStep={setFormStep}
        category={category}
        setCategory={setCategory}
        back={() => (formStep > 1 ? setFormStep(formStep - 1) : open("dashboard"))}
        submit={() => {
          setSocial({ ...social, memberSubmitted: true });
          notify("Permohonan berhasil dikirim");
          open("status");
        }}
      />
    );
  }

  if (screen === "status") {
    return (
      <SocialStatus
        submitted={social.memberSubmitted}
        phase={social.memberSubmitted ? "verification" : social.phase}
        back={() => open("dashboard")}
        contact={() => notify(`Menghubungkan ke pengurus ${community.name}`)}
      />
    );
  }

  if (screen === "contribution") {
    return (
      <SocialContribution
        amount={contribution}
        setAmount={setContribution}
        back={() => open("dashboard")}
        socialFundName={community.socialFundName}
        submit={() => {
          setSocial({
            ...social,
            extraContribution: social.extraContribution + contribution,
          });
          notify("Kontribusi dicatat, menunggu verifikasi Bendahara");
          open("dashboard");
        }}
      />
    );
  }

  if (screen === "report") {
    return (
      <SocialReport
        balance={balance}
        totalContribution={1_200_000 + social.extraContribution}
        totalAid={totalAid}
        aidRecorded={aidRecorded}
        back={() => open("dashboard")}
        notify={notify}
      />
    );
  }

  if (screen === "requests") {
    return (
      <SocialRequests
        phase={social.phase}
        back={() => open("dashboard")}
        openReview={() => open("review")}
        notify={notify}
      />
    );
  }

  if (screen === "review") {
    return (
      <SocialReview
        phase={social.phase}
        back={() => open("requests")}
        requestInfo={() => notify("Permintaan informasi tambahan dikirim")}
        verify={() => {
          if (social.phase === "verification") {
            setSocial({ ...social, phase: "approval" });
            notify("Pengajuan diverifikasi oleh Admin");
          } else {
            notify("Verifikasi Admin sudah tercatat");
          }
          open("approval");
        }}
      />
    );
  }

  if (screen === "approval") {
    return (
      <SocialApproval
        phase={social.phase}
        back={() => open("dashboard")}
        verifyFirst={() => open("review")}
        approve={() => {
          requestSensitive(
            "Setujui bantuan sosial",
            "Masukkan PIN Ketua sebelum keputusan final dicatat.",
            () => {
              setSocial({ ...social, phase: "disbursement" });
              notify("Bantuan disetujui oleh Ketua");
              open("disbursement");
            },
          );
        }}
        next={() => open("disbursement")}
      />
    );
  }

  if (screen === "disbursement") {
    return (
      <SocialDisbursement
        phase={social.phase}
        balance={balance}
        back={() => open("dashboard")}
        goReview={() => open("review")}
        goApproval={() => open("approval")}
        record={() => {
          requestSensitive(
            "Konfirmasi penyaluran dana",
            "Autentikasi ulang diperlukan sebelum saldo dana sosial dikurangi.",
            () => {
              setSocial({ ...social, phase: "disbursed" });
              notify("Penyaluran selesai dicatat oleh Bendahara");
            },
          );
        }}
        receive={() => {
          setSocial({ ...social, phase: "received" });
          notify("Penerimaan bantuan terkonfirmasi");
          open("audit");
        }}
      />
    );
  }

  if (screen === "audit") {
    return (
      <SocialAudit
        phase={social.phase}
        back={() => open("dashboard")}
        exportReport={() => notify("Laporan audit sedang disiapkan")}
      />
    );
  }

  if (screen === "assisted") {
    return (
      <SocialAssisted
        back={() => open("dashboard")}
        continueFlow={() => {
          notify("Pengajuan pendamping tersimpan");
          open("review");
        }}
      />
    );
  }

  if (screen === "info") {
    return <SocialInfo back={() => open("dashboard")} />;
  }

  return (
    <div className="peduli-module">
      <div className="peduli-brand">
        <span>
          <Icon name="heart" size={24} />
        </span>
        <div>
          <small>{community.shortName}</small>
          <h2>RukunPeduli</h2>
          <p>Dana Sosial dan Bantuan Darurat Komunitas</p>
        </div>
        <span className={`role-chip ${role}`}>{role === "admin" ? "PENGURUS" : "ANGGOTA"}</span>
      </div>

      <section className="peduli-balance">
        <div>
          <span>Saldo dana sosial tersedia</span>
          <h2>{rupiah(balance)}</h2>
          <small>Dana terpisah dari kas, arisan, dan RukunInvest</small>
        </div>
        <span className="heart-seal">
          <Icon name="heart" size={28} />
        </span>
        <div className="peduli-metrics">
          <p>
            <span>Kontribusi Juni</span>
            <strong>{rupiah(1_200_000 + social.extraContribution)}</strong>
          </p>
          <p>
            <span>Telah disalurkan</span>
            <strong>{rupiah(totalAid)}</strong>
          </p>
          <p>
            <span>Sedang diproses</span>
            <strong>{aidRecorded ? "1 bantuan" : "2 bantuan"}</strong>
          </p>
        </div>
      </section>

      {role === "member" ? (
        <>
          <div className="peduli-primary-actions">
            <Button onClick={() => open("apply")}>
              <Icon name="file" size={18} /> Ajukan Bantuan
            </Button>
            <Button variant="outline" onClick={() => open("contribution")}>
              <Icon name="heart" size={18} /> Kontribusi Sosial
            </Button>
          </div>
          <button
            className="assisted-callout"
            onClick={() => notify("Permintaan bantuan pengurus dikirim")}
          >
            <span>
              <Icon name="users" />
            </span>
            <div>
              <strong>Butuh bantuan mengajukan?</strong>
              <small>Pengurus dapat membantu lansia atau warga tanpa smartphone.</small>
            </div>
            <Icon name="chevron" />
          </button>
          {social.memberSubmitted && (
            <button className="peduli-own-status" onClick={() => open("status")}>
              <div>
                <span>PERMOHONAN ANDA</span>
                <strong>RP-2506-019 · Menunggu verifikasi</strong>
              </div>
              <Icon name="chevron" />
            </button>
          )}
          <SectionHead title="Kegiatan bantuan" />
          <div className="peduli-activity-card">
            <span className="verified-mark">
              <Icon name="check" size={15} />
            </span>
            <div>
              <span>BANTUAN KESEHATAN WARGA</span>
              <strong>Rp500.000</strong>
              <small>12 Juni 2025 · Terverifikasi oleh Pengurus</small>
            </div>
            <span className="status approved">Disalurkan</span>
          </div>
          <button className="peduli-menu-row" onClick={() => open("report")}>
            <span>
              <Icon name="chart" />
            </span>
            <div>
              <strong>Laporan transparansi sosial</strong>
              <small>Ringkasan dana tanpa data pribadi penerima</small>
            </div>
            <Icon name="chevron" />
          </button>
        </>
      ) : (
        <>
          <div className="urgent-banner">
            <Icon name="bell" />
            <div>
              <strong>1 pengajuan darurat perlu perhatian</strong>
              <small>Kesehatan lansia · Menunggu verifikasi</small>
            </div>
            <button onClick={() => open("review")}>Tinjau</button>
          </div>
          <div className="peduli-admin-stats">
            <div>
              <span>Menunggu periksa</span>
              <strong>{aidRecorded ? 1 : 2}</strong>
            </div>
            <div>
              <span>Belum disalurkan</span>
              <strong>{social.phase === "disbursement" ? 1 : 0}</strong>
            </div>
            <div>
              <span>Total bantuan</span>
              <strong>{rupiah(totalAid)}</strong>
            </div>
          </div>
          <SectionHead title="Pengelolaan dana sosial" />
          <div className="peduli-admin-menu">
            <SocialMenu
              icon="file"
              title="Daftar Pengajuan"
              meta="2 pengajuan aktif"
              onClick={() => open("requests")}
            />
            <SocialMenu
              icon="shield"
              title="Verifikasi Bantuan"
              meta="Periksa dokumen & konflik"
              onClick={() => open("review")}
            />
            <SocialMenu
              icon="check"
              title="Persetujuan Bantuan"
              meta="Otorisasi dua pihak"
              onClick={() => open("approval")}
            />
            <SocialMenu
              icon="wallet"
              title="Penyaluran Dana"
              meta="Bendahara & bukti terima"
              onClick={() => open("disbursement")}
            />
            <SocialMenu
              icon="users"
              title="Ajukan untuk Warga"
              meta="Lansia / tanpa rekening"
              onClick={() => open("assisted")}
            />
            <SocialMenu
              icon="activity"
              title="Audit Trail & Laporan"
              meta="Jejak tindakan pengurus"
              onClick={() => open("audit")}
            />
          </div>
        </>
      )}

      <button className="peduli-transparency" onClick={() => open("info")}>
        <Icon name="shield" />
        <div>
          <strong>Transparansi bertingkat & privasi</strong>
          <small>Informasi keuangan terbuka tanpa membagikan data sensitif.</small>
        </div>
        <Icon name="chevron" />
      </button>
      <p className="peduli-tagline">Dari Warga, untuk Warga.</p>
    </div>
  );
}

function SocialSubhead({
  title,
  subtitle,
  back,
}: {
  title: string;
  subtitle: string;
  back: () => void;
}) {
  return (
    <div className="social-subhead">
      <Back onClick={back} />
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}

function SocialMenu({
  icon,
  title,
  meta,
  onClick,
}: {
  icon: string;
  title: string;
  meta: string;
  onClick: () => void;
}) {
  return (
    <button className="peduli-menu-row" onClick={onClick}>
      <span>
        <Icon name={icon} />
      </span>
      <div>
        <strong>{title}</strong>
        <small>{meta}</small>
      </div>
      <Icon name="chevron" />
    </button>
  );
}

function SocialApplication({
  step,
  setStep,
  category,
  setCategory,
  back,
  submit,
}: {
  step: number;
  setStep: (v: number) => void;
  category: string;
  setCategory: (v: string) => void;
  back: () => void;
  submit: () => void;
}) {
  const categories = ["Kesehatan", "Musibah", "Kebutuhan pokok", "Bantuan lansia", "Lainnya"];
  return (
    <div className="social-page">
      <SocialSubhead title="Ajukan Bantuan" subtitle={`Tahap ${step} dari 4`} back={back} />
      <div className="form-progress">
        {[1, 2, 3, 4].map((item) => (
          <span key={item} className={item <= step ? "active" : ""} />
        ))}
      </div>
      {step === 1 && (
        <>
          <div className="form-intro">
            <span>
              <Icon name="heart" />
            </span>
            <div>
              <h3>Apa kebutuhan bantuan?</h3>
              <p>
                Pilih kategori yang paling sesuai. Bantuan bersifat sosial dan tidak perlu
                dikembalikan.
              </p>
            </div>
          </div>
          <div className="category-grid">
            {categories.map((item) => (
              <button
                key={item}
                className={category === item ? "selected" : ""}
                onClick={() => setCategory(item)}
              >
                <Icon
                  name={item === "Kesehatan" ? "heart" : item === "Musibah" ? "shield" : "users"}
                />
                <span>{item}</span>
                {category === item && <Icon name="check" size={15} />}
              </button>
            ))}
          </div>
        </>
      )}
      {step === 2 && (
        <>
          <div className="form-section-title">
            <h3>Informasi pengajuan</h3>
            <p>Isi seperlunya agar pengurus dapat memahami kebutuhan Anda.</p>
          </div>
          <Field label="Nama pemohon" placeholder="Dewi Lestari" />
          <Field label="Nama penerima (jika berbeda)" placeholder="Nama penerima bantuan" />
          <label className="field">
            <span>Hubungan dengan penerima</span>
            <select defaultValue="Diri sendiri">
              <option>Diri sendiri</option>
              <option>Orang tua</option>
              <option>Keluarga</option>
              <option>Pendamping</option>
            </select>
          </label>
          <Field label="Nominal kebutuhan" placeholder="Rp500.000" />
          <label className="social-textarea">
            <span>Penjelasan singkat</span>
            <textarea defaultValue="Membutuhkan bantuan untuk kebutuhan pengobatan mendesak." />
          </label>
          <label className="field">
            <span>Tingkat urgensi</span>
            <select defaultValue="Mendesak">
              <option>Normal</option>
              <option>Mendesak</option>
              <option>Darurat</option>
            </select>
          </label>
        </>
      )}
      {step === 3 && (
        <>
          <div className="form-section-title">
            <h3>Dokumen pendukung</h3>
            <p>
              Unggah hanya dokumen yang relevan. Informasi ini hanya dapat dilihat pengurus
              berwenang.
            </p>
          </div>
          <label className="upload">
            <Icon name="plus" />
            <span>
              Tambah bukti kebutuhan <small>Opsional · JPG, PNG, atau PDF</small>
            </span>
          </label>
          <label className="social-textarea">
            <span>Catatan tambahan (opsional)</span>
            <textarea placeholder="Informasi lain yang perlu diketahui pengurus" />
          </label>
          <label className="consent-check">
            <input type="checkbox" defaultChecked />
            <span>
              Saya memahami data hanya diproses untuk verifikasi bantuan sesuai pemberitahuan
              privasi.
            </span>
          </label>
          <div className="privacy-note">
            <Icon name="lock" />
            <p>Diagnosis dan dokumen pribadi tidak ditampilkan dalam laporan publik anggota.</p>
          </div>
        </>
      )}
      {step === 4 && (
        <>
          <div className="form-section-title">
            <h3>Periksa kembali</h3>
            <p>Pastikan informasi berikut sudah sesuai sebelum dikirim.</p>
          </div>
          <div className="application-summary">
            <p>
              <span>Kategori</span>
              <strong>{category}</strong>
            </p>
            <p>
              <span>Pemohon</span>
              <strong>Dewi Lestari</strong>
            </p>
            <p>
              <span>Nominal</span>
              <strong>Rp500.000</strong>
            </p>
            <p>
              <span>Urgensi</span>
              <strong className="warning">Mendesak</strong>
            </p>
            <p>
              <span>Tanggal</span>
              <strong>24 Juni 2025</strong>
            </p>
          </div>
          <label className="consent-check">
            <input type="checkbox" defaultChecked />
            <span>Saya menyatakan informasi yang diberikan benar sesuai pengetahuan saya.</span>
          </label>
          <div className="form-warning">
            <Icon name="shield" />
            <span>
              Nominal yang diajukan tidak selalu disetujui penuh dan mengikuti SOP komunitas.
            </span>
          </div>
        </>
      )}
      <div className="form-footer">
        {step < 4 ? (
          <Button className="full" onClick={() => setStep(step + 1)}>
            Lanjutkan
          </Button>
        ) : (
          <Button className="full" onClick={submit}>
            <Icon name="send" size={18} /> Kirim Permohonan
          </Button>
        )}
      </div>
    </div>
  );
}

function SocialStatus({
  submitted,
  phase,
  back,
  contact,
}: {
  submitted: boolean;
  phase: SocialPhase;
  back: () => void;
  contact: () => void;
}) {
  const steps = [
    "Pengajuan dikirim",
    "Menunggu verifikasi",
    "Dalam pemeriksaan",
    "Menunggu persetujuan",
    "Disetujui",
    "Menunggu penyaluran",
    "Bantuan disalurkan",
    "Bantuan diterima",
  ];
  const activeIndex = submitted
    ? 1
    : phase === "verification"
      ? 2
      : phase === "approval"
        ? 3
        : phase === "disbursement"
          ? 5
          : phase === "disbursed"
            ? 6
            : 7;
  return (
    <div className="social-page">
      <SocialSubhead
        title="Status Permohonan"
        subtitle="Pantau proses secara transparan"
        back={back}
      />
      <div className="reference-card">
        <span>NOMOR REFERENSI</span>
        <strong>{submitted ? "RP-2506-019" : "RP-2506-014"}</strong>
        <small>{submitted ? "Kesehatan · Rp500.000" : "Kesehatan lansia · Rp500.000"}</small>
      </div>
      <div className="current-status">
        <span className="pulse-dot" />
        <div>
          <small>STATUS TERBARU</small>
          <strong>{steps[activeIndex]}</strong>
          <p>Diperbarui 24 Juni 2025, 10.14 WIB</p>
        </div>
      </div>
      <SectionHead title="Perjalanan permohonan" />
      <div className="status-timeline">
        {steps.map((item, index) => (
          <div key={item} className={index <= activeIndex ? "done" : ""}>
            <span>{index < activeIndex ? <Icon name="check" size={13} /> : index + 1}</span>
            <p>
              <strong>{item}</strong>
              {index <= activeIndex && (
                <small>{index === activeIndex ? "Status saat ini" : "Selesai"}</small>
              )}
            </p>
          </div>
        ))}
      </div>
      <div className="manager-note">
        <Icon name="chat" />
        <div>
          <strong>Catatan pengurus</strong>
          <p>
            Permohonan telah diterima. Pengurus akan menghubungi bila diperlukan informasi tambahan.
          </p>
        </div>
      </div>
      <Button variant="outline" className="full" onClick={contact}>
        <Icon name="chat" size={18} /> Hubungi Pengurus
      </Button>
    </div>
  );
}

function SocialContribution({
  amount,
  setAmount,
  back,
  submit,
  socialFundName,
}: {
  amount: number;
  setAmount: (v: number) => void;
  back: () => void;
  submit: () => void;
  socialFundName: string;
}) {
  return (
    <div className="social-page">
      <SocialSubhead title="Kontribusi Sosial" subtitle="Sukarela, tanpa imbal hasil" back={back} />
      <div className="contribution-hero">
        <Icon name="heart" size={30} />
        <h3>Dari Warga, untuk Warga.</h3>
        <p>
          Kontribusi disalurkan ke rekening dana sosial yang dikelola komunitas, bukan ke RUKUNIN.
        </p>
      </div>
      <SectionHead title="Pilih nominal" />
      <div className="amount-options">
        {[50_000, 100_000, 250_000, 500_000].map((item) => (
          <button
            key={item}
            className={amount === item ? "active" : ""}
            onClick={() => setAmount(item)}
          >
            {rupiah(item)}
          </button>
        ))}
      </div>
      <div className="community-account">
        <span>
          <Icon name="wallet" />
        </span>
        <div>
          <small>REKENING DANA SOSIAL KOMUNITAS</small>
          <strong>Bank Komunitas · 0123 456 789</strong>
          <p>a.n. {socialFundName}</p>
        </div>
      </div>
      <div className="simulation-label">SIMULASI — BUKAN PEMBAYARAN NYATA</div>
      <label className="upload compact">
        <Icon name="plus" />
        <span>Unggah bukti transfer simulasi</span>
      </label>
      <Button className="full" onClick={submit}>
        Catat Kontribusi {rupiah(amount)}
      </Button>
      <SectionHead title="Riwayat kontribusi pribadi" />
      <Transaction
        icon="heart"
        title="Kontribusi sosial"
        date="10 Juni · Terverifikasi"
        amount="+ Rp100.000"
        positive
      />
      <Transaction
        icon="heart"
        title="Kontribusi sosial"
        date="12 Mei · Terverifikasi"
        amount="+ Rp50.000"
        positive
      />
    </div>
  );
}

function SocialReport({
  balance,
  totalContribution,
  totalAid,
  aidRecorded,
  back,
  notify,
}: {
  balance: number;
  totalContribution: number;
  totalAid: number;
  aidRecorded: boolean;
  back: () => void;
  notify: (s: string) => void;
}) {
  return (
    <div className="social-page">
      <SocialSubhead
        title="Laporan Dana Sosial"
        subtitle="Transparansi keuangan tanpa data sensitif"
        back={back}
      />
      <div className="report-period">
        <div>
          <small>PERIODE LAPORAN</small>
          <strong>Juni 2025</strong>
        </div>
        <button onClick={() => notify("Pilihan periode dibuka")}>Ubah</button>
      </div>
      <div className="social-report-summary">
        <p>
          <span>Saldo awal</span>
          <strong>Rp4.050.000</strong>
        </p>
        <p>
          <span>Total kontribusi</span>
          <strong className="positive">+ {rupiah(totalContribution)}</strong>
        </p>
        <p>
          <span>Bantuan disalurkan</span>
          <strong>- {rupiah(totalAid)}</strong>
        </p>
        <p className="ending">
          <span>Saldo akhir</span>
          <strong>{rupiah(balance)}</strong>
        </p>
      </div>
      <div className="social-chart">
        <div>
          <strong>Penggunaan dana</strong>
          <span>Juni 2025</span>
        </div>
        <div className="social-bars">
          <span style={{ height: "38%" }}>
            <small>Kontribusi</small>
          </span>
          <span style={{ height: "24%" }}>
            <small>Bantuan</small>
          </span>
          <span style={{ height: "70%" }}>
            <small>Saldo</small>
          </span>
        </div>
      </div>
      <SectionHead title="Riwayat penyaluran agregat" />
      <div className="public-aid-row">
        <span>
          <Icon name="heart" />
        </span>
        <div>
          <strong>Bantuan kesehatan warga</strong>
          <small>12 Juni 2025 · Terverifikasi oleh Pengurus</small>
        </div>
        <strong>Rp500.000</strong>
      </div>
      <div className="approval-history">
        <strong>Riwayat persetujuan</strong>
        <p>
          <Icon name="check" size={14} /> Diverifikasi Admin · 11 Juni, 14.10
        </p>
        <p>
          <Icon name="check" size={14} /> Disetujui Ketua · 11 Juni, 19.22
        </p>
        <p>
          <Icon name="check" size={14} /> Dicatat Bendahara · 12 Juni, 09.05
        </p>
      </div>
      {aidRecorded && (
        <div className="public-aid-row">
          <span>
            <Icon name="users" />
          </span>
          <div>
            <strong>Bantuan kesehatan lansia</strong>
            <small>24 Juni 2025 · Terverifikasi oleh Pengurus</small>
          </div>
          <strong>Rp500.000</strong>
        </div>
      )}
      <div className="privacy-note">
        <Icon name="lock" />
        <p>
          Laporan publik tidak memuat diagnosis, dokumen medis, alamat detail, atau identitas
          pribadi penerima.
        </p>
      </div>
      <Button
        variant="outline"
        className="full"
        onClick={() => notify("Laporan publik sedang disiapkan")}
      >
        <Icon name="file" size={18} /> Unduh Ringkasan
      </Button>
    </div>
  );
}

function SocialRequests({
  phase,
  back,
  openReview,
  notify,
}: {
  phase: SocialPhase;
  back: () => void;
  openReview: () => void;
  notify: (s: string) => void;
}) {
  return (
    <div className="social-page">
      <SocialSubhead title="Daftar Pengajuan" subtitle="2 permohonan aktif" back={back} />
      <div className="request-filters">
        <button className="active" onClick={() => notify("Menampilkan semua pengajuan")}>
          Semua
        </button>
        <button onClick={() => notify("Filter darurat aktif")}>Darurat</button>
        <button onClick={() => notify("Filter pemeriksaan aktif")}>Pemeriksaan</button>
      </div>
      <button className="request-card urgent" onClick={openReview}>
        <div className="request-card-top">
          <span>RP-2506-014</span>
          <span>DARURAT</span>
        </div>
        <h3>Kesehatan lansia</h3>
        <p>Warga lanjut usia tanpa rekening</p>
        <div>
          <strong>Rp500.000</strong>
          <span>{phase === "verification" ? "Menunggu verifikasi" : "Proses " + phase}</span>
        </div>
        <small>24 Juni 2025 · Didampingi pengurus</small>
      </button>
      <button className="request-card" onClick={() => notify("Detail RP-2506-015 dibuka")}>
        <div className="request-card-top">
          <span>RP-2506-015</span>
          <span>NORMAL</span>
        </div>
        <h3>Kebutuhan pokok mendesak</h3>
        <p>Data penerima dibatasi sesuai kewenangan</p>
        <div>
          <strong>Rp300.000</strong>
          <span>Dalam pemeriksaan</span>
        </div>
        <small>24 Juni 2025 · Pengajuan mandiri</small>
      </button>
      <div className="duplicate-check">
        <Icon name="shield" />
        <div>
          <strong>Pemeriksaan pengajuan ganda aktif</strong>
          <span>Tidak ditemukan kecocokan pada data yang diizinkan.</span>
        </div>
      </div>
    </div>
  );
}

function SocialReview({
  phase,
  back,
  requestInfo,
  verify,
}: {
  phase: SocialPhase;
  back: () => void;
  requestInfo: () => void;
  verify: () => void;
}) {
  return (
    <div className="social-page">
      <SocialSubhead
        title="Verifikasi Pengajuan"
        subtitle="RP-2506-014 · Akses Pengurus"
        back={back}
      />
      <div className="access-warning">
        <Icon name="lock" />
        <span>Dokumen terbatas untuk pengurus berwenang. Jangan membagikan data penerima.</span>
      </div>
      <div className="applicant-card">
        <span className="profile-avatar small">SR</span>
        <div>
          <small>PENERIMA BANTUAN</small>
          <strong>Warga lansia terverifikasi</strong>
          <p>Didampingi: N. Rahma · Keluarga</p>
        </div>
        <span className="status pending">Darurat</span>
      </div>
      <div className="review-details">
        <p>
          <span>Kategori</span>
          <strong>Kesehatan lansia</strong>
        </p>
        <p>
          <span>Nominal</span>
          <strong>Rp500.000</strong>
        </p>
        <p>
          <span>Metode disarankan</span>
          <strong>Tunai terdokumentasi</strong>
        </p>
        <p>
          <span>Status rekening</span>
          <strong>Tidak memiliki rekening</strong>
        </p>
      </div>
      <SectionHead title="Dokumen yang diizinkan" />
      <button
        className="secure-document"
        onClick={() => notifyLocal("Dokumen ditampilkan dalam mode terlindungi")}
      >
        <Icon name="file" />
        <div>
          <strong>Bukti kebutuhan.pdf</strong>
          <small>Terproteksi · Hanya pengurus</small>
        </div>
        <Icon name="eye" />
      </button>
      <div className="verification-checklist">
        <label>
          <input type="checkbox" defaultChecked />
          <span>Identitas penerima telah dicocokkan</span>
        </label>
        <label>
          <input type="checkbox" defaultChecked />
          <span>Bukti kebutuhan relevan dan cukup</span>
        </label>
        <label>
          <input type="checkbox" defaultChecked />
          <span>Tidak ditemukan pengajuan ganda</span>
        </label>
        <label>
          <input type="checkbox" />
          <span>Tidak ada konflik kepentingan pemeriksa</span>
        </label>
      </div>
      <div className="two-actions">
        <Button variant="outline" onClick={requestInfo}>
          Minta Info
        </Button>
        <Button onClick={verify} className={phase !== "verification" ? "completed-action" : ""}>
          <Icon name="check" size={17} />{" "}
          {phase === "verification" ? "Verifikasi" : "Terverifikasi"}
        </Button>
      </div>
    </div>
  );
}

function notifyLocal(message: string) {
  window.dispatchEvent(new CustomEvent("rukunin-notify", { detail: message }));
}

function SocialApproval({
  phase,
  back,
  verifyFirst,
  approve,
  next,
}: {
  phase: SocialPhase;
  back: () => void;
  verifyFirst: () => void;
  approve: () => void;
  next: () => void;
}) {
  const approved = phase === "disbursement" || phase === "disbursed" || phase === "received";
  if (phase === "verification") {
    return (
      <div className="social-page">
        <SocialSubhead title="Persetujuan Bantuan" subtitle="Otorisasi dua pihak" back={back} />
        <div className="sequence-gate">
          <span>
            <Icon name="lock" />
          </span>
          <h3>Verifikasi belum selesai</h3>
          <p>
            Admin harus memeriksa kelengkapan, pengajuan ganda, dan konflik kepentingan sebelum
            Ketua dapat memberi keputusan.
          </p>
          <Button className="full" onClick={verifyFirst}>
            Buka Verifikasi
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="social-page">
      <SocialSubhead title="Persetujuan Bantuan" subtitle="Otorisasi dua pihak" back={back} />
      <div className="approval-amount">
        <span>NOMINAL DIREKOMENDASIKAN</span>
        <strong>Rp500.000</strong>
        <small>Kesehatan lansia · RP-2506-014</small>
      </div>
      <SectionHead title="Riwayat otorisasi" />
      <div className="authorization">
        <div className="complete">
          <span>
            <Icon name="check" />
          </span>
          <div>
            <small>TAHAP 1 · VERIFIKASI</small>
            <strong>Ayu Pratiwi · Admin</strong>
            <p>Dokumen lengkap · 24 Jun, 10.14</p>
          </div>
        </div>
        <div className={approved ? "complete" : "current"}>
          <span>{approved ? <Icon name="check" /> : "2"}</span>
          <div>
            <small>TAHAP 2 · PERSETUJUAN</small>
            <strong>Hj. Siti Aminah · Ketua</strong>
            <p>{approved ? "Disetujui · 24 Jun, 10.28" : "Menunggu keputusan"}</p>
          </div>
        </div>
        <div>
          <span>3</span>
          <div>
            <small>TAHAP 3 · PENYALURAN</small>
            <strong>Budi Santoso · Bendahara</strong>
            <p>Menunggu persetujuan</p>
          </div>
        </div>
      </div>
      <div className="conflict-card">
        <Icon name="shield" />
        <div>
          <strong>Deklarasi konflik kepentingan</strong>
          <p>Ketua menyatakan tidak memiliki hubungan langsung dengan penerima.</p>
        </div>
      </div>
      <div className="emergency-procedure">
        <span>PROSEDUR BANTUAN DARURAT</span>
        <p>Batas sesuai SOP: Rp750.000. Keputusan wajib didokumentasikan setelah penyaluran.</p>
      </div>
      {approved ? (
        <Button className="full" onClick={next}>
          Lanjut ke Penyaluran
        </Button>
      ) : (
        <div className="two-actions">
          <Button variant="danger" onClick={() => notifyLocal("Alasan penolakan wajib diisi")}>
            Tolak
          </Button>
          <Button onClick={approve}>
            <Icon name="check" size={17} /> Setujui Bantuan
          </Button>
        </div>
      )}
    </div>
  );
}

function SocialDisbursement({
  phase,
  balance,
  back,
  goReview,
  goApproval,
  record,
  receive,
}: {
  phase: SocialPhase;
  balance: number;
  back: () => void;
  goReview: () => void;
  goApproval: () => void;
  record: () => void;
  receive: () => void;
}) {
  const recorded = phase === "disbursed" || phase === "received";
  const [method, setMethod] = useState("cash");
  if (phase === "verification" || phase === "approval") {
    return (
      <div className="social-page">
        <SocialSubhead title="Penyaluran Dana" subtitle="Kewenangan Bendahara" back={back} />
        <div className="sequence-gate">
          <span>
            <Icon name="lock" />
          </span>
          <h3>
            {phase === "verification" ? "Menunggu verifikasi Admin" : "Menunggu persetujuan Ketua"}
          </h3>
          <p>
            Dana belum dapat disalurkan. Saldo tetap {rupiah(balance)} sampai seluruh otorisasi
            selesai dan Bendahara mencatat transaksi.
          </p>
          <Button className="full" onClick={phase === "verification" ? goReview : goApproval}>
            {phase === "verification" ? "Buka Verifikasi" : "Buka Persetujuan"}
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="social-page">
      <SocialSubhead title="Penyaluran Dana" subtitle="Kewenangan Bendahara" back={back} />
      <div className="disbursement-balance">
        <span>Saldo dana sosial</span>
        <strong>{rupiah(balance)}</strong>
        <small>
          {recorded
            ? "Penyaluran Rp500.000 telah tercatat"
            : "Saldo belum berkurang sebelum penyaluran selesai"}
        </small>
      </div>
      <div className="approved-request">
        <span>
          <Icon name="check" />
        </span>
        <div>
          <small>DISETUJUI · BELUM TENTU DISALURKAN</small>
          <strong>RP-2506-014 · Rp500.000</strong>
          <p>Persetujuan Ketua selesai</p>
        </div>
      </div>
      <SectionHead title="Metode penyaluran" />
      <div className="method-options">
        <button className={method === "cash" ? "selected" : ""} onClick={() => setMethod("cash")}>
          <Icon name="users" />
          <span>
            <strong>Tunai terdokumentasi</strong>
            <small>Dengan saksi & bukti terima</small>
          </span>
          {method === "cash" && <Icon name="check" />}
        </button>
        <button
          className={method === "provider" ? "selected" : ""}
          onClick={() => setMethod("provider")}
        >
          <Icon name="file" />
          <span>
            <strong>Bayar penyedia langsung</strong>
            <small>Rumah sakit, apotek, kebutuhan</small>
          </span>
          {method === "provider" && <Icon name="check" />}
        </button>
        <button
          className={method === "transfer" ? "selected" : ""}
          onClick={() => setMethod("transfer")}
        >
          <Icon name="wallet" />
          <span>
            <strong>Transfer penerima</strong>
            <small>Jika rekening tersedia</small>
          </span>
          {method === "transfer" && <Icon name="check" />}
        </button>
      </div>
      <Field label="Tanggal penyaluran" placeholder="24 Juni 2025" />
      <Field label="Petugas penyalur" placeholder="Budi Santoso · Bendahara" />
      <Field label="Saksi" placeholder="Ayu Pratiwi · Admin" />
      <label className="upload compact">
        <Icon name="plus" />
        <span>Tambah bukti serah terima</span>
      </label>
      <div className="confirmation-warning">
        <Icon name="shield" />
        <p>Konfirmasi akan mencatat dana keluar dan mengurangi saldo sosial sebesar Rp500.000.</p>
      </div>
      {!recorded ? (
        <Button className="full" onClick={record}>
          Konfirmasi Penyaluran Selesai
        </Button>
      ) : phase === "disbursed" ? (
        <Button className="full" onClick={receive}>
          <Icon name="check" size={18} /> Konfirmasi Bantuan Diterima
        </Button>
      ) : (
        <div className="success-state">
          <Icon name="check" />
          <div>
            <strong>Bantuan diterima</strong>
            <span>Bukti penerimaan telah dicatat.</span>
          </div>
        </div>
      )}
    </div>
  );
}

function SocialAudit({
  phase,
  back,
  exportReport,
}: {
  phase: SocialPhase;
  back: () => void;
  exportReport: () => void;
}) {
  const recorded = phase === "disbursed" || phase === "received";
  const events = [
    ["Pengajuan dibuat", "N. Rahma · Pendamping", "24 Jun · 09.18"],
    ["Dokumen diverifikasi", "Ayu Pratiwi · Admin", "24 Jun · 10.14"],
    ["Bantuan disetujui", "Hj. Siti Aminah · Ketua", "24 Jun · 10.28"],
    ...(recorded ? [["Penyaluran dicatat", "Budi Santoso · Bendahara", "24 Jun · 11.05"]] : []),
    ...(phase === "received"
      ? [["Penerimaan dikonfirmasi", "Petugas & saksi", "24 Jun · 11.20"]]
      : []),
  ];
  return (
    <div className="social-page">
      <SocialSubhead
        title="Audit Trail & Laporan"
        subtitle="Jejak tindakan tidak dapat diubah dalam simulasi"
        back={back}
      />
      <div className="audit-filters">
        <button onClick={() => notifyLocal("Filter periode dibuka")}>Juni 2025⌄</button>
        <button onClick={() => notifyLocal("Filter status dibuka")}>Semua status⌄</button>
      </div>
      <div className="audit-access">
        <Icon name="eye" />
        <div>
          <strong>Akses pemeriksa independen</strong>
          <span>Terbatas pada bukti penyaluran dan jejak persetujuan.</span>
        </div>
      </div>
      <SectionHead title="RP-2506-014" />
      <div className="audit-timeline">
        {events.map((event, index) => (
          <div key={event[0]}>
            <span>
              <Icon name="check" size={13} />
            </span>
            <div>
              <strong>{event[0]}</strong>
              <p>{event[1]}</p>
              <small>{event[2]}</small>
            </div>
            {index < events.length - 1 && <i />}
          </div>
        ))}
      </div>
      <div className="audit-change">
        <span>STATUS SEBELUMNYA</span>
        <strong>Menunggu verifikasi</strong>
        <Icon name="chevron" />
        <span>STATUS TERBARU</span>
        <strong>{phase === "received" ? "Diterima" : recorded ? "Disalurkan" : "Disetujui"}</strong>
      </div>
      <Button variant="outline" className="full" onClick={exportReport}>
        <Icon name="file" size={18} /> Ekspor Laporan
      </Button>
    </div>
  );
}

function SocialAssisted({ back, continueFlow }: { back: () => void; continueFlow: () => void }) {
  return (
    <div className="social-page">
      <SocialSubhead
        title="Ajukan untuk Warga"
        subtitle="Jalur pendamping lansia / unbanked"
        back={back}
      />
      <div className="inclusion-hero">
        <Icon name="users" size={28} />
        <div>
          <strong>Bantuan tetap dapat diakses tanpa rekening atau smartphone</strong>
          <p>Pengurus mencatat pengajuan sesuai kewenangan dan SOP komunitas.</p>
        </div>
      </div>
      <Field label="Penerima bantuan" placeholder="Warga lansia terdaftar" />
      <label className="field">
        <span>Kondisi akses</span>
        <select defaultValue="Tidak memiliki rekening">
          <option>Tidak memiliki rekening</option>
          <option>Tidak memiliki smartphone</option>
          <option>Keterbatasan digital</option>
          <option>Keterbatasan internet</option>
        </select>
      </label>
      <Field label="Nama pendamping" placeholder="N. Rahma" />
      <Field label="Hubungan / kewenangan" placeholder="Keluarga · Surat pendampingan" />
      <label className="field">
        <span>Metode penyaluran</span>
        <select defaultValue="Tunai terdokumentasi">
          <option>Tunai terdokumentasi</option>
          <option>Pembayaran penyedia langsung</option>
          <option>Transfer bila tersedia</option>
        </select>
      </label>
      <div className="cash-sop">
        <strong>Untuk bantuan tunai</strong>
        <p>
          Catat nominal, tanggal, petugas, konfirmasi penerimaan, saksi, dan bukti serah terima.
        </p>
      </div>
      <label className="consent-check">
        <input type="checkbox" defaultChecked />
        <span>
          Pendamping berwenang membantu pengajuan dan telah menjelaskan penggunaan data kepada
          penerima.
        </span>
      </label>
      <Button className="full" onClick={continueFlow}>
        Lanjutkan ke Verifikasi
      </Button>
    </div>
  );
}

function SocialInfo({ back }: { back: () => void }) {
  return (
    <div className="social-page">
      <SocialSubhead
        title="Tentang RukunPeduli"
        subtitle="Batas layanan, privasi, dan transparansi"
        back={back}
      />
      <div className="info-hero">
        <Icon name="heart" size={30} />
        <h3>Bantuan sosial internal komunitas</h3>
        <p>
          Bukan pinjaman, tidak berbunga, tidak perlu dikembalikan, dan tidak menjanjikan imbal
          hasil.
        </p>
      </div>
      <SectionHead title="Prinsip pengelolaan" />
      {[
        "Dana berasal dari kontribusi sukarela internal atau alokasi kas yang disetujui secara sah.",
        "Dana sosial tidak dicampur dengan arisan, kas operasional, atau RukunInvest.",
        "RUKUNIN hanya menyediakan teknologi administrasi dan tidak menghimpun dana ke rekening perusahaan.",
        "Penyaluran mengikuti keputusan serta SOP komunitas; nominal pengajuan tidak selalu disetujui penuh.",
      ].map((item) => (
        <div className="principle" key={item}>
          <Icon name="check" size={15} />
          <p>{item}</p>
        </div>
      ))}
      <SectionHead title="Transparansi bertingkat" />
      <div className="tier-list">
        <p>
          <strong>Anggota</strong>
          <span>Nominal, kategori, tanggal, status, dan tanda verifikasi tanpa data medis.</span>
        </p>
        <p>
          <strong>Pengurus berwenang</strong>
          <span>Dokumen yang diperlukan untuk verifikasi dan keputusan.</span>
        </p>
        <p>
          <strong>Pemeriksa independen</strong>
          <span>Akses terbatas pada bukti penyaluran untuk audit.</span>
        </p>
        <p>
          <strong>Penerima</strong>
          <span>Informasi pengajuan sendiri dan cara data digunakan.</span>
        </p>
      </div>
      <div className="legal-note">
        <Icon name="file" />
        <p>
          Pengumpulan dana perlu memperhatikan UU Nomor 9 Tahun 1961 dan peraturan pelaksanaannya,
          termasuk syarat pengecualian izin untuk gotong royong lingkungan terbatas. Pemrosesan data
          pribadi mengikuti UU Nomor 27 Tahun 2022. Tidak semua pengumpulan dana otomatis bebas
          izin.
        </p>
      </div>
      <div className="prototype-note">
        <Icon name="shield" />
        <p>
          Hak akses dan keamanan pada prototipe ini adalah simulasi interaktif, bukan autentikasi
          atau keamanan backend produksi.
        </p>
      </div>
    </div>
  );
}

function ReauthOverlay({
  request,
  session,
  verify,
  close,
  confirm,
}: {
  request: { title: string; detail: string; action: () => void };
  session: DemoSession;
  verify: (pin: string) => Promise<{ success: boolean; remaining: number; lockoutUntil: number }>;
  close: () => void;
  confirm: () => void;
}) {
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState("");
  const [checking, setChecking] = useState(false);

  async function submit() {
    if (pin.length !== 6) return;
    setChecking(true);
    const result = await verify(pin);
    setChecking(false);
    if (result.success) {
      confirm();
      return;
    }
    setPin("");
    setMessage(
      result.lockoutUntil
        ? "Percobaan dibatasi selama 30 detik."
        : `PIN salah. Tersisa ${result.remaining} percobaan.`,
    );
  }

  return (
    <div className="modal-overlay reauth-overlay">
      <div className="reauth-sheet">
        <div className="modal-title">
          <h2>Autentikasi Ulang</h2>
          <button onClick={close}>×</button>
        </div>
        <span className="reauth-icon">
          <Icon name="shield" size={26} />
        </span>
        <h3>{request.title}</h3>
        <p>{request.detail}</p>
        <PinDots value={pin} error={Boolean(message)} />
        <small className="reauth-message">{message || "Masukkan PIN aplikasi Anda."}</small>
        <NumericKeypad
          value={pin}
          setValue={(value) => {
            setPin(value);
            setMessage("");
          }}
          disabled={checking}
        />
        <Button className="full" onClick={submit} disabled={pin.length !== 6 || checking}>
          {checking ? "Memverifikasi..." : "Konfirmasi dengan PIN"}
        </Button>
        {session.biometricEnabled && (
          <Button variant="ghost" className="full" onClick={confirm}>
            <Icon name="fingerprint" size={19} /> Gunakan Biometrik (Simulasi)
          </Button>
        )}
      </div>
    </div>
  );
}

function Modal({
  type,
  close,
  notify,
  onPaymentComplete,
  requestSensitive,
  community,
}: {
  type: string;
  close: () => void;
  notify: (s: string) => void;
  onPaymentComplete: () => void;
  requestSensitive: (title: string, detail: string, action: () => void) => void;
  community: CommunityMembership | null;
}) {
  if (type === "video")
    return (
      <div className="modal-overlay dark">
        <div className="video-room">
          <div className="video-head">
            <div>
              <span className="live-dot" /> 00:24:16
              <small>{community?.meetingRoomName}</small>
            </div>
            <button onClick={close}>×</button>
          </div>
          <div className="speaker">
            <div className="person-placeholder">SA</div>
            <span>{community?.chairName || "Ketua Komunitas"} · Ketua</span>
          </div>
          <div className="participant-grid">
            <div>
              BS<span>Budi</span>
            </div>
            <div>
              DL<span>Dewi</span>
            </div>
            <div>
              RA<span>Rina</span>
            </div>
          </div>
          <div className="video-controls">
            <button>
              <Icon name="mic" />
            </button>
            <button>
              <Icon name="video" />
            </button>
            <button>
              <Icon name="chat" />
            </button>
            <button className="leave" onClick={close}>
              Keluar
            </button>
          </div>
        </div>
      </div>
    );
  const content: Record<
    string,
    { title: string; body: ReactNode; button: string; message: string }
  > = {
    payment: {
      title: "Konfirmasi pembayaran",
      body: (
        <>
          <div className="confirm-icon">
            <Icon name="wallet" size={28} />
          </div>
          <p className="modal-copy">
            Pastikan Anda telah membayar{" "}
            <strong>{rupiah(community?.finance.arisanDue || 0)}</strong> melalui QRIS.
          </p>
          <label className="upload">
            <Icon name="plus" />
            <span>
              Unggah bukti pembayaran<small>JPG, PNG, atau PDF</small>
            </span>
          </label>
        </>
      ),
      button: "Kirim untuk diverifikasi",
      message: "Pembayaran berhasil dikirim",
    },
    cash: {
      title: "Catat transaksi kas",
      body: (
        <>
          <label className="field">
            <span>Jenis transaksi</span>
            <select>
              <option>Pemasukan</option>
              <option>Pengeluaran</option>
            </select>
          </label>
          <Field label="Nominal" placeholder="Rp0" />
          <Field label="Keterangan" placeholder="Contoh: Iuran warga Juni" />
          <label className="upload compact">
            <Icon name="plus" />
            <span>Tambah bukti transaksi</span>
          </label>
        </>
      ),
      button: "Simpan transaksi",
      message: "Transaksi berhasil dicatat",
    },
    invest: {
      title: "Buat rencana investasi",
      body: (
        <>
          <Field label="Nama rencana" placeholder="Contoh: Dana fasilitas warga" />
          <label className="field">
            <span>Kategori instrumen</span>
            <select>
              <option>Pendapatan tetap</option>
              <option>Pasar uang</option>
              <option>Deposito</option>
            </select>
          </label>
          <Field label="Nilai rencana" placeholder="Rp0" />
          <div className="form-warning">
            <Icon name="users" />
            <span>Rencana wajib melalui musyawarah komunitas sebelum dijalankan.</span>
          </div>
        </>
      ),
      button: "Simpan sebagai draf",
      message: "Draf rencana berhasil dibuat",
    },
    calculator: {
      title: "Hitung potensi dana",
      body: (
        <>
          <Field
            label="Saldo dana komunitas"
            placeholder={rupiah(community?.finance.cashBalance || 0)}
          />
          <Field label="Cadangan minimum" placeholder="Rp12.000.000" />
          <Field label="Kebutuhan 3 bulan" placeholder="Rp22.350.000" />
          <div className="calc-result">
            <span>Potensi dana</span>
            <strong>Rp8.500.000</strong>
          </div>
        </>
      ),
      button: "Terapkan perhitungan",
      message: "Perhitungan berhasil diperbarui",
    },
    report: {
      title: "Unduh laporan",
      body: (
        <>
          <div className="report-preview">
            <Icon name="file" size={32} />
            <strong>Laporan Keuangan Juni 2025</strong>
            <span>PDF · 14 halaman · 1,8 MB</span>
          </div>
        </>
      ),
      button: "Unduh PDF",
      message: "Laporan sedang disiapkan",
    },
  };
  const c = content[type] || content.cash;
  return (
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="modal-sheet">
        <div className="modal-handle" />
        <div className="modal-title">
          <h2>{c.title}</h2>
          <button onClick={close}>×</button>
        </div>
        {c.body}
        <Button
          className="full"
          onClick={() => {
            if (type === "cash") {
              close();
              requestSensitive(
                "Simpan transaksi kas",
                "Autentikasi ulang diperlukan sebelum transaksi Pengurus dicatat.",
                () => notify(c.message),
              );
              return;
            }
            if (type === "payment") onPaymentComplete();
            close();
            notify(c.message);
          }}
        >
          {c.button}
        </Button>
      </div>
    </div>
  );
}
