let state = loadState();
let pendingCheckout = null;
let selectedMethod = null;
let qrisTimerId = null;
let lastReceipt = null;

let topupMode = "pulsa";
let selectedProvider = "Telkomsel";
let selectedNominal = 25000;
let selectedPackage = null;
let activeNim = "231011403015";

const formatIDR = (n) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add("hidden"), 2600);
}

function switchTab(tab) {
  document.querySelectorAll(".spa-section").forEach((s) => s.classList.add("hidden"));
  document.getElementById(`section-${tab}`)?.classList.remove("hidden");
  document.querySelectorAll(".tab-btn").forEach((b) => {
    const isActive = b.dataset.tab === tab;
    b.classList.toggle("active", isActive);
    b.setAttribute("aria-selected", String(isActive));
  });
  if (tab === "history") renderHistory();
}

function renderDashboard() {
  document.getElementById("saldoDisplay").textContent = formatIDR(state.balance);
}

/* ---------------- TAGIHAN UMUM ---------------- */
function isBillPaid(category, id) {
  return Boolean(BILL_DATA[category]?.[id]?.paid || state.paidBills[`${category}:${id}`]);
}

document.getElementById("billForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const category = document.getElementById("billCategory").value;
  const id = document.getElementById("billIdInput").value.trim().toUpperCase();
  const errEl = document.getElementById("billError");
  const resEl = document.getElementById("billResult");

  const validPattern = category === "seminar" ? /^[A-Z0-9-]{4,12}$/ : /^\d{8,12}$/;
  if (!validPattern.test(id)) {
    errEl.textContent = category === "seminar"
      ? "Kode seminar harus 4–12 karakter alfanumerik."
      : "Nomor pelanggan harus 8–12 digit angka.";
    errEl.classList.remove("hidden");
    return;
  }
  errEl.classList.add("hidden");

  resEl.classList.remove("hidden");
  resEl.innerHTML = `<div class="bg-white rounded-2xl p-6 border text-sm text-slate-500"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Memeriksa tagihan...</div>`;

  setTimeout(() => {
    const data = BILL_DATA[category]?.[id];
    if (!data) {
      resEl.innerHTML = `<div class="bg-white rounded-2xl p-6 border text-rose-600 text-sm">Nomor pelanggan tidak ditemukan pada data simulasi.</div>`;
      return;
    }
    const paid = isBillPaid(category, id);
    const total = data.amount + data.fine;

    resEl.innerHTML = `
      <div class="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="text-xs uppercase font-bold text-teal-700">${category} • ${id}</span>
            <h3 class="text-lg font-bold">${data.name}</h3>
            <p class="text-xs text-slate-500">${data.address} — Periode ${data.period}</p>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-semibold ${paid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}">
            ${paid ? "Lunas" : "Belum Lunas"}
          </span>
        </div>
        <div class="grid sm:grid-cols-3 gap-3 text-sm bg-slate-50 p-4 rounded-xl border">
          <div><span class="text-slate-500 block text-xs">Pokok</span><strong>${formatIDR(data.amount)}</strong></div>
          <div><span class="text-slate-500 block text-xs">Denda</span><strong>${formatIDR(data.fine)}</strong></div>
          <div><span class="text-slate-500 block text-xs">Jatuh Tempo</span><strong>${data.due}</strong></div>
        </div>
        <div class="flex items-center justify-between pt-2">
          <div>
            <span class="text-xs text-slate-500">Total Bayar</span>
            <div class="text-2xl font-bold text-teal-700">${formatIDR(total)}</div>
          </div>
          <button type="button" id="btnPayBill" ${paid ? "disabled" : ""} class="px-5 py-2.5 rounded-xl font-semibold ${paid ? "bg-slate-200 text-slate-500 cursor-not-allowed" : "bg-teal-600 text-white hover:bg-teal-700"}">
            ${paid ? "Sudah Lunas" : "Bayar Tagihan"}
          </button>
        </div>
      </div>
    `;

    if (!paid) {
      document.getElementById("btnPayBill").addEventListener("click", () => {
        openPaymentModal({
          category: "Tagihan",
          title: `${category.toUpperCase()} - ${id}`,
          subtitle: `${data.name} (${data.period})`,
          amount: total,
          onSuccess: () => {
            state.paidBills[`${category}:${id}`] = true;
            saveState(state);
            document.getElementById("billForm").dispatchEvent(new Event("submit"));
          }
        });
      });
    }
  }, 850);
});

/* ---------------- BIAYA KULIAH / SPP ---------------- */
function isTuitionPaid(nim, itemId, defaultPaid) {
  return Boolean(defaultPaid || state.paidTuition[`${nim}:${itemId}`]);
}

document.getElementById("nimForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const nim = document.getElementById("nimInput").value.trim();
  const errEl = document.getElementById("nimError");
  const listBox = document.getElementById("tuitionListBox");

  if (!/^\d{12}$/.test(nim)) {
    errEl.textContent = "NIM harus 12 digit angka.";
    errEl.classList.remove("hidden");
    return;
  }
  errEl.classList.add("hidden");

  const student = TUITION_DATA[nim];
  if (!student) {
    listBox.classList.remove("hidden");
    listBox.innerHTML = `<div class="bg-white rounded-2xl p-6 border text-rose-600 text-sm">NIM ${nim} tidak terdaftar.</div>`;
    return;
  }

  activeNim = nim;
  renderTuitionList();
});

function renderTuitionList() {
  const student = TUITION_DATA[activeNim];
  if (!student) return;
  const listBox = document.getElementById("tuitionListBox");
  listBox.classList.remove("hidden");

  const rows = student.items.map((item, idx) => {
    const paid = isTuitionPaid(activeNim, item.id, item.paid);
    return `
      <tr class="border-b">
        <td class="py-3 px-3">${idx + 1}</td>
        <td class="py-3 px-3">${item.desc}</td>
        <td class="py-3 px-3 text-right font-medium">${formatIDR(item.amount)}</td>
        <td class="py-3 px-3 text-center">
          <span class="px-2.5 py-0.5 rounded-full text-xs ${paid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}">
            ${paid ? "Lunas" : "Belum Lunas"}
          </span>
        </td>
        <td class="py-3 px-3 text-center">
          <input type="checkbox" class="tuition-check rounded cursor-pointer" data-id="${item.id}" data-amount="${item.amount}" ${paid ? "disabled" : ""} />
        </td>
      </tr>
    `;
  }).join("");

  listBox.innerHTML = `
    <div class="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
      <div class="flex flex-wrap justify-between gap-2">
        <div>
          <h3 class="font-bold text-lg">${student.name}</h3>
          <p class="text-xs text-slate-500">NIM: ${activeNim}</p>
        </div>
        <div class="text-right">
          <span class="text-xs text-slate-500">Total Terpilih</span>
          <div id="tuitionTotal" class="text-xl font-bold text-teal-700">Rp 0</div>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-slate-600 border-b">
            <tr>
              <th class="py-2 px-3">No</th>
              <th class="py-2 px-3">Deskripsi</th>
              <th class="py-2 px-3 text-right">Jumlah</th>
              <th class="py-2 px-3 text-center">Status</th>
              <th class="py-2 px-3 text-center">Pilih</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="flex justify-end">
        <button type="button" id="btnPayTuition" class="px-5 py-2.5 rounded-xl bg-teal-600 text-white font-semibold hover:bg-teal-700">
          Bayar Cicilan Terpilih
        </button>
      </div>
    </div>
  `;

  const updateTotal = () => {
    const sum = [...document.querySelectorAll(".tuition-check:checked")].reduce((acc, el) => acc + Number(el.dataset.amount), 0);
    document.getElementById("tuitionTotal").textContent = formatIDR(sum);
    return sum;
  };

  listBox.querySelectorAll(".tuition-check").forEach((cb) => cb.addEventListener("change", updateTotal));

  document.getElementById("btnPayTuition").addEventListener("click", () => {
    const checked = [...document.querySelectorAll(".tuition-check:checked")];
    if (!checked.length) {
      showToast("Pilih minimal 1 cicilan yang belum lunas.");
      return;
    }
    const total = checked.reduce((acc, el) => acc + Number(el.dataset.amount), 0);
    const ids = checked.map((el) => Number(el.dataset.id));

    openPaymentModal({
      category: "SPP",
      title: `SPP NIM ${activeNim} (${ids.length} cicilan)`,
      subtitle: student.name,
      amount: total,
      onSuccess: () => {
        ids.forEach((id) => { state.paidTuition[`${activeNim}:${id}`] = true; });
        saveState(state);
        renderTuitionList();
      }
    });
  });
}

document.getElementById("invoiceCodeForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const code = document.getElementById("invoiceCodeInput").value.trim();
  const errEl = document.getElementById("invoiceError");
  const box = document.getElementById("invoiceDetailBox");

  const inv = INVOICE_CODES[code];
  if (!inv) {
    errEl.textContent = "Kode tagihan tidak ditemukan.";
    errEl.classList.remove("hidden");
    box.classList.add("hidden");
    return;
  }
  errEl.classList.add("hidden");
  const paid = Boolean(inv.paid || state.paidInvoices[code]);

  box.classList.remove("hidden");
  box.innerHTML = `
    <div class="bg-white rounded-2xl p-5 border flex flex-wrap items-center justify-between gap-4 text-sm">
      <div>
        <div class="text-xs text-slate-500">Kode Tagihan: <strong>${inv.code}</strong></div>
        <div class="font-bold">${inv.desc} — Semester ${inv.semester}</div>
        <div class="text-xs text-slate-500">${inv.student} (${inv.nim}) • ${paid ? "Lunas" : "Belum Lunas"}</div>
      </div>
      <div class="flex items-center gap-3">
        <strong class="text-lg text-teal-700">${formatIDR(inv.amount)}</strong>
        <button type="button" id="btnPayInvoice" ${paid ? "disabled" : ""} class="px-4 py-2 rounded-xl text-xs font-semibold ${paid ? "bg-slate-200 text-slate-500" : "bg-teal-600 text-white hover:bg-teal-700"}">
          ${paid ? "Lunas" : "Bayar"}
        </button>
      </div>
    </div>
  `;

  if (!paid) {
    document.getElementById("btnPayInvoice").addEventListener("click", () => {
      openPaymentModal({
        category: "SPP",
        title: `${inv.desc} (${inv.code})`,
        subtitle: `${inv.student} • Sem ${inv.semester}`,
        amount: inv.amount,
        onSuccess: () => {
          state.paidInvoices[code] = true;
          saveState(state);
          document.getElementById("invoiceCodeForm").dispatchEvent(new Event("submit"));
        }
      });
    });
  }
});

/* ---------------- PULSA & PAKET DATA ---------------- */
function detectProvider(phone) {
  for (const p of PROVIDERS) {
    if (p.prefixes.some((pre) => phone.startsWith(pre))) return p.name;
  }
  return null;
}

function renderTopupOptions() {
  const pGrid = document.getElementById("providerGrid");
  pGrid.innerHTML = PROVIDERS.map((p) => `
    <button type="button" data-provider="${p.name}" class="provider-card p-3 rounded-xl border text-xs text-center ${p.name === selectedProvider ? "active" : ""}">
      ${p.name}
    </button>
  `).join("");
  pGrid.querySelectorAll(".provider-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedProvider = btn.dataset.provider;
      renderTopupOptions();
    });
  });

  const pkgGrid = document.getElementById("packageGrid");
  pkgGrid.innerHTML = DATA_PACKAGES.map((pkg) => `
    <button type="button" data-pkg="${pkg.id}" class="pkg-card p-3 rounded-xl border text-left text-xs ${selectedPackage?.id === pkg.id ? "active" : ""}">
      <div class="font-semibold">${pkg.name}</div>
      <div class="text-teal-700 mt-1">${formatIDR(pkg.price)}</div>
    </button>
  `).join("");
  pkgGrid.querySelectorAll(".pkg-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedPackage = DATA_PACKAGES.find((x) => x.id === btn.dataset.pkg);
      renderTopupOptions();
    });
  });
}

document.getElementById("phoneInput").addEventListener("input", (e) => {
  const val = e.target.value.replace(/\D/g, "");
  e.target.value = val;
  const prov = detectProvider(val);
  const label = document.getElementById("detectedProvider");
  if (prov) {
    selectedProvider = prov;
    label.textContent = `Terdeteksi: ${prov}`;
    renderTopupOptions();
  } else {
    label.textContent = "";
  }
});

document.querySelectorAll("[data-sample-phone]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = document.getElementById("phoneInput");
    input.value = btn.dataset.samplePhone;
    input.dispatchEvent(new Event("input"));
  });
});

document.getElementById("modePulsa").addEventListener("click", () => {
  topupMode = "pulsa";
  document.getElementById("pulsaNominalBox").classList.remove("hidden");
  document.getElementById("dataPackageBox").classList.add("hidden");
  document.getElementById("modePulsa").className = "flex-1 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold";
  document.getElementById("modeData").className = "flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold";
});

document.getElementById("modeData").addEventListener("click", () => {
  topupMode = "data";
  document.getElementById("pulsaNominalBox").classList.add("hidden");
  document.getElementById("dataPackageBox").classList.remove("hidden");
  document.getElementById("modeData").className = "flex-1 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold";
  document.getElementById("modePulsa").className = "flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold";
});

document.querySelectorAll(".nom-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nom-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedNominal = Number(btn.dataset.nominal);
    document.getElementById("customNominalInput").value = "";
  });
});

document.getElementById("topupForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const phone = document.getElementById("phoneInput").value.trim();
  const errEl = document.getElementById("phoneError");

  if (!/^08\d{8,11}$/.test(phone)) {
    errEl.textContent = "Nomor HP harus mulai 08 dan panjang 10–13 digit.";
    errEl.classList.remove("hidden");
    return;
  }
  errEl.classList.add("hidden");

  let amount = selectedNominal;
  let label = `Pulsa ${selectedProvider} ${formatIDR(amount)}`;

  if (topupMode === "pulsa") {
    const custom = Number(document.getElementById("customNominalInput").value);
    if (custom >= 5000) amount = custom;
    label = `Pulsa ${selectedProvider} ${formatIDR(amount)}`;
  } else {
    if (!selectedPackage) {
      showToast("Pilih paket data terlebih dahulu.");
      return;
    }
    amount = selectedPackage.price;
    label = `${selectedProvider} - ${selectedPackage.name}`;
  }

  openPaymentModal({
    category: "Pulsa/Data",
    title: label,
    subtitle: `Tujuan: ${phone}`,
    amount
  });
});

/* ---------------- PEMBAYARAN (VA, QRIS, TELLER) ---------------- */
function refreshBalanceWarning() {
  const warn = document.getElementById("balanceWarning");
  const useBalance = document.getElementById("payUsingBalance").checked;
  const btn = document.getElementById("btnConfirmPay");
  if (!pendingCheckout) return;

  if (useBalance && state.balance < pendingCheckout.amount) {
    warn.textContent = `Saldo simulasi (${formatIDR(state.balance)}) kurang dari tagihan (${formatIDR(pendingCheckout.amount)}). Lepas centang "Potong saldo simulasi" atau Top Up di Dashboard.`;
    warn.classList.remove("hidden");
    btn.disabled = true;
    btn.classList.add("opacity-60", "cursor-not-allowed");
  } else {
    warn.classList.add("hidden");
    btn.disabled = false;
    btn.classList.remove("opacity-60", "cursor-not-allowed");
  }
}

function openPaymentModal(payload) {
  pendingCheckout = payload;
  selectedMethod = null;
  clearInterval(qrisTimerId);

  document.getElementById("methodError").classList.add("hidden");
  document.getElementById("methodInstruction").classList.add("hidden");
  document.querySelectorAll(".method-btn").forEach((b) => b.classList.remove("active"));

  document.getElementById("checkoutSummary").innerHTML = `
    <div class="font-bold">${payload.title}</div>
    <div class="text-xs text-slate-500">${payload.subtitle}</div>
    <div class="text-lg font-bold text-teal-700 pt-1">${formatIDR(payload.amount)}</div>
  `;

  refreshBalanceWarning();

  const modal = document.getElementById("paymentModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closePaymentModal() {
  clearInterval(qrisTimerId);
  const modal = document.getElementById("paymentModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

document.getElementById("payUsingBalance").addEventListener("change", refreshBalanceWarning);

document.querySelectorAll(".method-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    selectedMethod = btn.dataset.method;
    document.getElementById("methodError").classList.add("hidden");
    document.querySelectorAll(".method-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const box = document.getElementById("methodInstruction");
    box.classList.remove("hidden");
    clearInterval(qrisTimerId);

    if (selectedMethod === "VA") {
      const va = "8808" + Math.floor(1000000000 + Math.random() * 9000000000);
      box.innerHTML = `<div><strong>Virtual Account (BCA/BNI/Mandiri):</strong> <span class="font-mono">${va}</span></div><p class="text-slate-600">Transfer sesuai nominal sebelum batas waktu simulasi.</p>`;
    } else if (selectedMethod === "QRIS") {
      let sisa = 300;
      box.innerHTML = `<div class="flex items-center justify-between"><strong>QRIS BayarKita</strong><span id="qrisTimer" class="font-mono text-rose-600">05:00</span></div><div id="qrCanvas" class="my-2 flex justify-center"></div>`;
      if (window.QRCode) new QRCode(document.getElementById("qrCanvas"), { text: `BAYARKITA-${pendingCheckout.amount}-${Date.now()}`, width: 132, height: 132 });
      qrisTimerId = setInterval(() => {
        sisa -= 1;
        const m = String(Math.floor(sisa / 60)).padStart(2, "0");
        const s = String(sisa % 60).padStart(2, "0");
        const t = document.getElementById("qrisTimer");
        if (t) t.textContent = `${m}:${s}`;
        if (sisa <= 0) clearInterval(qrisTimerId);
      }, 1000);
    } else {
      const code = "TLR-" + Math.floor(100000 + Math.random() * 900000);
      box.innerHTML = `<div><strong>Kode Teller / Kasir:</strong> <span class="font-mono">${code}</span></div><p class="text-slate-600">Tunjukkan di Gerai Mitra BayarKita (Pamulang, Ciputat, BSD).</p>`;
    }
  });
});

document.getElementById("btnConfirmPay").addEventListener("click", () => {
  if (!pendingCheckout) return;
  if (!selectedMethod) {
    const err = document.getElementById("methodError");
    err.textContent = "Pilih salah satu metode pembayaran terlebih dahulu.";
    err.classList.remove("hidden");
    return;
  }

  const useBalance = document.getElementById("payUsingBalance").checked;
  if (useBalance && state.balance < pendingCheckout.amount) {
    refreshBalanceWarning();
    return;
  }

  document.getElementById("paySpinner").classList.remove("hidden");
  document.getElementById("payBtnText").textContent = "Memproses pembayaran...";
  document.getElementById("btnConfirmPay").disabled = true;

  setTimeout(() => {
    if (useBalance) state.balance -= pendingCheckout.amount;

    const tx = {
      id: "BK-" + Date.now().toString().slice(-6),
      category: pendingCheckout.category,
      title: pendingCheckout.title,
      subtitle: pendingCheckout.subtitle,
      method: selectedMethod,
      amount: pendingCheckout.amount,
      date: new Date().toLocaleString("id-ID")
    };

    state.history.unshift(tx);
    if (typeof pendingCheckout.onSuccess === "function") pendingCheckout.onSuccess();
    saveState(state);

    document.getElementById("paySpinner").classList.add("hidden");
    document.getElementById("payBtnText").textContent = "Bayar Sekarang";
    document.getElementById("btnConfirmPay").disabled = false;

    closePaymentModal();
    renderDashboard();
    renderHistory();
    openReceiptModal(tx);
    showToast("Pembayaran berhasil!");
  }, 1100);
});

document.getElementById("closePaymentModal").addEventListener("click", closePaymentModal);

/* ---------------- STRUK & RIWAYAT ---------------- */
function openReceiptModal(tx) {
  lastReceipt = tx;
  document.getElementById("receiptContent").innerHTML = `
    <div class="text-center border-b pb-3">
      <div class="font-bold text-lg text-teal-700">BayarKita</div>
      <div class="text-xs text-slate-500">Bukti Pembayaran Simulasi</div>
    </div>
    <div class="flex justify-between"><span>ID Transaksi</span><strong>${tx.id}</strong></div>
    <div class="flex justify-between"><span>Tanggal</span><span>${tx.date}</span></div>
    <div class="flex justify-between"><span>Kategori</span><span>${tx.category}</span></div>
    <div class="flex justify-between"><span>Item</span><span class="text-right">${tx.title}</span></div>
    <div class="flex justify-between"><span>Metode</span><strong>${tx.method}</strong></div>
    <div class="flex justify-between border-t pt-2 text-base"><strong>Total</strong><strong class="text-teal-700">${formatIDR(tx.amount)}</strong></div>
  `;
  const m = document.getElementById("receiptModal");
  m.classList.remove("hidden");
  m.classList.add("flex");
}

document.getElementById("closeReceiptModal").addEventListener("click", () => {
  const m = document.getElementById("receiptModal");
  m.classList.add("hidden");
  m.classList.remove("flex");
});

document.getElementById("btnPrintReceipt").addEventListener("click", () => window.print());

document.getElementById("btnPdfReceipt").addEventListener("click", () => {
  if (!lastReceipt || !window.jspdf?.jsPDF) return;
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text("BayarKita - Struk Pembayaran", 14, 20);
  doc.setFontSize(11);
  doc.text(`ID: ${lastReceipt.id}`, 14, 34);
  doc.text(`Tanggal: ${lastReceipt.date}`, 14, 42);
  doc.text(`Kategori: ${lastReceipt.category}`, 14, 50);
  doc.text(`Item: ${lastReceipt.title}`, 14, 58);
  doc.text(`Metode: ${lastReceipt.method}`, 14, 66);
  doc.text(`Total: ${formatIDR(lastReceipt.amount)}`, 14, 76);
  doc.save(`struk-${lastReceipt.id}.pdf`);
});

function renderHistory() {
  const filter = document.getElementById("historyFilter").value;
  const tbody = document.getElementById("historyBody");
  const rows = state.history.filter((x) => filter === "all" || x.category === filter);

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-slate-500">Belum ada transaksi.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map((tx) => `
    <tr>
      <td class="py-2.5 px-3 font-mono text-xs">${tx.id}</td>
      <td class="py-2.5 px-3">${tx.category}</td>
      <td class="py-2.5 px-3">${tx.title} <span class="text-xs text-slate-400 block">${tx.subtitle || ""}</span></td>
      <td class="py-2.5 px-3">${tx.method}</td>
      <td class="py-2.5 px-3 text-right font-semibold">${formatIDR(tx.amount)}</td>
      <td class="py-2.5 px-3 text-center">
        <button type="button" data-tx="${tx.id}" class="btn-view-tx px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs">Struk</button>
      </td>
    </tr>
  `).join("");

  tbody.querySelectorAll(".btn-view-tx").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tx = state.history.find((x) => x.id === btn.dataset.tx);
      if (tx) openReceiptModal(tx);
    });
  });
}

document.getElementById("historyFilter").addEventListener("change", renderHistory);

document.getElementById("btnClearHistory").addEventListener("click", () => {
  state.history = [];
  saveState(state);
  renderHistory();
  showToast("Riwayat transaksi dihapus.");
});

/* ---------------- DASHBOARD SAMPLE CLICK ---------------- */
document.getElementById("section-dashboard").addEventListener("click", (e) => {
  const billBtn = e.target.closest("[data-sample-bill]");
  if (billBtn) {
    const [category, id] = billBtn.dataset.sampleBill.split(":");
    document.getElementById("billCategory").value = category;
    document.getElementById("billIdInput").value = id;
    switchTab("bills");
    document.getElementById("billForm").dispatchEvent(new Event("submit"));
    return;
  }

  const nimBtn = e.target.closest("[data-sample-nim]");
  if (nimBtn) {
    document.getElementById("nimInput").value = nimBtn.dataset.sampleNim;
    switchTab("tuition");
    document.getElementById("nimForm").dispatchEvent(new Event("submit"));
    return;
  }

  const invBtn = e.target.closest("[data-sample-invoice]");
  if (invBtn) {
    document.getElementById("invoiceCodeInput").value = invBtn.dataset.sampleInvoice;
    switchTab("tuition");
    document.getElementById("invoiceCodeForm").dispatchEvent(new Event("submit"));
  }
});

/* ---------------- INIT ---------------- */
document.getElementById("navTabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".tab-btn");
  if (btn) switchTab(btn.dataset.tab);
});

document.getElementById("navTabs").addEventListener("keydown", (e) => {
  const tabs = [...document.querySelectorAll(".tab-btn")];
  const idx = tabs.indexOf(document.activeElement);
  if (idx === -1) return;
  if (e.key === "ArrowRight") {
    e.preventDefault();
    const next = tabs[(idx + 1) % tabs.length];
    next.focus();
    switchTab(next.dataset.tab);
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
    prev.focus();
    switchTab(prev.dataset.tab);
  }
});

document.querySelectorAll("[data-jump]").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.jump));
});

document.getElementById("btnTopupSaldo").addEventListener("click", () => {
  state.balance += 500000;
  const tx = {
    id: "BK-" + Date.now().toString().slice(-6),
    category: "TopUpSaldo",
    title: "Top Up Saldo Simulasi",
    subtitle: "Saldo BayarKita",
    method: "SIMULASI",
    amount: 500000,
    date: new Date().toLocaleString("id-ID")
  };
  state.history.unshift(tx);
  saveState(state);
  renderDashboard();
  renderHistory();
  showToast("Saldo berhasil ditambah Rp 500.000");
});

document.getElementById("btnResetDemo").addEventListener("click", () => {
  state = resetState();
  renderDashboard();
  renderHistory();
  showToast("Saldo simulasi & status demo direset ke awal (Rp 2.500.000).");
});

renderDashboard();
renderTopupOptions();
renderHistory();
