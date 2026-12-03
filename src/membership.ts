export type CommunityRole = "member" | "admin";
export type InvitationStatus = "pending" | "accepted" | "rejected" | "expired" | "cancelled";

export type CommunityMembership = {
  id: string;
  name: string;
  shortName: string;
  region: string;
  chairName: string;
  announcementTitle: string;
  meetingTitle: string;
  meetingRoomName: string;
  socialFundName: string;
  qrisMerchantName: string;
  role: CommunityRole;
  memberCount: number;
  finance: {
    cashBalance: number;
    arisanName: string;
    arisanDue: number;
    socialBalance: number;
  };
};

export type CommunityInvitation = {
  id: string;
  code: string;
  token: string;
  community: Omit<CommunityMembership, "role">;
  targetPhone: string;
  candidateName?: string;
  inviterName: string;
  inviterRole: string;
  invitedAt: number;
  expiresAt: number;
  status: InvitationStatus;
  message?: string;
  createdBy: string;
  respondedAt?: number;
  cancelledBy?: string;
};

export type MembershipState = {
  version: 1;
  accountPhone: string;
  activeCommunityId: string | null;
  memberships: CommunityMembership[];
  invitations: CommunityInvitation[];
  sentInvitations: CommunityInvitation[];
  codeAttempts: number;
  codeLockoutUntil: number;
};

const MEMBERSHIP_KEY = "rukunin_demo_membership_v1";
const DAY = 24 * 60 * 60 * 1000;
const PRIMARY_COMMUNITY_ID = "rt-05-rw-03";

const communityCatalog: Record<string, Omit<CommunityMembership, "role">> = {
  "rt-05-rw-03": {
    id: "rt-05-rw-03",
    name: "Desa Sukamaju RT 05 RW 03",
    shortName: "Sukamaju · RT 05 RW 03",
    region: "Desa Sukamaju",
    chairName: "Hj. Siti Aminah",
    announcementTitle: "Kerja Bakti Desa Sukamaju RT 05 RW 03",
    meetingTitle: "Musyawarah Bulanan Desa Sukamaju RT 05 RW 03",
    meetingRoomName: "Ruang Video Desa Sukamaju RT 05 RW 03",
    socialFundName: "Dana Sosial Desa Sukamaju RT 05 RW 03",
    qrisMerchantName: "RUKUNIN · Desa Sukamaju RT 05 RW 03",
    memberCount: 126,
    finance: {
      cashBalance: 18_450_000,
      arisanName: "Arisan Melati",
      arisanDue: 50_000,
      socialBalance: 4_500_000,
    },
  },
  "karang-taruna-rw-03": {
    id: "karang-taruna-rw-03",
    name: "Karang Taruna Desa Sukamaju RW 03",
    shortName: "Karang Taruna · RW 03",
    region: "Desa Sukamaju",
    chairName: "Budi Santoso",
    announcementTitle: "Kerja Bakti Karang Taruna Desa Sukamaju RW 03",
    meetingTitle: "Rapat Bulanan Karang Taruna Desa Sukamaju RW 03",
    meetingRoomName: "Ruang Video Karang Taruna Desa Sukamaju RW 03",
    socialFundName: "Dana Sosial Karang Taruna Desa Sukamaju RW 03",
    qrisMerchantName: "RUKUNIN · Karang Taruna Desa Sukamaju RW 03",
    memberCount: 42,
    finance: {
      cashBalance: 6_200_000,
      arisanName: "Arisan Pemuda",
      arisanDue: 100_000,
      socialBalance: 1_750_000,
    },
  },
  "arisan-melati": {
    id: "arisan-melati",
    name: "Kelompok Arisan Melati — Desa Sukamaju RT 05 RW 03",
    shortName: "Arisan Melati · Sukamaju",
    region: "Desa Sukamaju",
    chairName: "Hj. Siti Aminah",
    announcementTitle: "Pertemuan Kelompok Arisan Melati",
    meetingTitle: "Pertemuan Kelompok Arisan Melati",
    meetingRoomName: "Ruang Video Kelompok Arisan Melati",
    socialFundName: "Dana Sosial Kelompok Arisan Melati",
    qrisMerchantName: "RUKUNIN · Kelompok Arisan Melati",
    memberCount: 20,
    finance: {
      cashBalance: 2_400_000,
      arisanName: "Arisan Melati",
      arisanDue: 250_000,
      socialBalance: 800_000,
    },
  },
};

function invitation(
  id: string,
  code: string,
  communityId: string,
  targetPhone: string,
  status: InvitationStatus = "pending",
  expiresOffset = 7 * DAY,
): CommunityInvitation {
  const now = Date.now();
  return {
    id,
    code,
    token: `tok_${id}_7f42a9`,
    community: communityCatalog[communityId],
    targetPhone,
    inviterName: communityId === "rt-05-rw-03" ? "Hj. Siti Aminah" : "Budi Santoso",
    inviterRole: communityId === "rt-05-rw-03" ? "Ketua" : "Sekretaris",
    invitedAt: now,
    expiresAt: now + expiresOffset,
    status,
    createdBy: "demo-admin",
  };
}

export function createEmptyMembershipState(phone = "081234567890"): MembershipState {
  return {
    version: 1,
    accountPhone: phone,
    activeCommunityId: null,
    memberships: [],
    invitations: [],
    sentInvitations: [],
    codeAttempts: 0,
    codeLockoutUntil: 0,
  };
}

export function createExistingMembershipState(
  role: CommunityRole,
  phone = "081234567890",
): MembershipState {
  return {
    ...createEmptyMembershipState(phone),
    activeCommunityId: PRIMARY_COMMUNITY_ID,
    memberships: [{ ...communityCatalog[PRIMARY_COMMUNITY_ID], role }],
    invitations: [
      invitation("inv-karang", "RKN-8A72F", "karang-taruna-rw-03", phone),
      invitation("inv-melati", "RKN-2MELATI", "arisan-melati", phone),
    ],
  };
}

export function demoInvitationCatalog(phone: string) {
  return [
    invitation("inv-rt05", "RKN-RT503", "rt-05-rw-03", phone),
    invitation("inv-karang", "RKN-8A72F", "karang-taruna-rw-03", phone),
    invitation("inv-melati", "RKN-2MELATI", "arisan-melati", phone),
    invitation("inv-expired", "RKN-EXPIRED", "rt-05-rw-03", phone, "expired", -DAY),
    invitation("inv-used", "RKN-USED01", "arisan-melati", phone, "accepted"),
    invitation("inv-other", "RKN-OTHER1", "karang-taruna-rw-03", "089999999999"),
  ];
}

export function loadMembershipState(): MembershipState | null {
  try {
    const raw = window.localStorage.getItem(MEMBERSHIP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MembershipState;
    if (parsed.version !== 1 || !Array.isArray(parsed.memberships)) return null;
    const migrated = migrateMembershipState(parsed);
    if (JSON.stringify(migrated) !== JSON.stringify(parsed)) saveMembershipState(migrated);
    return migrated;
  } catch {
    return null;
  }
}

export function saveMembershipState(state: MembershipState) {
  try {
    // Prototype-only mock state. Production membership and invitation authority belongs on the backend.
    window.localStorage.setItem(MEMBERSHIP_KEY, JSON.stringify(state));
  } catch {
    // Keep the in-memory prototype usable when storage is unavailable.
  }
}

export function clearMembershipState() {
  try {
    window.localStorage.removeItem(MEMBERSHIP_KEY);
  } catch {
    // No-op.
  }
}

export function maskPhone(phone: string) {
  if (phone.length < 8) return phone;
  return `${phone.slice(0, 4)} •••• ${phone.slice(-3)}`;
}

export function uniqueInvitationCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const suffix = Array.from(
    { length: 5 },
    () => alphabet[Math.floor(Math.random() * alphabet.length)],
  ).join("");
  return `RKN-${suffix}`;
}

export function communityById(id: string) {
  return communityCatalog[id === "rw-08" ? PRIMARY_COMMUNITY_ID : id] || null;
}

function normalizeCommunity(
  community: Omit<CommunityMembership, "role"> | CommunityMembership,
): Omit<CommunityMembership, "role"> | CommunityMembership {
  const mappedId = community.id === "rw-08" ? PRIMARY_COMMUNITY_ID : community.id;
  const canonical = communityCatalog[mappedId];
  if (!canonical) return community;
  return "role" in community ? { ...canonical, role: community.role } : canonical;
}

function normalizeInvitations(invitations: CommunityInvitation[] = []) {
  const seen = new Set<string>();
  return invitations
    .map((item) => ({ ...item, community: normalizeCommunity(item.community) }))
    .filter((item) => {
      const key = `${item.id}:${item.code}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function migrateMembershipState(state: MembershipState): MembershipState {
  const byId = new Map<string, CommunityMembership>();
  state.memberships.forEach((membership) => {
    const normalized = normalizeCommunity(membership) as CommunityMembership;
    const existing = byId.get(normalized.id);
    byId.set(normalized.id, {
      ...normalized,
      role: existing?.role === "admin" || normalized.role === "admin" ? "admin" : normalized.role,
    });
  });
  const activeCommunityId =
    state.activeCommunityId === "rw-08" ? PRIMARY_COMMUNITY_ID : state.activeCommunityId;
  return {
    ...state,
    activeCommunityId:
      activeCommunityId && byId.has(activeCommunityId)
        ? activeCommunityId
        : (byId.keys().next().value ?? null),
    memberships: Array.from(byId.values()),
    invitations: normalizeInvitations(state.invitations),
    sentInvitations: normalizeInvitations(state.sentInvitations),
  };
}
