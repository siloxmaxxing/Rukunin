export type ChatMessage = {
  id: string;
  communityId: string;
  sender: string;
  initials: string;
  body: string;
  sentAt: number;
  own: boolean;
  status: "terkirim" | "dibaca";
  attachment?: string;
};

export type CommunityAnnouncement = {
  id: string;
  communityId: string;
  title: string;
  summary: string;
  body: string;
  category: string;
  author: string;
  publishedAt: number;
  priority: "Normal" | "Penting" | "Mendesak";
  pinned: boolean;
  read: boolean;
  createdBy: string;
  attachment?: string;
};

export type DemoMember = {
  id: string;
  name: string;
  initials: string;
  role: string;
  membership: "Aktif" | "Nonaktif";
  lastActive: string;
  phone: string;
};

export type NotificationPreferences = Record<string, boolean>;

export type ProfileSettings = {
  fullName: string;
  phone: string;
  email: string;
};

export type DrawParticipant = {
  id: string;
  name: string;
  initials: string;
  active: boolean;
  paid: boolean;
  previousWinner: boolean;
};

export type DrawResult = {
  id: string;
  communityId: string;
  period: string;
  winnerId: string;
  winnerName: string;
  winnerInitials: string;
  amount: number;
  drawnAt: number;
  eligibleCount: number;
  operator: string;
  cancelledAt?: number;
  cancellationReason?: string;
};

export type DemoDevice = {
  id: string;
  name: string;
  type: string;
  current: boolean;
  active: boolean;
  lastActive: string;
  location: string;
  revokedAt?: number;
};

export type InvestmentInstrument = {
  id: string;
  name: string;
  score: number;
  risk: string;
  term: string;
  liquidity: string;
  fee: string;
  provider: string;
  description: string;
  advantages: string[];
  disadvantages: string[];
  characteristics: string[];
  criteria: Record<string, number>;
};

const CHAT_KEY = "rukunin_demo_chat_v1";
const ANNOUNCEMENT_KEY = "rukunin_demo_announcements_v1";
const PROFILE_KEY = "rukunin_demo_profile_v1";
const PREFERENCES_KEY = "rukunin_demo_notification_preferences_v1";
const DRAW_KEY = "rukunin_demo_arisan_draws_v1";
const DEVICE_KEY = "rukunin_demo_devices_v1";

function loadRecord<T>(key: string): Record<string, T> {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveRecord<T>(key: string, value: Record<string, T>) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Prototype remains usable if storage is unavailable.
  }
}

const names = [
  ["Hj. Siti Aminah", "SA", "Ketua"],
  ["Budi Santoso", "BS", "Bendahara"],
  ["Rina Andayani", "RA", "Sekretaris"],
  ["Agus Setiawan", "AS", "Wakil Ketua"],
  ["Dewi Lestari", "DL", "Anggota"],
  ["Siti Rahmawati", "SR", "Anggota"],
  ["Nina Marlina", "NM", "Anggota"],
  ["Andi Pratama", "AP", "Anggota"],
  ["Fitri Handayani", "FH", "Anggota"],
  ["Ahmad Fauzi", "AF", "Anggota"],
  ["Maya Putri", "MP", "Anggota"],
  ["Dedi Kurniawan", "DK", "Anggota"],
] as const;

export function demoMembers(communityId: string): DemoMember[] {
  return names.map(([name, initials, role], index) => ({
    id: `${communityId}:member-${index + 1}`,
    name,
    initials,
    role,
    membership: index === 11 ? "Nonaktif" : "Aktif",
    lastActive: index < 5 ? "Aktif hari ini" : index < 10 ? "Aktif minggu ini" : "Aktif bulan lalu",
    phone: `0812 •••• ${String(7821 + index).slice(-4)}`,
  }));
}

function initialMessages(communityId: string): ChatMessage[] {
  const base = Date.now() - 90 * 60_000;
  const rows = [
    ["Budi Santoso", "BS", "Laporan kas bulan Mei sudah tersedia ya, Bapak/Ibu.", false],
    ["Dewi Lestari", "DL", "Terima kasih Pak. Laporannya sudah saya lihat.", true],
    ["Rina Andayani", "RA", "Kerja bakti dimulai pukul 07.00 dari Balai Warga.", false],
    ["Agus Setiawan", "AS", "Saya akan membawa tambahan sapu dan kantong sampah.", false],
    ["Dewi Lestari", "DL", "Baik, saya ikut membantu bagian konsumsi.", true],
    ["Siti Rahmawati", "SR", "Apakah anak-anak boleh ikut kegiatan?", false],
    ["Budi Santoso", "BS", "Boleh, tetap dengan pendamping orang tua.", false],
    ["Rina Andayani", "RA", "Terima kasih. Sampai bertemu hari Minggu.", false],
  ] as const;
  return rows.map(([sender, initials, body, own], index) => ({
    id: `${communityId}:message-${index + 1}`,
    communityId,
    sender,
    initials,
    body,
    own,
    sentAt: base + index * 9 * 60_000,
    status: own ? "dibaca" : "terkirim",
  }));
}

export function loadMessages(communityId: string) {
  const store = loadRecord<ChatMessage[]>(CHAT_KEY);
  if (!store[communityId]) {
    store[communityId] = initialMessages(communityId);
    saveRecord(CHAT_KEY, store);
  }
  return store[communityId];
}

export function saveMessages(communityId: string, messages: ChatMessage[]) {
  const store = loadRecord<ChatMessage[]>(CHAT_KEY);
  store[communityId] = messages;
  saveRecord(CHAT_KEY, store);
}

function initialAnnouncements(communityId: string, communityName: string) {
  const now = Date.now();
  const rows = [
    [
      "Kerja Bakti Desa Sukamaju",
      "Kegiatan Warga",
      "Koordinasi kebersihan lingkungan dan fasilitas warga.",
      "Penting",
      true,
    ],
    [
      "Jadwal Pembayaran Iuran Arisan",
      "Arisan",
      "Iuran periode berjalan dibayarkan paling lambat 28 Juni.",
      "Normal",
      false,
    ],
    [
      "Musyawarah Bulanan",
      "Musyawarah",
      "Evaluasi kas dan persetujuan rencana komunitas.",
      "Penting",
      false,
    ],
    [
      "Informasi Dana Sosial",
      "Dana Sosial",
      "Ringkasan kontribusi dan bantuan telah diperbarui.",
      "Normal",
      false,
    ],
    [
      "Laporan Kas Bulanan",
      "Keuangan",
      "Laporan pemasukan dan pengeluaran bulan Mei tersedia.",
      "Normal",
      false,
    ],
  ] as const;
  return rows.map(([title, category, summary, priority, pinned], index) => ({
    id: `${communityId}:announcement-${index + 1}`,
    communityId,
    title: communityId === "rt-05-rw-03" ? title : `${title} · ${communityName}`,
    category,
    summary,
    body: `${summary} Informasi ini diterbitkan untuk anggota ${communityName}. Silakan menghubungi pengurus bila memerlukan penjelasan lebih lanjut.`,
    author: index === 4 ? "Budi Santoso · Bendahara" : "Hj. Siti Aminah · Ketua",
    publishedAt: now - index * 24 * 60 * 60_000,
    priority: priority as CommunityAnnouncement["priority"],
    pinned,
    read: index > 1,
    createdBy: "demo-admin",
  }));
}

export function loadAnnouncements(communityId: string, communityName: string) {
  const store = loadRecord<CommunityAnnouncement[]>(ANNOUNCEMENT_KEY);
  if (!store[communityId]) {
    store[communityId] = initialAnnouncements(communityId, communityName);
    saveRecord(ANNOUNCEMENT_KEY, store);
  }
  return store[communityId];
}

export function saveAnnouncements(communityId: string, announcements: CommunityAnnouncement[]) {
  const store = loadRecord<CommunityAnnouncement[]>(ANNOUNCEMENT_KEY);
  store[communityId] = announcements;
  saveRecord(ANNOUNCEMENT_KEY, store);
}

export const notificationPreferenceLabels: Record<string, string> = {
  announcements: "Pengumuman komunitas",
  arisan: "Pembayaran arisan",
  cash: "Informasi kas",
  invest: "Laporan RukunInvest",
  social: "RukunPeduli",
  insurance: "RukunAsuransi dan edukasi perlindungan",
  meeting: "Jadwal pertemuan",
  invitations: "Undangan komunitas",
  security: "Aktivitas keamanan akun",
};

export function loadNotificationPreferences(accountId: string): NotificationPreferences {
  const store = loadRecord<NotificationPreferences>(PREFERENCES_KEY);
  return (
    store[accountId] ||
    Object.fromEntries(Object.keys(notificationPreferenceLabels).map((key) => [key, true]))
  );
}

export function saveNotificationPreferences(
  accountId: string,
  preferences: NotificationPreferences,
) {
  const store = loadRecord<NotificationPreferences>(PREFERENCES_KEY);
  store[accountId] = preferences;
  saveRecord(PREFERENCES_KEY, store);
}

export function loadProfile(accountId: string, fallbackName: string): ProfileSettings {
  const store = loadRecord<ProfileSettings>(PROFILE_KEY);
  return (
    store[accountId] || {
      fullName: fallbackName,
      phone: "081234567821",
      email: "dewi@rukunin.demo",
    }
  );
}

export function saveProfile(accountId: string, profile: ProfileSettings) {
  const store = loadRecord<ProfileSettings>(PROFILE_KEY);
  store[accountId] = profile;
  saveRecord(PROFILE_KEY, store);
}

export const drawParticipants: DrawParticipant[] = names
  .slice(4)
  .map(([name, initials], index) => ({
    id: `draw-${index + 1}`,
    name,
    initials,
    active: index !== 7,
    paid: index !== 5,
    previousWinner: index === 1,
  }));

export function loadDrawResults(communityId: string): DrawResult[] {
  return loadRecord<DrawResult[]>(DRAW_KEY)[communityId] || [];
}

export function saveDrawResults(communityId: string, results: DrawResult[]) {
  const store = loadRecord<DrawResult[]>(DRAW_KEY);
  store[communityId] = results;
  saveRecord(DRAW_KEY, store);
}

export function loadDevices(accountId: string): DemoDevice[] {
  const store = loadRecord<DemoDevice[]>(DEVICE_KEY);
  if (!store[accountId]) {
    store[accountId] = [
      {
        id: "device-current",
        name: "Android · Perangkat Ini",
        type: "Android",
        current: true,
        active: true,
        lastActive: "Aktif sekarang",
        location: "Desa Sukamaju",
      },
      {
        id: "device-samsung-a54",
        name: "Samsung Galaxy A54",
        type: "Android",
        current: false,
        active: true,
        lastActive: "2 hari lalu",
        location: "Kabupaten Sukamaju",
      },
      {
        id: "device-android-tablet",
        name: "Tablet Android",
        type: "Android",
        current: false,
        active: true,
        lastActive: "8 hari lalu",
        location: "Lokasi tidak tersedia",
      },
    ];
    saveRecord(DEVICE_KEY, store);
  }
  return store[accountId];
}

export function saveDevices(accountId: string, devices: DemoDevice[]) {
  const store = loadRecord<DemoDevice[]>(DEVICE_KEY);
  store[accountId] = devices;
  saveRecord(DEVICE_KEY, store);
}

export const scoreWeights = [
  ["Keamanan dan kesesuaian risiko", 30],
  ["Likuiditas", 25],
  ["Transparansi dan legalitas penyedia", 20],
  ["Biaya", 10],
  ["Kesesuaian jangka waktu", 10],
  ["Kesesuaian tujuan komunitas", 5],
] as const;

export const investmentInstruments: InvestmentInstrument[] = [
  {
    id: "money-market",
    name: "Reksa Dana Pasar Uang",
    score: 85,
    risk: "Rendah–Menengah",
    term: "3–12 bulan",
    liquidity: "Umumnya 1–7 hari kerja",
    fee: "Biaya pengelolaan sesuai prospektus",
    provider: "Manajer investasi dan bank kustodian berizin",
    description: "Portofolio instrumen pasar uang dan surat utang berjangka pendek.",
    advantages: ["Likuiditas relatif baik", "Diversifikasi instrumen jangka pendek"],
    disadvantages: ["NAB dapat berfluktuasi", "Hasil tidak dijamin"],
    characteristics: ["Periksa prospektus", "Verifikasi izin dan kustodian"],
    criteria: { risk: 85, liquidity: 85, transparency: 85, cost: 85, term: 85, purpose: 85 },
  },
  {
    id: "deposit",
    name: "Deposito Bank",
    score: 84,
    risk: "Rendah",
    term: "1–12 bulan",
    liquidity: "Sesuai jatuh tempo",
    fee: "Penalti pencairan awal dapat berlaku",
    provider: "Bank peserta penjaminan dengan syarat yang berlaku",
    description: "Simpanan berjangka dengan tingkat bunga dan jatuh tempo yang ditetapkan bank.",
    advantages: ["Nilai relatif stabil", "Skema penjaminan berlaku jika memenuhi syarat"],
    disadvantages: ["Likuiditas terbatas", "Penalti dapat berlaku"],
    characteristics: ["Periksa tingkat bunga penjaminan", "Periksa ketentuan pencairan"],
    criteria: { risk: 84, liquidity: 84, transparency: 84, cost: 84, term: 84, purpose: 84 },
  },
  {
    id: "sbn",
    name: "SBN Ritel",
    score: 82,
    risk: "Rendah",
    term: "2–6 tahun sesuai seri",
    liquidity: "Sesuai karakter seri",
    fee: "Biaya mitra distribusi dapat berlaku",
    provider: "Pemerintah Republik Indonesia",
    description: "Surat berharga negara ritel dengan kupon atau imbalan sesuai seri.",
    advantages: ["Diterbitkan pemerintah", "Pembayaran sesuai ketentuan seri"],
    disadvantages: ["Tenor lebih panjang", "Perdagangan sekunder tidak tersedia untuk semua seri"],
    characteristics: ["Periksa memorandum informasi", "Pahami risiko pasar dan likuiditas"],
    criteria: { risk: 82, liquidity: 82, transparency: 82, cost: 82, term: 82, purpose: 82 },
  },
  {
    id: "gold",
    name: "Emas",
    score: 75,
    risk: "Menengah",
    term: "Bahan edukasi: jangka menengah–panjang",
    liquidity: "Relatif mudah dijual, harga dapat berubah",
    fee: "Spread jual-beli dan penyimpanan",
    provider: "Penyedia emas terverifikasi",
    description: "Aset dengan perubahan harga dan selisih harga jual-beli.",
    advantages: ["Dikenal luas", "Dapat menjadi diversifikasi"],
    disadvantages: ["Harga berfluktuasi", "Spread dan penyimpanan mengurangi hasil"],
    characteristics: ["Bukan pendapatan tetap", "Verifikasi keaslian dan penyimpanan"],
    criteria: { risk: 75, liquidity: 75, transparency: 75, cost: 75, term: 75, purpose: 75 },
  },
  {
    id: "stocks",
    name: "Saham",
    score: 62,
    risk: "Tinggi",
    term: "Jangka panjang",
    liquidity: "Bergantung kondisi pasar",
    fee: "Biaya transaksi dan pajak sesuai ketentuan",
    provider: "Perusahaan efek berizin",
    description: "Efek ekuitas dengan volatilitas serta potensi keuntungan dan kerugian tinggi.",
    advantages: ["Potensi pertumbuhan", "Pilihan emiten beragam"],
    disadvantages: ["Risiko kerugian tinggi", "Volatilitas dan risiko pasar"],
    characteristics: ["Diversifikasi penting", "Tidak sesuai untuk kebutuhan dana jangka pendek"],
    criteria: { risk: 62, liquidity: 62, transparency: 62, cost: 62, term: 62, purpose: 62 },
  },
];
