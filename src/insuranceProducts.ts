export type InsuranceCategory =
  | "accident"
  | "life"
  | "health"
  | "agriculture"
  | "business"
  | "home"
  | "social-security";

export type InsuranceAccessType =
  | "Pembelian Online"
  | "Cek Penawaran"
  | "Informasi Pendaftaran"
  | "Pendaftaran Online";

export type InsuranceProduct = {
  id: string;
  name: string;
  provider: string;
  categories: InsuranceCategory[];
  description: string;
  premiumMinimum: number | null;
  monthlyEquivalent: number | null;
  comparisonCost: string;
  premiumDisplay: string;
  paymentPeriod: string;
  coveragePeriod: string;
  ageMinimum: number | null;
  ageMaximum: number | null;
  ageDisplay: string;
  benefits: string[];
  exclusions: string[];
  targetUsers: string[];
  officialInfoUrl: string;
  actionUrl: string;
  alternativeUrl?: string;
  accessType: InsuranceAccessType;
  actionLabel: string;
  checkedAt: string;
  partnershipStatus: "Belum Bermitra";
};

export const insuranceCategories: Array<{
  id: InsuranceCategory;
  label: string;
  short: string;
  commercial: boolean;
}> = [
  { id: "accident", label: "Kecelakaan", short: "Risiko kecelakaan", commercial: true },
  { id: "life", label: "Jiwa", short: "Perlindungan keluarga", commercial: true },
  {
    id: "health",
    label: "Kesehatan Tambahan",
    short: "Pelengkap biaya kesehatan",
    commercial: true,
  },
  {
    id: "agriculture",
    label: "Pertanian",
    short: "Risiko usaha tani",
    commercial: true,
  },
  {
    id: "business",
    label: "Usaha dan UMKM",
    short: "Aset dan kegiatan usaha",
    commercial: true,
  },
  { id: "home", label: "Rumah dan Aset", short: "Rumah tinggal dan aset", commercial: true },
  {
    id: "social-security",
    label: "Jaminan Sosial — BPJS",
    short: "Program jaminan sosial pemerintah",
    commercial: false,
  },
];

export const insuranceProducts: InsuranceProduct[] = [
  {
    id: "heksa-perisai-diri-ekstra",
    name: "Asuransi Mikro Perisai Diri Ekstra",
    provider: "PT Heksa Solution Insurance",
    categories: ["accident"],
    description:
      "Perlindungan kecelakaan mikro dengan pilihan paket dan masa perlindungan yang berbeda.",
    premiumMinimum: 5_000,
    monthlyEquivalent: null,
    comparisonCost: "Tidak dapat disetarakan; masa perlindungan berbeda menurut paket",
    premiumDisplay: "Pilihan paket mulai Rp5.000",
    paymentPeriod: "Sekali bayar, sesuai paket",
    coveragePeriod: "Berbeda menurut paket",
    ageMinimum: null,
    ageMaximum: null,
    ageDisplay: "Periksa ketentuan pada website penyedia",
    benefits: [
      "Perlindungan meninggal dunia akibat kecelakaan.",
      "Pilihan perluasan manfaat mengikuti paket yang dipilih.",
    ],
    exclusions: ["Baca pengecualian lengkap pada ringkasan informasi produk dan polis resmi."],
    targetUsers: ["pekerja informal", "petani", "pedagang", "buruh", "pengemudi"],
    officialInfoUrl:
      "https://www.heksainsurance.co.id/product/detail/asuransi-mikro-perisai-diri-ekstra/",
    actionUrl: "https://store.heksainsurance.co.id/perisaidiriextra/beli",
    accessType: "Pembelian Online",
    actionLabel: "Lanjut ke Website Asuransi",
    checkedAt: "24 Juni 2025",
    partnershipStatus: "Belum Bermitra",
  },
  {
    id: "axa-mandiri-si-jitu-jiwa-a",
    name: "Asuransi Mandiri Mikro Jiwa Terlindungi (Si Jitu) — Jiwa A",
    provider: "AXA Mandiri",
    categories: ["life"],
    description:
      "Asuransi jiwa mikro dengan pembayaran berkala dan komitmen masa asuransi delapan tahun.",
    premiumMinimum: 25_000,
    monthlyEquivalent: 25_000,
    comparisonCost: "Rp25.000 per bulan",
    premiumDisplay: "Rp25.000 per bulan",
    paymentPeriod: "Bulanan",
    coveragePeriod: "8 tahun",
    ageMinimum: 18,
    ageMaximum: 50,
    ageDisplay: "18–50 tahun",
    benefits: ["Santunan meninggal dunia hingga Rp12.500.000 sesuai ketentuan polis."],
    exclusions: ["Baca pengecualian lengkap pada ringkasan informasi produk dan polis resmi."],
    targetUsers: ["pencari nafkah", "pedagang", "buruh", "karyawan", "pekerja mandiri"],
    officialInfoUrl:
      "https://www.axa-mandiri.co.id/asuransi-mandiri-mikro-jiwa-terlindungi-si-jitu",
    actionUrl:
      "https://lakupandai.axa-mandiri.co.id/in/web/now/plan-detail-sijitu?order_now=1&productCode=AMMSJT1",
    accessType: "Pembelian Online",
    actionLabel: "Daftar di Website Resmi",
    checkedAt: "24 Juni 2025",
    partnershipStatus: "Belum Bermitra",
  },
  {
    id: "axa-mandiri-sejahtera-30",
    name: "Asuransi Mandiri Mikro Sejahtera 30",
    provider: "AXA Mandiri",
    categories: ["life", "accident", "health"],
    description:
      "Perlindungan jiwa, kecelakaan, cacat tetap akibat kecelakaan, dan santunan rawat inap.",
    premiumMinimum: 25_000,
    monthlyEquivalent: 2_084,
    comparisonCost: "Setara sekitar Rp2.084/bulan; pembayaran aktual Rp25.000 sekali bayar",
    premiumDisplay: "Rp25.000 sekali bayar",
    paymentPeriod: "Sekali bayar",
    coveragePeriod: "1 tahun",
    ageMinimum: 18,
    ageMaximum: 55,
    ageDisplay: "18–55 tahun",
    benefits: [
      "Santunan meninggal dunia sesuai ketentuan.",
      "Manfaat kecelakaan dan cacat tetap akibat kecelakaan.",
      "Santunan rawat inap sesuai ketentuan paket.",
    ],
    exclusions: ["Baca pengecualian lengkap pada ringkasan informasi produk dan polis resmi."],
    targetUsers: ["pekerja informal", "pedagang", "buruh", "pekerja mandiri"],
    officialInfoUrl: "https://www.axa-mandiri.co.id/asuransi-mandiri-mikro-sejahtera",
    actionUrl: "https://lakupandai.axa-mandiri.co.id/web/now//plan-detail?productCode=SJTR30LV",
    accessType: "Pembelian Online",
    actionLabel: "Daftar di Website Resmi",
    checkedAt: "24 Juni 2025",
    partnershipStatus: "Belum Bermitra",
  },
  {
    id: "axa-smartbusiness",
    name: "SmartBusiness",
    provider: "PT AXA Insurance Indonesia",
    categories: ["business"],
    description:
      "Perlindungan usaha dari berbagai risiko sesuai paket, hasil penawaran, dan ketentuan polis.",
    premiumMinimum: null,
    monthlyEquivalent: null,
    comparisonCost: "Perlu cek penawaran resmi",
    premiumDisplay: "Sesuai hasil penawaran penyedia",
    paymentPeriod: "Periksa pada penawaran resmi",
    coveragePeriod: "Periksa ketentuan pada website penyedia",
    ageMinimum: null,
    ageMaximum: null,
    ageDisplay: "Periksa ketentuan pada website penyedia",
    benefits: ["Perlindungan usaha dari risiko tertentu sesuai paket dan ketentuan polis."],
    exclusions: ["Periksa pengecualian pada penawaran dan polis resmi penyedia."],
    targetUsers: ["pedagang", "pelaku UMKM", "pemilik usaha"],
    officialInfoUrl: "https://www.axa.co.id/beli-online",
    actionUrl: "https://mypage.axa.co.id/smartbusiness/quote/step1",
    alternativeUrl: "https://www.axa.co.id/beli-online",
    accessType: "Cek Penawaran",
    actionLabel: "Cek Premi di Website Penyedia",
    checkedAt: "24 Juni 2025",
    partnershipStatus: "Belum Bermitra",
  },
  {
    id: "axa-smarthome",
    name: "SmartHome",
    provider: "PT AXA Insurance Indonesia",
    categories: ["home"],
    description:
      "Perlindungan rumah tinggal dari risiko tertentu sesuai paket, hasil penawaran, dan polis.",
    premiumMinimum: null,
    monthlyEquivalent: null,
    comparisonCost: "Perlu cek penawaran resmi",
    premiumDisplay: "Sesuai hasil penawaran penyedia",
    paymentPeriod: "Periksa pada penawaran resmi",
    coveragePeriod: "Periksa ketentuan pada website penyedia",
    ageMinimum: null,
    ageMaximum: null,
    ageDisplay: "Periksa ketentuan pada website penyedia",
    benefits: ["Perlindungan rumah tinggal dari risiko tertentu sesuai ketentuan paket."],
    exclusions: ["Periksa pengecualian pada penawaran dan polis resmi penyedia."],
    targetUsers: ["pemilik rumah", "keluarga", "pemilik aset"],
    officialInfoUrl: "https://www.axa.co.id/beli-online",
    actionUrl: "https://mypage.axa.co.id/smarthome/quote/step1",
    alternativeUrl: "https://www.axa.co.id/beli-online",
    accessType: "Cek Penawaran",
    actionLabel: "Cek Premi di Website Penyedia",
    checkedAt: "24 Juni 2025",
    partnershipStatus: "Belum Bermitra",
  },
  {
    id: "jasindo-autp",
    name: "Asuransi Usaha Tani Padi (AUTP)",
    provider: "Asuransi Jasindo dan instansi pemerintah terkait",
    categories: ["agriculture"],
    description:
      "Program perlindungan bagi petani padi yang memenuhi ketentuan wilayah, periode, dan pendaftaran.",
    premiumMinimum: null,
    monthlyEquivalent: null,
    comparisonCost: "Tidak dapat disetarakan; mengikuti ketentuan program",
    premiumDisplay: "Mengikuti ketentuan program dan bantuan premi yang berlaku",
    paymentPeriod: "Mengikuti periode program",
    coveragePeriod: "Mengikuti musim tanam dan ketentuan program",
    ageMinimum: null,
    ageMaximum: null,
    ageDisplay: "Periksa persyaratan program",
    benefits: [
      "Perlindungan gagal panen akibat banjir, kekeringan, dan organisme pengganggu tanaman sesuai persyaratan.",
    ],
    exclusions: ["Periksa ketentuan program pada sumber resmi dan petugas setempat."],
    targetUsers: ["petani", "petani padi", "kelompok tani"],
    officialInfoUrl: "https://psp.pertanian.go.id/faq/kategori/14",
    actionUrl: "https://psp.pertanian.go.id/faq/kategori/14",
    accessType: "Informasi Pendaftaran",
    actionLabel: "Lihat Cara Pendaftaran",
    checkedAt: "24 Juni 2025",
    partnershipStatus: "Belum Bermitra",
  },
  {
    id: "bpjs-ketenagakerjaan-bpu",
    name: "BPJS Ketenagakerjaan Bukan Penerima Upah (BPU)",
    provider: "BPJS Ketenagakerjaan",
    categories: ["social-security"],
    description:
      "Jaminan sosial bagi pekerja mandiri dan pekerja informal sesuai program yang dipilih.",
    premiumMinimum: null,
    monthlyEquivalent: null,
    comparisonCost: "Perlu cek iuran berdasarkan program dan dasar penghasilan",
    premiumDisplay: "Iuran mengikuti program, dasar penghasilan, dan ketentuan resmi",
    paymentPeriod: "Mengikuti program yang dipilih",
    coveragePeriod: "Selama kepesertaan memenuhi ketentuan",
    ageMinimum: null,
    ageMaximum: null,
    ageDisplay: "Periksa persyaratan resmi BPJS Ketenagakerjaan",
    benefits: [
      "Jaminan Kecelakaan Kerja.",
      "Jaminan Kematian.",
      "Jaminan Hari Tua sesuai kepesertaan.",
    ],
    exclusions: ["Ketentuan manfaat mengikuti program dan peraturan resmi yang berlaku."],
    targetUsers: ["pekerja mandiri", "petani", "pedagang", "pengemudi", "pekerja informal"],
    officialInfoUrl: "https://www.bpjsketenagakerjaan.go.id/bukan-penerima-upah.html",
    actionUrl: "https://www.bpjsketenagakerjaan.go.id/bpu",
    accessType: "Pendaftaran Online",
    actionLabel: "Daftar di Website Resmi",
    checkedAt: "24 Juni 2025",
    partnershipStatus: "Belum Bermitra",
  },
];

export function getInsuranceProduct(productId: string) {
  return insuranceProducts.find((product) => product.id === productId) || insuranceProducts[0];
}

export function officialDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "website resmi penyedia";
  }
}
