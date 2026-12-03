export type InsuranceAssessment = {
  age: number;
  occupation: string;
  hasDependents: boolean;
  hasBusiness: boolean;
  needs: string[];
  budget: string;
  paymentPreference: "Bulanan" | "Tahunan";
  existingProtection: string[];
};

export type InsuranceActivityState = {
  version: 2;
  savedProductIds: string[];
  viewedProductIds: string[];
  assessment: InsuranceAssessment | null;
  assistanceRequests: Array<{
    id: string;
    message: string;
    createdAt: number;
  }>;
};

const KEY = "rukunin_insurance_aggregator_v2";

function scopedKey(accountId: string, communityId: string) {
  return `${accountId}:${communityId}`;
}

function initialState(): InsuranceActivityState {
  return {
    version: 2,
    savedProductIds: [],
    viewedProductIds: [],
    assessment: null,
    assistanceRequests: [],
  };
}

function loadStore(): Record<string, InsuranceActivityState> {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

export function loadInsuranceState(accountId: string, communityId: string) {
  const state = loadStore()[scopedKey(accountId, communityId)];
  return state?.version === 2 ? state : initialState();
}

export function saveInsuranceState(
  accountId: string,
  communityId: string,
  state: InsuranceActivityState,
) {
  try {
    const store = loadStore();
    store[scopedKey(accountId, communityId)] = state;
    window.localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // Keep the in-memory experience available when browser storage is blocked.
  }
}
