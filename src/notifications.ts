import type { MembershipState } from "./membership";

export type NotificationCategory =
  | "invitation"
  | "arisan"
  | "announcement"
  | "meeting"
  | "invest"
  | "social"
  | "insurance"
  | "security";

export type NotificationTargetView =
  | "my-invitations"
  | "arisan"
  | "activity"
  | "invest"
  | "peduli"
  | "insurance"
  | "security";

export type AppNotification = {
  id: string;
  accountId: string;
  communityId: string | null;
  category: NotificationCategory;
  title: string;
  message: string;
  createdAt: number;
  readAt: number | null;
  relatedInvitationId?: string;
  targetView?: NotificationTargetView;
};

type NotificationStore = {
  version: 1;
  accounts: Record<string, AppNotification[]>;
};

const NOTIFICATION_KEY = "rukunin_demo_notifications_v1";

function loadStore(): NotificationStore {
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_KEY);
    if (!raw) return { version: 1, accounts: {} };
    const parsed = JSON.parse(raw) as NotificationStore;
    if (parsed.version !== 1 || !parsed.accounts) return { version: 1, accounts: {} };
    let changed = false;
    const accounts = Object.fromEntries(
      Object.entries(parsed.accounts).map(([accountId, notifications]) => {
        const seen = new Set<string>();
        const migrated = notifications
          .map((notification) => {
            if (notification.communityId !== "rw-08" && !notification.id.startsWith("rw-08:"))
              return notification;
            changed = true;
            return {
              ...notification,
              id: notification.id.replace(/^rw-08:/, "rt-05-rw-03:"),
              communityId:
                notification.communityId === "rw-08" ? "rt-05-rw-03" : notification.communityId,
              title: notification.title
                .replace("Rukun Warga 08", "Desa Sukamaju RT 05 RW 03")
                .replace("RW 08", "Desa Sukamaju RT 05 RW 03"),
              message: notification.message
                .replace("Rukun Warga 08", "Desa Sukamaju RT 05 RW 03")
                .replace("RW 08", "Desa Sukamaju RT 05 RW 03"),
            };
          })
          .filter((notification) => {
            if (seen.has(notification.id)) {
              changed = true;
              return false;
            }
            seen.add(notification.id);
            return true;
          });
        return [accountId, migrated];
      }),
    );
    const migrated = { ...parsed, accounts };
    if (changed) window.localStorage.setItem(NOTIFICATION_KEY, JSON.stringify(migrated));
    return migrated;
  } catch {
    return { version: 1, accounts: {} };
  }
}

export function loadAccountNotifications(accountId: string) {
  return loadStore().accounts[accountId] || [];
}

export function saveAccountNotifications(accountId: string, notifications: AppNotification[]) {
  try {
    const store = loadStore();
    store.accounts[accountId] = notifications;
    // Prototype-only persistence. Production notification delivery and read state belong on the backend.
    window.localStorage.setItem(NOTIFICATION_KEY, JSON.stringify(store));
  } catch {
    // Keep the in-memory experience available when storage is blocked.
  }
}

function communityTemplates(
  accountId: string,
  community: MembershipState["memberships"][number],
  previous: Map<string, AppNotification>,
) {
  const now = Date.now();
  const definitions: Array<
    Pick<AppNotification, "id" | "category" | "title" | "message" | "targetView">
  > = [
    {
      id: `${community.id}:arisan-due`,
      category: "arisan",
      title: `Pembayaran arisan ${community.name}`,
      message: `Iuran ${community.finance.arisanName} segera jatuh tempo.`,
      targetView: "arisan",
    },
    {
      id: `${community.id}:announcement`,
      category: "announcement",
      title: `Pengumuman ${community.name}`,
      message: "Pengurus menerbitkan informasi komunitas terbaru.",
      targetView: "activity",
    },
    {
      id: `${community.id}:meeting`,
      category: "meeting",
      title: `Musyawarah ${community.name}`,
      message: "Jadwal musyawarah bulanan telah tersedia.",
      targetView: "activity",
    },
    {
      id: `${community.id}:invest-report`,
      category: "invest",
      title: `Laporan RukunInvest ${community.name}`,
      message: "Laporan terpublikasi dapat dilihat sesuai hak akses Anda.",
      targetView: "invest",
    },
    {
      id: `${community.id}:social-report`,
      category: "social",
      title: `Informasi RukunPeduli ${community.name}`,
      message: "Ringkasan dana sosial komunitas telah diperbarui.",
      targetView: "peduli",
    },
    {
      id: `${community.id}:insurance-reminder`,
      category: "insurance",
      title: `Informasi RukunAsuransi ${community.name}`,
      message: "Pelajari kebutuhan perlindungan dan katalog dari sumber resmi.",
      targetView: "insurance",
    },
  ];

  return definitions.map((definition, index) => {
    const existing = previous.get(definition.id);
    return (
      existing || {
        ...definition,
        accountId,
        communityId: community.id,
        createdAt: now - index * 60 * 60 * 1000,
        readAt: null,
      }
    );
  });
}

export function syncAccountNotifications(
  accountId: string,
  membership: MembershipState,
  existing: AppNotification[],
) {
  const previous = new Map(existing.map((notification) => [notification.id, notification]));
  const invitations = membership.invitations
    .filter(
      (invitation) =>
        invitation.status === "pending" &&
        invitation.expiresAt > Date.now() &&
        invitation.targetPhone === membership.accountPhone,
    )
    .map((invitation) => {
      const id = `invitation:${invitation.id}`;
      const saved = previous.get(id);
      return (
        saved || {
          id,
          accountId,
          communityId: invitation.community.id,
          category: "invitation" as const,
          title: `Undangan ${invitation.community.name}`,
          message: `${invitation.inviterName} · ${invitation.inviterRole} mengundang Anda bergabung.`,
          createdAt: invitation.invitedAt,
          readAt: null,
          relatedInvitationId: invitation.id,
          targetView: "my-invitations" as const,
        }
      );
    });

  const communityNotifications = membership.memberships.flatMap((community) =>
    communityTemplates(accountId, community, previous),
  );
  const publishedNotifications = existing.filter(
    (notification) =>
      notification.accountId === accountId &&
      Boolean(notification.communityId) &&
      (notification.id.includes(":published:") || notification.id.includes(":investment:")) &&
      membership.memberships.some((community) => community.id === notification.communityId),
  );
  const globalNotifications = existing.filter(
    (notification) =>
      notification.accountId === accountId &&
      notification.communityId === null &&
      notification.category !== "invitation",
  );

  return [
    ...invitations,
    ...publishedNotifications,
    ...communityNotifications,
    ...globalNotifications,
  ].sort((a, b) => b.createdAt - a.createdAt);
}

export function notificationTime(timestamp: number) {
  const difference = Date.now() - timestamp;
  if (difference < 60_000) return "Baru saja";
  if (difference < 60 * 60_000) return `${Math.floor(difference / 60_000)} menit lalu`;
  if (difference < 24 * 60 * 60_000) return `${Math.floor(difference / (60 * 60_000))} jam lalu`;
  return new Date(timestamp).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}
