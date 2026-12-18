const INITIAL_BALANCE = 2500000;

const BILL_DATA = {
  pln: {
    "512345678901": { name: "Rina Kusuma", address: "Jl. Melati No. 12, Tangerang", period: "Desember 2026", amount: 245000, fine: 0, due: "2026-12-25", paid: false },
    "512345678902": { name: "Budi Santoso", address: "Jl. Kenanga No. 5, Pamulang", period: "Desember 2026", amount: 310000, fine: 15000, due: "2026-12-20", paid: false },
    "512345678903": { name: "Siti Aminah", address: "Jl. Mawar No. 88, Ciputat", period: "Desember 2026", amount: 185000, fine: 0, due: "2026-12-27", paid: false },
    "512345678904": { name: "Dedi Kurniawan", address: "Jl. Anggrek No. 3, Serpong", period: "Desember 2026", amount: 420000, fine: 25000, due: "2026-12-18", paid: false },
    "512345678905": { name: "Maya Putri", address: "Jl. Dahlia No. 19, BSD", period: "Desember 2026", amount: 275000, fine: 0, due: "2026-12-29", paid: false }
  },
  pdam: {
    "8800112233": { name: "Dewi Lestari", address: "Perum Griya Asri Blok B2", period: "Desember 2026", amount: 120000, fine: 0, due: "2026-12-28", paid: false },
    "8800112244": { name: "Hendra Wijaya", address: "Jl. Raya Puspiptek No. 41", period: "Desember 2026", amount: 165000, fine: 10000, due: "2026-12-21", paid: false },
    "8800112255": { name: "Nadia Rahma", address: "Jl. Cendana No. 7", period: "Desember 2026", amount: 98000, fine: 0, due: "2026-12-30", paid: false }
  },
  internet: {
    "110022334455": { name: "Andi Pratama", address: "Jl. Merpati No. 14", period: "Desember 2026", amount: 375000, fine: 0, due: "2026-12-22", paid: false },
    "110022334466": { name: "Lia Marlina", address: "Jl. Rajawali No. 2", period: "Desember 2026", amount: 450000, fine: 20000, due: "2026-12-19", paid: false },
    "110022334477": { name: "Rizky Hakim", address: "Jl. Flamboyan No. 9", period: "Desember 2026", amount: 325000, fine: 0, due: "2026-12-26", paid: false }
  },
  seminar: {
    "SEM2026A1": { name: "Workshop Frontend Modern", address: "Aula Kampus Utama", period: "Januari 2027", amount: 100000, fine: 0, due: "2027-01-10", paid: false },
    "EVT-AI-2026": { name: "Seminar AI & Etika Digital", address: "Auditorium Lt. 4", period: "Januari 2027", amount: 75000, fine: 0, due: "2027-01-15", paid: false }
  }
};

const TUITION_DATA = {
  "231011403015": {
    name: "Lovita Rosiyane Endang",
    items: [
      { id: 1, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-1", amount: 600000, paid: true },
      { id: 2, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-2", amount: 600000, paid: true },
      { id: 3, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-3", amount: 600000, paid: false },
      { id: 4, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-4", amount: 600000, paid: false },
      { id: 5, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-5", amount: 600000, paid: false },
      { id: 6, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-6", amount: 600000, paid: false }
    ]
  },
  "231011403016": {
    name: "Imas Rahmawati",
    items: [
      { id: 1, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-1", amount: 550000, paid: true },
      { id: 2, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-2", amount: 550000, paid: false },
      { id: 3, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-3", amount: 550000, paid: false },
      { id: 4, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-4", amount: 550000, paid: false },
      { id: 5, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-5", amount: 550000, paid: false },
      { id: 6, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-6", amount: 550000, paid: false },
      { id: 7, desc: "Biaya Praktikum Lab", amount: 300000, paid: false }
    ]
  },
  "231011403017": {
    name: "Rafli Rahmat",
    items: [
      { id: 1, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-1", amount: 650000, paid: false },
      { id: 2, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-2", amount: 650000, paid: false },
      { id: 3, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-3", amount: 650000, paid: false },
      { id: 4, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-4", amount: 650000, paid: false },
      { id: 5, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-5", amount: 650000, paid: false },
      { id: 6, desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-6", amount: 650000, paid: false }
    ]
  }
};

const INVOICE_CODES = {
  "986248962486438": {
    code: "986248962486438",
    nim: "231011403015",
    student: "Lovita Rosiyane Endang",
    desc: "Tagihan UTS",
    semester: "20252",
    amount: 450000,
    paid: false
  }
};

const PROVIDERS = [
  { name: "Telkomsel", prefixes: ["0811", "0812", "0813", "0821", "0822", "0852", "0853"] },
  { name: "XL Axiata", prefixes: ["0817", "0818", "0819", "0859", "0877", "0878"] },
  { name: "Indosat", prefixes: ["0814", "0815", "0816", "0855", "0856", "0857"] },
  { name: "Tri (3)", prefixes: ["0895", "0896", "0897", "0898", "0899"] },
  { name: "Smartfren", prefixes: ["0881", "0882", "0883", "0884", "0885", "0886", "0887", "0888", "0889"] },
  { name: "Axis", prefixes: ["0831", "0832", "0833", "0838"] }
];

const DATA_PACKAGES = [
  { id: "pkg1", name: "Harian 5GB (3 Hari)", price: 20000 },
  { id: "pkg2", name: "Mingguan 15GB (7 Hari)", price: 45000 },
  { id: "pkg3", name: "Bulanan 35GB (30 Hari)", price: 95000 }
];
