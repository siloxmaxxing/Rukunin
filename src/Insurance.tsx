import { ReactNode, useMemo, useState } from "react";
import {
  InsuranceActivityState,
  InsuranceAssessment,
  loadInsuranceState,
  saveInsuranceState,
} from "./insuranceData";
import {
  InsuranceAccessType,
  InsuranceCategory,
  InsuranceProduct,
  getInsuranceProduct,
  insuranceCategories,
  insuranceProducts,
  officialDomain,
} from "./insuranceProducts";
import { loadMessages, saveMessages } from "./prototypeData";
import { BRAND_ASSETS } from "./brand";

type Screen =
  | "dashboard"
  | "assessment"
  | "catalog"
  | "detail"
  | "compare"
  | "saved"
  | "literacy"
  | "assistance"
  | "about";

type Props = {
  role: "member" | "admin";
  communityId: string;
  communityName: string;
  accountId: string;
  userName: string;
  notify: (message: string) => void;
  openPeduli: () => void;
  openCommunity: () => void;
};

type MatchLabel =
  | "Sesuai Kebutuhan yang Dipilih"
  | "Sesuai Anggaran"
  | "Alternatif Perlindungan"
  | "Perlu Cek Premi"
  | "Perlu Cek Persyaratan";

const occupations = [
  "Petani atau peternak",
  "Nelayan",
  "Pedagang",
  "Pelaku UMKM",
  "Buruh harian",
  "Pengemudi",
  "Karyawan",
  "Pekerja mandiri",
  "Ibu rumah tangga",
  "Lansia atau pensiunan",
  "Lainnya",
];

const needOptions = [
  ["accident", "Kecelakaan"],
  ["life", "Kehilangan pencari nafkah"],
  ["health", "Biaya kesehatan tambahan"],
  ["business", "Kerusakan aset usaha"],
  ["agriculture", "Gagal panen"],
  ["home", "Kerusakan rumah"],
  ["unknown", "Belum mengetahui kebutuhan perlindungan"],
] as const;

const budgetOptions = [
  "Di bawah Rp10.000 per bulan",
  "Rp10.000–Rp25.000 per bulan",
  "Rp25.000–Rp50.000 per bulan",
  "Rp50.000–Rp100.000 per bulan",
  "Di atas Rp100.000 per bulan",
  "Belum menentukan anggaran",
];

const existingOptions = [
  "BPJS Kesehatan",
  "BPJS Ketenagakerjaan",
  "Asuransi jiwa",
  "Asuransi kecelakaan",
  "Asuransi usaha atau aset",
  "Belum memiliki perlindungan",
  "Tidak mengetahui",
];

const budgetMaximum: Record<string, number | null> = {
  "Di bawah Rp10.000 per bulan": 9_999,
  "Rp10.000–Rp25.000 per bulan": 25_000,
  "Rp25.000–Rp50.000 per bulan": 50_000,
  "Rp50.000–Rp100.000 per bulan": 100_000,
  "Di atas Rp100.000 per bulan": Number.POSITIVE_INFINITY,
  "Belum menentukan anggaran": null,
};

function Shield({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function Arrow({ back = false, external = false }: { back?: boolean; external?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      {external ? (
        <>
          <path d="M14 3h7v7M10 14 21 3" />
          <path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" />
        </>
      ) : (
        <path d={back ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
      )}
    </svg>
  );
}

function PageHead({
  title,
  subtitle,
  back,
}: {
  title: string;
  subtitle: string;
  back: () => void;
}) {
  return (
    <div className="insurance-page-head">
      <button aria-label="Kembali" onClick={back}>
        <Arrow back />
      </button>
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}

function categoryLabel(product: InsuranceProduct) {
  return product.categories
    .map((id) => insuranceCategories.find((item) => item.id === id)?.label)
    .filter(Boolean)
    .join(" · ");
}

function matchesAge(product: InsuranceProduct, age: number) {
  if (product.ageMinimum !== null && age < product.ageMinimum) return false;
  if (product.ageMaximum !== null && age > product.ageMaximum) return false;
  return true;
}

function occupationKeywords(occupation: string) {
  if (occupation.includes("Petani")) return ["petani", "pekerja informal"];
  if (occupation === "Nelayan") return ["pekerja informal", "pekerja mandiri"];
  if (occupation === "Pedagang") return ["pedagang", "pekerja informal", "pemilik usaha"];
  if (occupation.includes("UMKM")) return ["pelaku UMKM", "pemilik usaha"];
  if (occupation.includes("Buruh")) return ["buruh", "pekerja informal"];
  if (occupation === "Pengemudi") return ["pengemudi", "pekerja informal"];
  if (occupation === "Karyawan") return ["karyawan", "pencari nafkah"];
  if (occupation === "Pekerja mandiri") return ["pekerja mandiri", "pekerja informal"];
  return [];
}

function productMatch(
  product: InsuranceProduct,
  assessment: InsuranceAssessment | null,
): { label: MatchLabel; reason: string } {
  if (!assessment) {
    return product.premiumMinimum === null
      ? {
          label: "Perlu Cek Premi",
          reason: "Nominal premi perlu diperiksa langsung pada website resmi penyedia.",
        }
      : {
          label: "Alternatif Perlindungan",
          reason: "Produk ditampilkan sebagai pilihan katalog berdasarkan sumber resmi publik.",
        };
  }

  if (product.ageMinimum === null || product.ageMaximum === null) {
    return {
      label: "Perlu Cek Persyaratan",
      reason: "Batas usia atau persyaratan peserta perlu diperiksa pada sumber resmi.",
    };
  }

  const selectedCategory = product.categories.some((item) => assessment.needs.includes(item));
  const existingMatch =
    (product.categories.includes("life") &&
      assessment.existingProtection.includes("Asuransi jiwa")) ||
    (product.categories.includes("accident") &&
      assessment.existingProtection.includes("Asuransi kecelakaan")) ||
    (product.categories.some((item) => ["business", "home"].includes(item)) &&
      assessment.existingProtection.includes("Asuransi usaha atau aset")) ||
    (product.categories.includes("social-security") &&
      assessment.existingProtection.includes("BPJS Ketenagakerjaan"));
  const workMatch = occupationKeywords(assessment.occupation).some((keyword) =>
    product.targetUsers.some((target) => target.toLowerCase().includes(keyword.toLowerCase())),
  );
  const budget = budgetMaximum[assessment.budget];
  const budgetMatch =
    budget !== null && product.monthlyEquivalent !== null && product.monthlyEquivalent <= budget;
  const familyMatch = assessment.hasDependents && product.categories.includes("life");
  const businessMatch =
    assessment.hasBusiness &&
    product.categories.some((item) => ["business", "home"].includes(item));

  if (existingMatch) {
    return {
      label: "Alternatif Perlindungan",
      reason:
        "Anda menyatakan telah memiliki perlindungan sejenis. Periksa manfaat existing sebelum mempertimbangkan tambahan.",
    };
  }

  if (selectedCategory || familyMatch || businessMatch) {
    return {
      label: "Sesuai Kebutuhan yang Dipilih",
      reason: `Ditampilkan karena ${
        selectedCategory
          ? `Anda memilih ${categoryLabel(product).toLowerCase()}`
          : familyMatch
            ? "Anda memiliki tanggungan keluarga"
            : "Anda memiliki usaha sendiri"
      }${
        workMatch ? ` dan profil pekerjaan ${assessment.occupation.toLowerCase()}` : ""
      }. Penerimaan tetap mengikuti penilaian penyedia.`,
    };
  }
  if (budgetMatch) {
    return {
      label: "Sesuai Anggaran",
      reason:
        "Biaya awal yang dipublikasikan berada dalam anggaran pilihan Anda. Periksa masa kontrak dan biaya aktual.",
    };
  }
  if (workMatch) {
    return {
      label: "Alternatif Perlindungan",
      reason: `Kategori ini relevan bagi sebagian pengguna dengan pekerjaan ${assessment.occupation.toLowerCase()}.`,
    };
  }
  return {
    label: product.premiumMinimum === null ? "Perlu Cek Premi" : "Alternatif Perlindungan",
    reason:
      product.premiumMinimum === null
        ? "Penyedia menentukan premi setelah informasi tambahan diberikan di website resminya."
        : "Pilihan tambahan untuk dipelajari tanpa menyatakan produk ini paling sesuai.",
  };
}

function ProviderMark({ product }: { product: InsuranceProduct }) {
  const initials = product.provider
    .replace("PT ", "")
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("");
  return <span className="insurance-provider-mark">{initials}</span>;
}

function ProductCard({
  product,
  saved,
  compared,
  assessment,
  onDetail,
  onSave,
  onCompare,
}: {
  product: InsuranceProduct;
  saved: boolean;
  compared: boolean;
  assessment: InsuranceAssessment | null;
  onDetail: () => void;
  onSave: () => void;
  onCompare: () => void;
}) {
  const match = productMatch(product, assessment);
  return (
    <article className="insurance-product-card">
      <div className="insurance-product-top">
        <ProviderMark product={product} />
        <div>
          <small>{product.provider}</small>
          <h3>{product.name}</h3>
          <p>{categoryLabel(product)}</p>
        </div>
        <button
          className={saved ? "insurance-save active" : "insurance-save"}
          aria-label={saved ? "Hapus dari produk tersimpan" : "Simpan produk"}
          onClick={onSave}
        >
          {saved ? "★" : "☆"}
        </button>
      </div>
      <div className="insurance-product-price">
        <span>Biaya yang dipublikasikan</span>
        <strong>{product.premiumDisplay}</strong>
        <small>{product.paymentPeriod}</small>
      </div>
      <p className="insurance-product-summary">{product.description}</p>
      <div className={`insurance-match-label ${match.label.includes("Perlu") ? "check" : ""}`}>
        {match.label}
      </div>
      <p className="insurance-match-reason">{match.reason}</p>
      <div className="insurance-card-actions">
        <button
          className={compared ? "insurance-secondary active" : "insurance-secondary"}
          onClick={onCompare}
        >
          {compared ? "Dipilih" : "Bandingkan"}
        </button>
        <button className="insurance-primary" onClick={onDetail}>
          Lihat Detail
        </button>
      </div>
    </article>
  );
}

export function Insurance(props: Props) {
  const [state, setState] = useState<InsuranceActivityState>(() =>
    loadInsuranceState(props.accountId, props.communityId),
  );
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [selectedId, setSelectedId] = useState(insuranceProducts[0].id);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [redirectProduct, setRedirectProduct] = useState<InsuranceProduct | null>(null);
  const [assessmentStep, setAssessmentStep] = useState(1);
  const [draftAssessment, setDraftAssessment] = useState<InsuranceAssessment>(
    state.assessment || {
      age: 35,
      occupation: "Petani atau peternak",
      hasDependents: false,
      hasBusiness: false,
      needs: [],
      budget: "Rp10.000–Rp25.000 per bulan",
      paymentPreference: "Bulanan",
      existingProtection: [],
    },
  );
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<InsuranceCategory | "all">("all");
  const [budgetFilter, setBudgetFilter] = useState("all");
  const [ageFilter, setAgeFilter] = useState("35");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [occupationFilter, setOccupationFilter] = useState("all");
  const [accessFilter, setAccessFilter] = useState<InsuranceAccessType | "all">("all");
  const [sort, setSort] = useState<"known-price" | "name">("known-price");
  const [literacyArticle, setLiteracyArticle] = useState(0);
  const selected = getInsuranceProduct(selectedId);

  function persist(next: InsuranceActivityState) {
    setState(next);
    saveInsuranceState(props.accountId, props.communityId, next);
  }

  function open(next: Screen) {
    setScreen(next);
    document.querySelector(".detail-content")?.scrollTo({ top: 0, behavior: "smooth" });
  }

  function viewProduct(productId: string) {
    setSelectedId(productId);
    persist({
      ...state,
      viewedProductIds: [
        productId,
        ...state.viewedProductIds.filter((item) => item !== productId),
      ].slice(0, 8),
    });
    open("detail");
  }

  function toggleSaved(productId: string) {
    const exists = state.savedProductIds.includes(productId);
    persist({
      ...state,
      savedProductIds: exists
        ? state.savedProductIds.filter((item) => item !== productId)
        : [productId, ...state.savedProductIds],
    });
    props.notify(exists ? "Produk dihapus dari daftar tersimpan" : "Produk berhasil disimpan");
  }

  function toggleCompare(productId: string) {
    if (compareIds.includes(productId)) {
      setCompareIds(compareIds.filter((item) => item !== productId));
      return;
    }
    if (compareIds.length >= 3) {
      props.notify("Maksimal tiga produk dapat dibandingkan");
      return;
    }
    setCompareIds([...compareIds, productId]);
  }

  function toggleAssessmentList(field: "needs" | "existingProtection", value: string) {
    const current = draftAssessment[field];
    setDraftAssessment({
      ...draftAssessment,
      [field]: current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    });
  }

  const filteredProducts = useMemo(() => {
    const maxBudget = budgetFilter === "all" ? null : budgetMaximum[budgetFilter];
    const age = Number(ageFilter);
    return insuranceProducts
      .filter((product) => {
        const searchMatch = `${product.name} ${product.provider} ${product.description}`
          .toLowerCase()
          .includes(query.toLowerCase());
        const categoryMatch = category === "all" || product.categories.includes(category);
        const priceMatch =
          maxBudget === null ||
          product.monthlyEquivalent === null ||
          product.monthlyEquivalent <= maxBudget;
        const ageMatch = !age || matchesAge(product, age);
        const periodMatch =
          periodFilter === "all" ||
          product.paymentPeriod.toLowerCase().includes(periodFilter.toLowerCase());
        const workKeywords = occupationFilter === "all" ? [] : occupationKeywords(occupationFilter);
        const workMatch =
          occupationFilter === "all" ||
          workKeywords.some((keyword) =>
            product.targetUsers.some((target) =>
              target.toLowerCase().includes(keyword.toLowerCase()),
            ),
          );
        const accessMatch = accessFilter === "all" || product.accessType === accessFilter;
        return (
          searchMatch &&
          categoryMatch &&
          priceMatch &&
          ageMatch &&
          periodMatch &&
          workMatch &&
          accessMatch
        );
      })
      .sort((a, b) => {
        if (sort === "name") return a.name.localeCompare(b.name);
        if (a.monthlyEquivalent === null && b.monthlyEquivalent === null)
          return a.name.localeCompare(b.name);
        if (a.monthlyEquivalent === null) return 1;
        if (b.monthlyEquivalent === null) return -1;
        return a.monthlyEquivalent - b.monthlyEquivalent;
      });
  }, [
    accessFilter,
    ageFilter,
    budgetFilter,
    category,
    occupationFilter,
    periodFilter,
    query,
    sort,
  ]);

  const assessmentProducts = useMemo(() => {
    if (!state.assessment) return [];
    const age = state.assessment.age;
    if (age > 55) {
      return insuranceProducts.filter(
        (product) =>
          product.ageMinimum !== null && product.ageMaximum !== null && matchesAge(product, age),
      );
    }
    const workKeywords = occupationKeywords(state.assessment.occupation);
    return insuranceProducts
      .filter((product) => matchesAge(product, age))
      .sort((a, b) => {
        const aNeed = a.categories.some((item) => state.assessment?.needs.includes(item)) ? 3 : 0;
        const bNeed = b.categories.some((item) => state.assessment?.needs.includes(item)) ? 3 : 0;
        const aProfile =
          (state.assessment.hasDependents && a.categories.includes("life") ? 1 : 0) +
          (state.assessment.hasBusiness &&
          a.categories.some((item) => ["business", "home"].includes(item))
            ? 1
            : 0);
        const bProfile =
          (state.assessment.hasDependents && b.categories.includes("life") ? 1 : 0) +
          (state.assessment.hasBusiness &&
          b.categories.some((item) => ["business", "home"].includes(item))
            ? 1
            : 0);
        const aWork = workKeywords.some((keyword) =>
          a.targetUsers.some((target) => target.toLowerCase().includes(keyword.toLowerCase())),
        )
          ? 1
          : 0;
        const bWork = workKeywords.some((keyword) =>
          b.targetUsers.some((target) => target.toLowerCase().includes(keyword.toLowerCase())),
        )
          ? 1
          : 0;
        return bNeed + bWork + bProfile - (aNeed + aWork + aProfile);
      });
  }, [state.assessment]);

  if (screen === "assessment") {
    const complete = () => {
      persist({ ...state, assessment: draftAssessment });
      setCategory("all");
      props.notify("Hasil kebutuhan berhasil disusun tanpa AI");
      open("catalog");
    };
    return (
      <div className="insurance-page">
        <PageHead
          title="Kenali Kebutuhan"
          subtitle={`Tahap ${assessmentStep} dari 4 · Pencocokan berbasis aturan`}
          back={() =>
            assessmentStep > 1 ? setAssessmentStep(assessmentStep - 1) : open("dashboard")
          }
        />
        <div className="insurance-steps" aria-label={`Tahap ${assessmentStep} dari 4`}>
          {[1, 2, 3, 4].map((step) => (
            <span className={step <= assessmentStep ? "active" : ""} key={step} />
          ))}
        </div>
        {assessmentStep === 1 && (
          <section className="insurance-assessment-card">
            <p className="insurance-kicker">PROFIL UMUM</p>
            <h3>Ceritakan kondisi Anda secara singkat</h3>
            <p className="insurance-supporting">
              Tidak ada NIK, alamat lengkap, rekening, atau informasi kesehatan yang diminta.
            </p>
            <label className="insurance-form-field">
              <span>Berapa usia Anda?</span>
              <input
                type="number"
                min="17"
                max="100"
                value={draftAssessment.age}
                onChange={(event) =>
                  setDraftAssessment({ ...draftAssessment, age: Number(event.target.value) })
                }
              />
            </label>
            <label className="insurance-form-field">
              <span>Apa pekerjaan Anda saat ini?</span>
              <select
                value={draftAssessment.occupation}
                onChange={(event) =>
                  setDraftAssessment({ ...draftAssessment, occupation: event.target.value })
                }
              >
                {occupations.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <YesNo
              label="Apakah memiliki tanggungan keluarga?"
              value={draftAssessment.hasDependents}
              onChange={(value) => setDraftAssessment({ ...draftAssessment, hasDependents: value })}
            />
            <YesNo
              label="Apakah memiliki usaha sendiri?"
              value={draftAssessment.hasBusiness}
              onChange={(value) => setDraftAssessment({ ...draftAssessment, hasBusiness: value })}
            />
          </section>
        )}
        {assessmentStep === 2 && (
          <section className="insurance-assessment-card">
            <p className="insurance-kicker">KEBUTUHAN PERLINDUNGAN</p>
            <h3>Risiko apa yang ingin dipersiapkan?</h3>
            <p className="insurance-supporting">Boleh memilih lebih dari satu.</p>
            <div className="insurance-option-grid">
              {needOptions.map(([value, label]) => (
                <button
                  className={draftAssessment.needs.includes(value) ? "selected" : ""}
                  onClick={() => toggleAssessmentList("needs", value)}
                  key={value}
                >
                  <Shield size={18} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </section>
        )}
        {assessmentStep === 3 && (
          <section className="insurance-assessment-card">
            <p className="insurance-kicker">KEMAMPUAN FINANSIAL</p>
            <h3>Berapa anggaran perlindungan?</h3>
            <div className="insurance-choice-list">
              {budgetOptions.map((item) => (
                <button
                  className={draftAssessment.budget === item ? "selected" : ""}
                  onClick={() => setDraftAssessment({ ...draftAssessment, budget: item })}
                  key={item}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="insurance-payment-choice">
              <span>Preferensi pembayaran</span>
              {(["Bulanan", "Tahunan"] as const).map((item) => (
                <button
                  className={draftAssessment.paymentPreference === item ? "selected" : ""}
                  onClick={() =>
                    setDraftAssessment({ ...draftAssessment, paymentPreference: item })
                  }
                  key={item}
                >
                  {item}
                </button>
              ))}
            </div>
          </section>
        )}
        {assessmentStep === 4 && (
          <section className="insurance-assessment-card">
            <p className="insurance-kicker">PERLINDUNGAN EXISTING · OPSIONAL</p>
            <h3>Apa yang sudah Anda miliki?</h3>
            <p className="insurance-supporting">Lewati bila tidak ingin menjawab.</p>
            <div className="insurance-choice-list">
              {existingOptions.map((item) => (
                <button
                  className={draftAssessment.existingProtection.includes(item) ? "selected" : ""}
                  onClick={() => toggleAssessmentList("existingProtection", item)}
                  key={item}
                >
                  {item}
                </button>
              ))}
            </div>
          </section>
        )}
        <button
          className="insurance-primary full"
          disabled={assessmentStep === 2 && !draftAssessment.needs.length}
          onClick={() => (assessmentStep < 4 ? setAssessmentStep(assessmentStep + 1) : complete())}
        >
          {assessmentStep === 4 ? "Lihat Pilihan yang Relevan" : "Lanjut"}
        </button>
      </div>
    );
  }

  if (screen === "catalog") {
    const products = state.assessment
      ? assessmentProducts.filter((item) => filteredProducts.includes(item))
      : filteredProducts;
    return (
      <div className="insurance-page">
        <PageHead
          title={state.assessment ? "Pilihan untuk Anda" : "Katalog Asuransi"}
          subtitle="Produk nyata dari sumber publik resmi"
          back={() => open("dashboard")}
        />
        {state.assessment && (
          <div className="insurance-assessment-summary">
            <Shield />
            <div>
              <strong>Pencocokan berbasis aturan, bukan AI</strong>
              <p>
                {state.assessment.occupation} · usia {state.assessment.age} tahun ·{" "}
                {state.assessment.budget}
              </p>
            </div>
            <button
              onClick={() => (
                setDraftAssessment(state.assessment!),
                setAssessmentStep(1),
                open("assessment")
              )}
            >
              Ubah
            </button>
          </div>
        )}
        <label className="insurance-search">
          <span>Cari produk atau penyedia</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Contoh: kecelakaan atau AXA"
          />
        </label>
        <details className="insurance-filter-panel">
          <summary>Filter katalog</summary>
          <div className="insurance-filter-grid">
            <Filter
              label="Kategori"
              value={category}
              onChange={(value) => setCategory(value as InsuranceCategory | "all")}
            >
              <option value="all">Semua kategori</option>
              {insuranceCategories.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.label}
                </option>
              ))}
            </Filter>
            <Filter label="Anggaran" value={budgetFilter} onChange={setBudgetFilter}>
              <option value="all">Semua anggaran</option>
              {budgetOptions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Filter>
            <Filter label="Usia peserta" value={ageFilter} onChange={setAgeFilter}>
              {["25", "35", "45", "50", "55", "60", "70"].map((item) => (
                <option value={item} key={item}>
                  {item} tahun
                </option>
              ))}
            </Filter>
            <Filter label="Pembayaran" value={periodFilter} onChange={setPeriodFilter}>
              <option value="all">Semua periode</option>
              <option value="bulanan">Bulanan</option>
              <option value="sekali">Sekali bayar</option>
              <option value="program">Mengikuti program</option>
            </Filter>
            <Filter label="Pekerjaan" value={occupationFilter} onChange={setOccupationFilter}>
              <option value="all">Semua pekerjaan</option>
              {occupations.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Filter>
            <Filter
              label="Jenis akses"
              value={accessFilter}
              onChange={(value) => setAccessFilter(value as InsuranceAccessType | "all")}
            >
              <option value="all">Semua akses</option>
              <option>Pembelian Online</option>
              <option>Cek Penawaran</option>
              <option>Informasi Pendaftaran</option>
              <option>Pendaftaran Online</option>
            </Filter>
            <Filter
              label="Urutkan"
              value={sort}
              onChange={(value) => setSort(value as "known-price" | "name")}
            >
              <option value="known-price">Premi diketahui terendah</option>
              <option value="name">Nama produk</option>
            </Filter>
          </div>
        </details>
        {compareIds.length > 0 && (
          <button className="insurance-compare-bar" onClick={() => open("compare")}>
            Bandingkan {compareIds.length} produk <Arrow />
          </button>
        )}
        <p className="insurance-results">{products.length} produk ditemukan</p>
        {products.map((product) => (
          <ProductCard
            product={product}
            assessment={state.assessment}
            saved={state.savedProductIds.includes(product.id)}
            compared={compareIds.includes(product.id)}
            onDetail={() => viewProduct(product.id)}
            onSave={() => toggleSaved(product.id)}
            onCompare={() => toggleCompare(product.id)}
            key={product.id}
          />
        ))}
        {!products.length && (
          <div className="insurance-empty">
            <span>
              <Shield size={30} />
            </span>
            <h3>Produk yang sesuai belum ditemukan</h3>
            <p>
              Kami tidak memaksakan rekomendasi. Ubah filter atau periksa persyaratan usia pada
              website resmi penyedia.
            </p>
            <button
              className="insurance-secondary"
              onClick={() => {
                setQuery("");
                setCategory("all");
                setBudgetFilter("all");
                setAgeFilter("35");
                setOccupationFilter("all");
              }}
            >
              Atur Ulang Filter
            </button>
          </div>
        )}
      </div>
    );
  }

  if (screen === "detail") {
    const match = productMatch(selected, state.assessment);
    return (
      <div className="insurance-page">
        <PageHead
          title="Detail Produk"
          subtitle={`${selected.provider} · ${selected.partnershipStatus}`}
          back={() => open("catalog")}
        />
        <section className="insurance-detail-overview">
          <ProviderMark product={selected} />
          <div>
            <p className="insurance-kicker">{categoryLabel(selected)}</p>
            <h2>{selected.name}</h2>
            <p>{selected.provider}</p>
          </div>
          <button
            className={
              state.savedProductIds.includes(selected.id)
                ? "insurance-save active"
                : "insurance-save"
            }
            onClick={() => toggleSaved(selected.id)}
            aria-label="Simpan produk"
          >
            {state.savedProductIds.includes(selected.id) ? "★" : "☆"}
          </button>
        </section>
        <div className="insurance-fact-grid">
          <Fact label="Biaya premi" value={selected.premiumDisplay} />
          <Fact label="Pembanding bulanan" value={selected.comparisonCost} />
          <Fact label="Pembayaran" value={selected.paymentPeriod} />
          <Fact label="Masa perlindungan" value={selected.coveragePeriod} />
          <Fact label="Usia masuk" value={selected.ageDisplay} />
        </div>
        {selected.id === "axa-mandiri-si-jitu-jiwa-a" && (
          <div className="insurance-commitment-note">
            <strong>Perhatikan komitmen jangka panjang</strong>
            <p>
              Masa asuransi 8 tahun dengan pembayaran berkala. Pelajari kewajiban pembayaran dan
              ketentuan penghentian pada dokumen resmi sebelum mendaftar.
            </p>
          </div>
        )}
        <InfoBlock title="Manfaat perlindungan" items={selected.benefits} />
        <InfoBlock
          title="Persyaratan"
          items={[
            `Usia peserta: ${selected.ageDisplay}`,
            "Penerimaan dan verifikasi identitas dilakukan sepenuhnya oleh penyedia.",
            "Periksa seluruh persyaratan resmi sebelum melanjutkan.",
          ]}
        />
        <InfoBlock title="Risiko yang tidak ditanggung" items={selected.exclusions} warning />
        <section className="insurance-reason-panel">
          <span>
            <Shield />
          </span>
          <div>
            <strong>{match.label}</strong>
            <p>{match.reason}</p>
          </div>
        </section>
        <section className="insurance-source-panel">
          <p className="insurance-kicker">SUMBER INFORMASI RESMI</p>
          <strong>{selected.provider}</strong>
          <p>
            Diperiksa {selected.checkedAt} · {selected.partnershipStatus}
          </p>
          <a href={selected.officialInfoUrl} target="_blank" rel="noopener noreferrer">
            Buka sumber informasi <Arrow external />
          </a>
        </section>
        {selected.alternativeUrl && (
          <div className="insurance-alternative">
            <strong>Jika halaman penawaran tidak dapat diakses</strong>
            <a href={selected.alternativeUrl} target="_blank" rel="noopener noreferrer">
              Buka katalog resmi alternatif <Arrow external />
            </a>
          </div>
        )}
        <button className="insurance-aid-link" onClick={props.openPeduli}>
          <span>
            <Shield />
          </span>
          <div>
            <strong>Ajukan Bantuan Biaya melalui RukunPeduli</strong>
            <small>Persetujuan bantuan tidak berarti sudah terdaftar asuransi.</small>
          </div>
          <Arrow />
        </button>
        <p className="insurance-legal">
          RUKUNIN tidak menerima premi, menerbitkan polis, atau memproses klaim. Ketentuan dan
          transaksi mengikuti penyedia resmi.
        </p>
        <div className="insurance-sticky-actions">
          <button className="insurance-secondary" onClick={() => toggleCompare(selected.id)}>
            Bandingkan
          </button>
          <button className="insurance-primary" onClick={() => setRedirectProduct(selected)}>
            {selected.actionLabel}
          </button>
        </div>
        {redirectProduct && (
          <RedirectSheet
            product={redirectProduct}
            close={() => setRedirectProduct(null)}
            notify={props.notify}
          />
        )}
      </div>
    );
  }

  if (screen === "compare") {
    const products = (compareIds.length ? compareIds : state.savedProductIds.slice(0, 3)).map(
      getInsuranceProduct,
    );
    const differentCategories = new Set(products.flatMap((product) => product.categories)).size > 1;
    const rows: Array<[string, (product: InsuranceProduct) => string]> = [
      ["Jenis perlindungan", categoryLabel],
      ["Perusahaan", (product) => product.provider],
      ["Premi aktual", (product) => product.premiumDisplay],
      ["Pembanding periode setara", (product) => product.comparisonCost],
      ["Periode pembayaran", (product) => product.paymentPeriod],
      ["Masa perlindungan", (product) => product.coveragePeriod],
      ["Manfaat utama", (product) => product.benefits.join(" ")],
      ["Persyaratan usia", (product) => product.ageDisplay],
      ["Pengecualian", (product) => product.exclusions.join(" ")],
      ["Akses pendaftaran", (product) => product.accessType],
    ];
    return (
      <div className="insurance-page">
        <PageHead
          title="Bandingkan Produk"
          subtitle="Maksimal tiga produk tanpa peringkat terbaik"
          back={() => open("catalog")}
        />
        {differentCategories && (
          <p className="insurance-comparison-warning">
            Produk berasal dari kategori berbeda. Fungsi, manfaat, dan biayanya tidak sepenuhnya
            setara.
          </p>
        )}
        {products.length ? (
          <div className="insurance-compare">
            <div className="insurance-compare-head">
              <span>Aspek</span>
              {products.map((product) => (
                <strong key={product.id}>{product.name}</strong>
              ))}
            </div>
            {rows.map(([label, value]) => (
              <div className="insurance-compare-row" key={label}>
                <span>{label}</span>
                {products.map((product) => (
                  <p key={product.id}>{value(product)}</p>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Belum ada produk untuk dibandingkan"
            text="Pilih dua atau tiga produk dari katalog atau Produk Tersimpan."
            actionLabel="Buka Katalog"
            action={() => open("catalog")}
          />
        )}
      </div>
    );
  }

  if (screen === "saved") {
    const savedProducts = state.savedProductIds.map(getInsuranceProduct);
    const viewedProducts = state.viewedProductIds
      .filter((id) => !state.savedProductIds.includes(id))
      .map(getInsuranceProduct);
    return (
      <div className="insurance-page">
        <PageHead
          title="Produk Tersimpan"
          subtitle="Daftar minat, bukan bukti kepemilikan atau transaksi"
          back={() => open("dashboard")}
        />
        {savedProducts.length ? (
          <>
            <div className="insurance-saved-toolbar">
              <strong>{savedProducts.length} produk tersimpan</strong>
              <button
                onClick={() => {
                  setCompareIds(savedProducts.slice(0, 3).map((item) => item.id));
                  open("compare");
                }}
              >
                Bandingkan
              </button>
            </div>
            {savedProducts.map((product) => (
              <SavedRow
                product={product}
                onDetail={() => viewProduct(product.id)}
                onRemove={() => toggleSaved(product.id)}
                key={product.id}
              />
            ))}
          </>
        ) : (
          <EmptyState
            title="Belum ada produk tersimpan"
            text="Simpan produk yang menarik agar mudah ditemukan kembali."
            actionLabel="Jelajahi Produk"
            action={() => open("catalog")}
          />
        )}
        {viewedProducts.length > 0 && (
          <>
            <h3 className="insurance-section-title">Baru dilihat</h3>
            {viewedProducts.slice(0, 4).map((product) => (
              <SavedRow
                product={product}
                onDetail={() => viewProduct(product.id)}
                onRemove={() => toggleSaved(product.id)}
                saveLabel="Simpan"
                key={product.id}
              />
            ))}
          </>
        )}
      </div>
    );
  }

  if (screen === "assistance") {
    const message = "Saya membutuhkan bantuan untuk memahami dan memilih perlindungan asuransi.";
    return (
      <div className="insurance-page">
        <PageHead
          title="Bantuan Pengurus"
          subtitle="Pendampingan informasi, bukan penjualan asuransi"
          back={() => open("dashboard")}
        />
        <section className="insurance-assistance-hero">
          <img src={BRAND_ASSETS.mascot} alt="" aria-hidden="true" />
          <div>
            <p className="insurance-kicker">BUTUH BANTUAN MEMILIH ASURANSI?</p>
            <h2>Pengurus dapat mendampingi</h2>
            <p>
              Pengurus membantu menjelaskan informasi dan membuka kanal resmi penyedia. Pengurus
              tidak membeli produk, menerbitkan polis, atau memutuskan klaim.
            </p>
          </div>
        </section>
        <div className="insurance-message-preview">
          <span>Pesan awal ke chat komunitas</span>
          <p>{message}</p>
        </div>
        <InfoBlock
          title="Batas pendampingan"
          items={[
            "Tidak meminta atau menyimpan NIK, rekening, dan data kesehatan.",
            "Tidak mengakses akun penyedia milik anggota.",
            "Tidak menjanjikan penerimaan, manfaat, atau keputusan klaim.",
          ]}
        />
        <button
          className="insurance-primary full"
          onClick={() => {
            const messages = loadMessages(props.communityId);
            saveMessages(props.communityId, [
              ...messages,
              {
                id: `insurance-help-${Date.now()}`,
                communityId: props.communityId,
                sender: props.userName,
                initials: props.userName
                  .split(" ")
                  .map((word) => word[0])
                  .join("")
                  .slice(0, 2),
                body: message,
                sentAt: Date.now(),
                own: true,
                status: "terkirim",
              },
            ]);
            persist({
              ...state,
              assistanceRequests: [
                { id: `help-${Date.now()}`, message, createdAt: Date.now() },
                ...state.assistanceRequests,
              ],
            });
            props.notify("Permintaan pendampingan dikirim ke chat komunitas");
            props.openCommunity();
          }}
        >
          Kirim Pesan ke Pengurus
        </button>
      </div>
    );
  }

  if (screen === "literacy") {
    const articles = [
      [
        "Apa itu asuransi?",
        "Asuransi membantu mengalihkan risiko tertentu kepada perusahaan asuransi dengan membayar premi sesuai perjanjian.",
      ],
      [
        "Mengapa perlindungan diperlukan?",
        "Musibah dapat mengganggu penghasilan dan tabungan. Perlindungan dipilih untuk risiko yang paling penting, bukan untuk semua hal.",
      ],
      [
        "Asuransi dan dana sosial",
        "Asuransi mengikuti polis penyedia. RukunPeduli adalah dana gotong royong komunitas dengan aturan sosial yang berbeda.",
      ],
      [
        "BPJS dan asuransi komersial",
        "BPJS adalah jaminan sosial pemerintah. Asuransi komersial adalah produk perusahaan dengan manfaat dan ketentuan polis.",
      ],
      [
        "Premi, polis, dan klaim",
        "Premi adalah biaya. Polis adalah kontrak. Klaim adalah permintaan manfaat kepada penyedia saat risiko yang ditanggung terjadi.",
      ],
      [
        "Memilih produk",
        "Mulai dari kebutuhan, kemampuan membayar, masa kontrak, manfaat, persyaratan, dan pengecualian.",
      ],
      [
        "Membaca pengecualian",
        "Pengecualian menjelaskan kejadian yang tidak ditanggung. Baca RIPLAY dan polis resmi sebelum membeli.",
      ],
      [
        "Mendaftar secara resmi",
        "Gunakan website resmi penyedia. Verifikasi identitas, pembayaran, dan penerbitan polis dilakukan di sana.",
      ],
      [
        "Saat terjadi musibah",
        "Hubungi kanal layanan penyedia yang tercantum pada polis dan ikuti daftar dokumen resmi.",
      ],
      [
        "Menghindari penipuan",
        "Jangan membayar ke rekening pribadi, periksa domain resmi, dan jangan membagikan OTP atau PIN.",
      ],
    ];
    return (
      <div className="insurance-page">
        <PageHead
          title="Belajar Asuransi"
          subtitle="Materi singkat dengan contoh sehari-hari"
          back={() => open("dashboard")}
        />
        <section className="insurance-literacy-feature">
          <img src={BRAND_ASSETS.mascot} alt="" aria-hidden="true" />
          <div>
            <p className="insurance-kicker">BELAJAR BERSAMA RUKI</p>
            <h2>Pahami sebelum memilih</h2>
            <p>Pilih perlindungan karena kebutuhan, bukan karena tergesa-gesa.</p>
          </div>
        </section>
        <div className="insurance-article-list">
          {articles.map(([title, text], index) => (
            <button
              className={literacyArticle === index ? "active" : ""}
              onClick={() => setLiteracyArticle(index)}
              key={title}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <strong>{title}</strong>
                {literacyArticle === index && <p>{text}</p>}
              </div>
              <Arrow />
            </button>
          ))}
        </div>
        <details className="insurance-faq">
          <summary>Apakah RUKUNIN menjual polis?</summary>
          <p>
            Tidak. RUKUNIN hanya membantu menemukan informasi dan membuka website resmi penyedia.
          </p>
        </details>
        <details className="insurance-faq">
          <summary>Apakah produk dengan premi rendah selalu lebih baik?</summary>
          <p>Tidak. Bandingkan manfaat, pengecualian, masa kontrak, dan kemampuan membayar.</p>
        </details>
      </div>
    );
  }

  if (screen === "about") {
    return (
      <div className="insurance-page">
        <PageHead
          title="Tentang RukunAsuransi"
          subtitle="Transparansi peran dan sumber informasi"
          back={() => open("dashboard")}
        />
        <section className="insurance-about-hero">
          <Shield size={34} />
          <h2>Community-Based Insurance Aggregator</h2>
          <p>RukunAsuransi merupakan prototipe layanan informasi dan agregasi produk asuransi.</p>
        </section>
        <InfoBlock
          title="Peran RUKUNIN"
          items={[
            "Membantu mengenali kebutuhan secara rule-based, tanpa AI.",
            "Menyajikan katalog dari sumber publik resmi.",
            "Membuka akses menuju website resmi penyedia.",
          ]}
        />
        <InfoBlock
          title="Yang tidak dilakukan RUKUNIN"
          items={[
            "Tidak menerima pembayaran premi atau menerbitkan polis.",
            "Tidak memproses perpanjangan atau klaim.",
            "Tidak menjamin penerimaan peserta atau manfaat.",
            "Tidak mengklaim sebagai mitra resmi atau diawasi OJK.",
          ]}
          warning
        />
        <div className="insurance-regulatory-note">
          <strong>Catatan pengembangan komersial</strong>
          <p>
            POJK Nomor 4 Tahun 2025 tentang Penyelenggara Agregasi Jasa Keuangan perlu menjadi dasar
            evaluasi. Model redirect tidak otomatis menghapus kewajiban perizinan atau kerja sama.
          </p>
        </div>
        <p className="insurance-legal">
          Katalog berasal dari sumber publik resmi dan belum menunjukkan kemitraan komersial. Tidak
          ada referral fee, pelacakan afiliasi, atau komisi nyata pada prototipe ini.
        </p>
      </div>
    );
  }

  const microProducts = insuranceProducts.filter((product) =>
    [
      "heksa-perisai-diri-ekstra",
      "axa-mandiri-si-jitu-jiwa-a",
      "axa-mandiri-sejahtera-30",
    ].includes(product.id),
  );
  return (
    <div className="insurance-module">
      <section className="insurance-hero aggregator">
        <div>
          <p className="insurance-kicker">PERLINDUNGAN UNTUK SEMUA</p>
          <h2>Temukan Perlindungan yang Tepat untukmu.</h2>
          <p>
            Kenali kebutuhan perlindunganmu, bandingkan produk asuransi, dan pilih sesuai kemampuan
            finansial.
          </p>
          <div className="insurance-hero-actions">
            <button onClick={() => (setAssessmentStep(1), open("assessment"))}>
              Cari Asuransi yang Sesuai <Arrow />
            </button>
            <button onClick={() => open("catalog")}>Lihat Semua Produk</button>
          </div>
        </div>
        <span>
          <Shield size={40} />
        </span>
      </section>
      <p className="insurance-disclaimer">
        RUKUNIN memfasilitasi informasi dan akses. Pendaftaran, pembayaran, polis, dan klaim
        dilakukan melalui penyedia resmi.
      </p>
      {props.role === "admin" && (
        <section className="insurance-admin-panel">
          <div>
            <p className="insurance-kicker">PENDAMPINGAN KOMUNITAS</p>
            <h3>{state.assistanceRequests.length} permintaan bantuan tercatat</h3>
            <p>Statistik berasal dari aktivitas permintaan nyata di komunitas ini.</p>
          </div>
          <button onClick={props.openCommunity}>Buka Chat</button>
        </section>
      )}
      <h3 className="insurance-section-title">Akses utama</h3>
      <div className="insurance-quick-grid aggregator">
        <button onClick={() => (setAssessmentStep(1), open("assessment"))}>
          <Shield />
          <strong>Kenali Kebutuhan</strong>
        </button>
        <button onClick={() => open("catalog")}>
          <span>⌕</span>
          <strong>Cari Asuransi</strong>
        </button>
        <button onClick={() => open("compare")}>
          <span>≋</span>
          <strong>Bandingkan Produk</strong>
        </button>
        <button onClick={() => open("literacy")}>
          <span>▤</span>
          <strong>Belajar Asuransi</strong>
        </button>
      </div>
      <div className="insurance-utility-links">
        <button onClick={() => open("saved")}>
          <span>☆</span>
          <div>
            <strong>Produk Tersimpan</strong>
            <small>{state.savedProductIds.length} produk disimpan</small>
          </div>
          <Arrow />
        </button>
        <button onClick={() => open("assistance")}>
          <span>?</span>
          <div>
            <strong>Bantuan Pengurus</strong>
            <small>Pendampingan melalui chat komunitas</small>
          </div>
          <Arrow />
        </button>
      </div>
      <h3 className="insurance-section-title">Pilih jenis perlindungan</h3>
      <div className="insurance-category-grid">
        {insuranceCategories
          .filter((item) => item.commercial)
          .map((item) => (
            <button key={item.id} onClick={() => (setCategory(item.id), open("catalog"))}>
              <Shield size={18} />
              <span>{item.label}</span>
            </button>
          ))}
      </div>
      <button
        className="insurance-social-security"
        onClick={() => (setCategory("social-security"), open("catalog"))}
      >
        <span>
          <Shield />
        </span>
        <div>
          <strong>Jaminan Sosial — BPJS</strong>
          <small>Program jaminan sosial pemerintah, terpisah dari asuransi komersial</small>
        </div>
        <Arrow />
      </button>
      <div className="insurance-section-heading">
        <h3>Pilihan Asuransi Mikro</h3>
        <button onClick={() => open("catalog")}>Lihat semua</button>
      </div>
      {microProducts.map((product) => (
        <button
          className="insurance-featured"
          key={product.id}
          onClick={() => viewProduct(product.id)}
        >
          <ProviderMark product={product} />
          <div>
            <small>{product.provider}</small>
            <strong>{product.name}</strong>
            <p>{product.premiumDisplay}</p>
          </div>
          <Arrow />
        </button>
      ))}
      <div className="insurance-theme-links">
        <button onClick={() => (setOccupationFilter("Pekerja mandiri"), open("catalog"))}>
          <strong>Perlindungan untuk Pekerja Informal</strong>
          <p>Kecelakaan, jiwa, dan jaminan sosial.</p>
          <Arrow />
        </button>
        <button onClick={() => (setCategory("business"), open("catalog"))}>
          <strong>Perlindungan Usaha dan Keluarga</strong>
          <p>Pelajari risiko usaha, rumah, dan pencari nafkah.</p>
          <Arrow />
        </button>
      </div>
      <button className="insurance-aid-link" onClick={props.openPeduli}>
        <span>
          <Shield />
        </span>
        <div>
          <strong>Bantuan Biaya Perlindungan melalui RukunPeduli</strong>
          <small>Arahkan pengajuan ke mekanisme bantuan sosial existing.</small>
        </div>
        <Arrow />
      </button>
      <button className="insurance-about-link" onClick={() => open("about")}>
        Tentang RukunAsuransi dan transparansi layanan <Arrow />
      </button>
    </div>
  );
}

function Filter({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label>
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </label>
  );
}

function YesNo({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="insurance-yes-no">
      <span>{label}</span>
      <div>
        <button className={value ? "selected" : ""} onClick={() => onChange(true)}>
          Ya
        </button>
        <button className={!value ? "selected" : ""} onClick={() => onChange(false)}>
          Tidak
        </button>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function InfoBlock({
  title,
  items,
  warning = false,
}: {
  title: string;
  items: string[];
  warning?: boolean;
}) {
  return (
    <section className={`insurance-info-block ${warning ? "warning" : ""}`}>
      <h3>{title}</h3>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function EmptyState({
  title,
  text,
  actionLabel,
  action,
}: {
  title: string;
  text: string;
  actionLabel: string;
  action: () => void;
}) {
  return (
    <div className="insurance-empty">
      <span>
        <Shield size={30} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      <button className="insurance-primary" onClick={action}>
        {actionLabel}
      </button>
    </div>
  );
}

function SavedRow({
  product,
  onDetail,
  onRemove,
  saveLabel = "Hapus",
}: {
  product: InsuranceProduct;
  onDetail: () => void;
  onRemove: () => void;
  saveLabel?: string;
}) {
  return (
    <article className="insurance-saved-row">
      <ProviderMark product={product} />
      <button className="insurance-saved-main" onClick={onDetail}>
        <small>{product.provider}</small>
        <strong>{product.name}</strong>
        <p>{product.premiumDisplay}</p>
      </button>
      <button className="insurance-saved-remove" onClick={onRemove}>
        {saveLabel}
      </button>
    </article>
  );
}

function RedirectSheet({
  product,
  close,
  notify,
}: {
  product: InsuranceProduct;
  close: () => void;
  notify: (message: string) => void;
}) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(product.actionUrl);
      notify("Tautan resmi berhasil disalin");
    } catch {
      notify(`Salin tautan: ${product.actionUrl}`);
    }
  };
  return (
    <div className="insurance-sheet-backdrop" role="presentation" onClick={close}>
      <section
        className="insurance-redirect-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="redirect-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="insurance-external-icon">
          <Arrow external />
        </span>
        <h2 id="redirect-title">Anda akan menuju website resmi penyedia.</h2>
        <p>
          RUKUNIN membantu Anda menemukan informasi produk asuransi. Pendaftaran, pembayaran, polis,
          dan klaim sepenuhnya dilakukan melalui penyedia asuransi.
        </p>
        <div className="insurance-destination">
          <ProviderMark product={product} />
          <div>
            <strong>{product.provider}</strong>
            <small>{officialDomain(product.actionUrl)}</small>
          </div>
          <Arrow external />
        </div>
        <p className="insurance-sheet-note">
          Tidak ada jawaban assessment atau informasi pribadi yang diteruskan. Kembali ke RUKUNIN
          tidak akan mengubah status pembelian atau kepesertaan.
        </p>
        <div className="insurance-sheet-actions">
          <button className="insurance-secondary" onClick={close}>
            Kembali
          </button>
          <a
            className="insurance-primary"
            href={product.actionUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Lanjutkan ke Website <Arrow external />
          </a>
        </div>
        <button className="insurance-copy-link" onClick={copy}>
          Salin Tautan
        </button>
      </section>
    </div>
  );
}
