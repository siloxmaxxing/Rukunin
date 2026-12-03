export type ProposalStatus =
  | "Draft"
  | "Menunggu musyawarah"
  | "Sedang dibahas"
  | "Disetujui"
  | "Ditolak"
  | "Perlu revisi"
  | "Menunggu pelaksanaan"
  | "Selesai";

export type InvestmentProposal = {
  id: string;
  communityId: string;
  name: string;
  purpose: string;
  source: string;
  amount: number;
  instrumentId: string;
  reason: string;
  term: string;
  risk: string;
  liquidity: string;
  provider: string;
  fee: string;
  alternative: string;
  liquidationPlan: string;
  owner: string;
  status: ProposalStatus;
  createdAt: number;
  publishedAt?: number;
};

export type InvestmentVote = {
  proposalId: string;
  accountId: string;
  choice: "Setuju" | "Tidak setuju" | "Abstain";
  votedAt: number;
};

export type InvestmentDecision = {
  proposalId: string;
  participants: number;
  agree: number;
  disagree: number;
  abstain: number;
  decidedAt: number;
  recordedBy: string;
  summary: string;
  minutesAttachment: string;
  rule: string;
};

export type InvestmentExecution = {
  id: string;
  proposalId: string;
  transactionDate: string;
  instrument: string;
  provider: string;
  amount: number;
  reference: string;
  proof: string;
  owner: string;
  notes: string;
  status: "Telah Direalisasikan (Simulasi)";
  createdAt: number;
};

export type InvestmentReport = {
  id: string;
  title: string;
  period: string;
  published: boolean;
  publishedAt?: number;
  createdAt: number;
};

export type InvestmentRedemption = {
  id: string;
  reason: string;
  date: string;
  amount: number;
  proceeds: number;
  fee: number;
  proof: string;
  destination: string;
  recordedBy: string;
  createdAt: number;
};

export type InvestmentAudit = {
  id: string;
  action: string;
  actor: string;
  createdAt: number;
  detail: string;
};

export type InvestmentState = {
  version: 2;
  communityId: string;
  cashBalance: number;
  committedFunds: number;
  unrealizedBudget: number;
  operatingReserve: number;
  emergencyReserve: number;
  potentialSurplus: number;
  surplusStatus: "Belum dihitung" | "Perlu evaluasi" | "Surplus tersedia" | "Tidak ada surplus";
  proposedInvestment: number;
  approvedInvestment: number;
  investedPrincipal: number;
  currentInvestmentValue: number;
  realizedReturn: number;
  unrealizedReturn: number;
  proposals: InvestmentProposal[];
  votes: InvestmentVote[];
  decisions: InvestmentDecision[];
  executions: InvestmentExecution[];
  reports: InvestmentReport[];
  redemptions: InvestmentRedemption[];
  audit: InvestmentAudit[];
  valueHistory: Array<{ label: string; value: number }>;
};

const INVESTMENT_KEY = "rukunin_demo_investment_v2";

function initialState(
  communityId: string,
  cashBalance: number,
  chairName: string,
): InvestmentState {
  const hasExistingInvestment = communityId === "rt-05-rw-03";
  const principal = hasExistingInvestment ? 15_000_000 : 0;
  const currentValue = hasExistingInvestment ? 15_720_000 : 0;
  const existingProposal: InvestmentProposal[] = hasExistingInvestment
    ? [
        {
          id: `${communityId}:proposal-existing`,
          communityId,
          name: "Rencana Dana Fasilitas Warga",
          purpose: "Menjaga nilai dana fasilitas yang belum digunakan dalam jangka menengah.",
          source: "Surplus kas berdasarkan keputusan komunitas",
          amount: principal,
          instrumentId: "sbn",
          reason: "Risiko relatif rendah dan karakteristik sesuai hasil musyawarah.",
          term: "12 bulan",
          risk: "Rendah",
          liquidity: "Mengikuti ketentuan seri dan penyedia",
          provider: "Penyedia simulasi terverifikasi",
          fee: "Mengikuti dokumen resmi penyedia",
          alternative: "Deposito Bank",
          liquidationPlan: "Dicairkan saat jatuh tempo untuk fasilitas warga.",
          owner: chairName,
          status: "Selesai",
          createdAt: Date.now() - 220 * 24 * 60 * 60_000,
          publishedAt: Date.now() - 210 * 24 * 60 * 60_000,
        },
      ]
    : [];
  return {
    version: 2,
    communityId,
    cashBalance,
    committedFunds: Math.min(cashBalance, 2_000_000),
    unrealizedBudget: Math.min(Math.max(0, cashBalance - 2_000_000), 1_500_000),
    operatingReserve: Math.min(Math.max(0, cashBalance - 3_500_000), 8_000_000),
    emergencyReserve: Math.min(Math.max(0, cashBalance - 11_500_000), 2_000_000),
    potentialSurplus: 0,
    surplusStatus: "Belum dihitung",
    proposedInvestment: 0,
    approvedInvestment: principal,
    investedPrincipal: principal,
    currentInvestmentValue: currentValue,
    realizedReturn: 0,
    unrealizedReturn: currentValue - principal,
    proposals: existingProposal,
    votes: [],
    decisions: hasExistingInvestment
      ? [
          {
            proposalId: `${communityId}:proposal-existing`,
            participants: 50,
            agree: 42,
            disagree: 3,
            abstain: 5,
            decidedAt: Date.now() - 200 * 24 * 60 * 60_000,
            recordedBy: chairName,
            summary: "Proposal disetujui sesuai aturan musyawarah komunitas.",
            minutesAttachment: "Berita Acara Musyawarah.pdf",
            rule: "Mengikuti tata tertib komunitas yang disepakati peserta.",
          },
        ]
      : [],
    executions: hasExistingInvestment
      ? [
          {
            id: `${communityId}:execution-existing`,
            proposalId: `${communityId}:proposal-existing`,
            transactionDate: "2025-01-15",
            instrument: "SBN Ritel",
            provider: "Penyedia simulasi terverifikasi",
            amount: principal,
            reference: "INV-••••-3842",
            proof: "Bukti Transaksi Simulasi.pdf",
            owner: chairName,
            notes: "Pencatatan simulasi berdasarkan keputusan musyawarah.",
            status: "Telah Direalisasikan (Simulasi)",
            createdAt: Date.now() - 190 * 24 * 60 * 60_000,
          },
        ]
      : [],
    reports: hasExistingInvestment
      ? [
          {
            id: `${communityId}:report-existing`,
            title: "Laporan RukunInvest Semester I",
            period: "Januari–Juni 2025",
            published: true,
            publishedAt: Date.now() - 5 * 24 * 60 * 60_000,
            createdAt: Date.now() - 6 * 24 * 60 * 60_000,
          },
        ]
      : [],
    redemptions: [],
    audit: hasExistingInvestment
      ? [
          {
            id: `${communityId}:audit-existing`,
            action: "Laporan investasi dipublikasikan",
            actor: chairName,
            createdAt: Date.now() - 5 * 24 * 60 * 60_000,
            detail: "Laporan Semester I tersedia untuk anggota.",
          },
        ]
      : [],
    valueHistory: hasExistingInvestment
      ? [
          { label: "Jan", value: 15_000_000 },
          { label: "Feb", value: 15_120_000 },
          { label: "Mar", value: 15_260_000 },
          { label: "Apr", value: 15_390_000 },
          { label: "Mei", value: 15_540_000 },
          { label: "Jun", value: currentValue },
        ]
      : [{ label: "Jun", value: 0 }],
  };
}

function loadStore(): Record<string, InvestmentState> {
  try {
    const parsed = JSON.parse(localStorage.getItem(INVESTMENT_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function loadInvestmentState(
  communityId: string,
  cashBalance: number,
  chairName: string,
): InvestmentState {
  const store = loadStore();
  const existing = store[communityId];
  if (existing?.version === 2) {
    return {
      ...existing,
      cashBalance,
      unrealizedReturn: existing.currentInvestmentValue - existing.investedPrincipal,
      redemptions: existing.redemptions || [],
    };
  }
  const created = initialState(communityId, cashBalance, chairName);
  store[communityId] = created;
  try {
    localStorage.setItem(INVESTMENT_KEY, JSON.stringify(store));
  } catch {
    // Keep in-memory prototype available.
  }
  return created;
}

export function saveInvestmentState(state: InvestmentState) {
  const store = loadStore();
  store[state.communityId] = state;
  try {
    localStorage.setItem(INVESTMENT_KEY, JSON.stringify(store));
  } catch {
    // Keep in-memory prototype available.
  }
}

export function calculatePotentialSurplus(state: InvestmentState) {
  return Math.max(
    0,
    state.cashBalance -
      state.committedFunds -
      state.unrealizedBudget -
      state.operatingReserve -
      state.emergencyReserve,
  );
}

export function withAudit(state: InvestmentState, action: string, actor: string, detail: string) {
  return {
    ...state,
    audit: [
      {
        id: `${state.communityId}:audit:${Date.now()}`,
        action,
        actor,
        detail,
        createdAt: Date.now(),
      },
      ...state.audit,
    ],
  };
}
