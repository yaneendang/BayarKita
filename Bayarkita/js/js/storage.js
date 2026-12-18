const STORAGE_KEY = "bayarkita_231011403015_v1";

function createFreshState() {
  return {
    balance: INITIAL_BALANCE,
    history: [],
    paidBills: {},
    paidTuition: {},
    paidInvoices: {}
  };
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const fresh = createFreshState();
    saveState(fresh);
    return fresh;
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      balance: typeof parsed.balance === "number" ? parsed.balance : INITIAL_BALANCE,
      history: Array.isArray(parsed.history) ? parsed.history : [],
      paidBills: parsed.paidBills || {},
      paidTuition: parsed.paidTuition || {},
      paidInvoices: parsed.paidInvoices || {}
    };
  } catch {
    return createFreshState();
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function resetState() {
  const fresh = createFreshState();
  saveState(fresh);
  return fresh;
}
