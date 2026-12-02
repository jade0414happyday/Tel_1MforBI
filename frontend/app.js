import { makeApi } from "./api.js";

const $ = (id) => document.getElementById(id);

function must(id) {
  const el = $(id);
  if (!el) throw new Error(`Missing DOM id: ${id}`);
  return el;
}

const el = {
  // topbar
  topDot: must("topDot"),
  topSub: must("topSub"),
  apiState: must("apiState"),

  btnTheme: must("btnTheme"),
  btnHud: must("btnHud"),
  btnAnalytics: must("btnAnalytics"),
  btnRefresh: must("btnRefresh"),

  // views
  viewHud: must("viewHud"),
  viewAnalytics: must("viewAnalytics"),

  // hud
  nowTs: must("nowTs"),
  hudHint: must("hudHint"),
  apiTarget: must("apiTarget"),
  lastReq: must("lastReq"),
  rawBox: must("rawBox"),

  kpiValue: must("kpiValue"),
  kpiBar: must("kpiBar"),
  kpiDetail: must("kpiDetail"),

  missValue: must("missValue"),
  missDetail: must("missDetail"),

  // analytics
  inBook: must("inBook"),
  inBank: must("inBank"),
  inFrom: must("inFrom"),
  inTo: must("inTo"),
  btnApply: must("btnApply"),

  sumBox: must("sumBox"),

  inQ: must("inQ"),
  btnTxns: must("btnTxns"),
  txnBody: must("txnBody"),
  anaLog: must("anaLog"),
};

const state = {
  q: {
    book: "A",
    bank_code: "SinoPac",
    from: "2018-08-01",
    to: "2018-08-31",
  },
  online: false,
  lastUpdate: null,
  bg: { day: null, night: null, ready: false },
};

const api = makeApi();

function ts() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function nowFull() {
  return new Date().toLocaleString();
}

function setOnline(on) {
  state.online = !!on;

  el.apiState.textContent = on ? "ON" : "OFF";
  el.apiState.className = on ? "ok" : "warn";
  el.topSub.textContent = on ? "online" : "offline";

  el.topDot.style.background = on ? "var(--ok)" : "var(--warn)";
  el.topDot.style.boxShadow = on ? "0 0 10px var(--ok)" : "0 0 10px var(--warn)";
}

function setView(which) {
  el.viewHud.classList.toggle("on", which === "hud");
  el.viewAnalytics.classList.toggle("on", which === "analytics");
}

function setTheme(next) {
  document.body.dataset.theme = next;
}

function getTheme() {
  return document.body.dataset.theme || "night";
}

function toggleTheme() {
  const cur = getTheme();
  const next = cur === "night" ? "day" : "night";
  setTheme(next);
  logRaw(`[${ts()}] [THEME] ${next}`);
  verifyBgForTheme(next);
}

function getRawScroller() {
  return el.rawBox.closest(".bd") || el.rawBox.parentElement || el.rawBox;
}

function getAnaScroller() {
  return el.anaLog.closest(".bd") || el.anaLog.parentElement || el.anaLog;
}

function logRaw(line) {
  el.rawBox.textContent += `${line}\n`;
  const scroller = getRawScroller();
  scroller.scrollTop = scroller.scrollHeight;
}

function logAna(line) {
  el.anaLog.textContent += `${line}\n`;
  const scroller = getAnaScroller();
  scroller.scrollTop = scroller.scrollHeight;
}

function prettyJson(x) {
  try {
    return JSON.stringify(x, null, 2);
  } catch {
    return String(x);
  }
}

function esc(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function num(x) {
  const n = Number(x);
  return Number.isFinite(n) ? n.toLocaleString() : "";
}

function clampPercent(x) {
  const n = Number(x);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function toMonthQuery(q) {
  return {
    book: String(q.book || "").trim(),
    bank_code: String(q.bank_code || "").trim(),
    from: String(q.from || "").slice(0, 7),
    to: String(q.to || "").slice(0, 7),
  };
}

function colorOfStatus(statusColor) {
  const map = {
    green: "#1f7a1f",
    red: "#b42318",
    blue: "#175cd3",
    yellow: "#b54708",
  };
  return map[String(statusColor || "").toLowerCase()] || "#667085";
}

async function fetchProfile(q) {
  const monthQ = toMonthQuery(q);
  const qs = api._buildQs(monthQ);
  const url = qs ? `${api.base}/profile?${qs}` : `${api.base}/profile`;

  const t0 = performance.now();
  const res = await fetch(url, {
    method: "GET",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  const ms = Math.round(performance.now() - t0);

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} (${ms}ms)`);
  }

  return { url, data: await res.json(), ms };
}

/* -----------------------------
 * 背景圖自動探測
 * ----------------------------- */

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

async function pickFirstExisting(candidates) {
  for (const url of candidates) {
    // eslint-disable-next-line no-await-in-loop
    const ok = await loadImage(url);
    if (ok) return url;
  }
  return null;
}

async function initBackgroundAssets() {
  const dayCandidates = ["./bg_day.jpg", "./assets/bg_day.jpg", "./img/bg_day.jpg"];
  const nightCandidates = ["./bg_night.jpg", "./assets/bg_night.jpg", "./img/bg_night.jpg"];

  const day = await pickFirstExisting(dayCandidates);
  const night = await pickFirstExisting(nightCandidates);

  state.bg.day = day;
  state.bg.night = night;
  state.bg.ready = true;

  if (day) document.documentElement.style.setProperty("--bg-day", `url("${day}")`);
  if (night) document.documentElement.style.setProperty("--bg-night", `url("${night}")`);

  logRaw(`[${ts()}] [BG] day=${day || "MISSING"} night=${night || "MISSING"}`);
  verifyBgForTheme(getTheme());
}

function verifyBgForTheme(theme) {
  if (!state.bg.ready) return;

  const url = theme === "day" ? state.bg.day : state.bg.night;
  if (!url) {
    logRaw(
      `[${ts()}] [BG_FAIL] theme=${theme} 找不到圖片，請放 bg_${theme}.jpg 於 frontend/ 或 assets/ 或 img/`
    );
    return;
  }
  logRaw(`[${ts()}] [BG_OK] theme=${theme} ${url}`);
}

/* -----------------------------
 * Render
 * ----------------------------- */

function renderProfileHud(profile) {
  const userType = String(profile?.userType ?? "UNKNOWN");
  const liquidityScore = clampPercent(profile?.liquidityScore);
  const statusColor = String(profile?.statusColor ?? "--");
  const navMessage = String(profile?.navMessage ?? "");
  const route = String(profile?.route ?? "/profile");
  const query = profile?.query ?? {};
  const color = colorOfStatus(statusColor);

  el.kpiValue.textContent = String(liquidityScore);
  el.kpiBar.style.width = `${liquidityScore}%`;
  el.kpiBar.style.background = color;
  el.kpiDetail.textContent = `userType=${userType} · navMessage=${navMessage}`;

  el.missValue.textContent = statusColor;
  el.missValue.style.color = color;
  el.missDetail.textContent = `route=${route} · from=${query.from ?? "--"} · to=${query.to ?? "--"}`;

  el.hudHint.textContent =
    `book=${query.book ?? state.q.book} ` +
    `bank_code=${query.bank_code ?? state.q.bank_code} ` +
    `from=${query.from ?? "--"} to=${query.to ?? "--"}`;
}

function renderHudOffline(msg) {
  el.kpiValue.textContent = "--";
  el.kpiBar.style.width = "0%";
  el.kpiBar.style.background = "#667085";
  el.kpiDetail.textContent = `userType=OFFLINE · navMessage=${msg}`;

  el.missValue.textContent = "--";
  el.missValue.style.color = "#667085";
  el.missDetail.textContent = "route=/profile";
}

function renderTxns(rows, qStr) {
  el.txnBody.innerHTML = "";

  const q = (qStr || "").trim().toLowerCase();
  const filtered = q
    ? rows.filter((r) =>
        String(r?.summary ?? "").toLowerCase().includes(q) ||
        String(r?.note ?? "").toLowerCase().includes(q)
      )
    : rows;

  for (const r of filtered.slice(0, 300)) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${esc(r?.txn_date ?? "")}</td>
      <td>${esc(r?.summary ?? "")}</td>
      <td class="row2">${num(r?.deposit_amount ?? r?.deposit ?? "")}</td>
      <td class="row2">${num(r?.withdraw_amount ?? r?.withdraw ?? "")}</td>
      <td class="row2">${num(r?.balance ?? "")}</td>
      <td class="row2">${esc(r?.note ?? "")}</td>
    `;
    el.txnBody.appendChild(tr);
  }
}

/* -----------------------------
 * API Pull
 * ----------------------------- */

function syncHudMeta() {
  const monthQ = toMonthQuery(state.q);
  el.nowTs.textContent = nowFull();
  el.hudHint.textContent =
    `book=${state.q.book} bank_code=${state.q.bank_code} ` +
    `from=${monthQ.from} to=${monthQ.to}`;
  el.apiTarget.textContent = `BASE ${api.base}`;
}

async function probeStatus() {
  try {
    const { url, data, ms } = await api.ping();
    const ok = !!(data && (data.ok === 1 || data.ok === true));
    logRaw(`[${ts()}] [PING] ${url} (${ms}ms) ok=${ok ? 1 : 0}`);
    setOnline(ok);
    return ok;
  } catch (e) {
    logRaw(`[${ts()}] [PING_FAIL] ${String(e.message || e)}`);
    setOnline(false);
    return false;
  }
}

async function pullHud() {
  syncHudMeta();
  await probeStatus();

  try {
    const { url, data, ms } = await fetchProfile(state.q);
    el.lastReq.textContent = url;
    logRaw(`[${ts()}] [REQ] ${url} (${ms}ms)`);
    logRaw(prettyJson(data).slice(0, 1600));
    renderProfileHud(data);
    setOnline(true);
    state.lastUpdate = new Date();
  } catch (e) {
    setOnline(false);
    renderHudOffline(String(e.message || e));
    logRaw(`[${ts()}] [FAIL] profile ${String(e.message || e)}`);
  }

  try {
    const { url, data, ms } = await api.missingMonths(state.q);
    logRaw(`[${ts()}] [REQ] ${url} (${ms}ms)`);
    logRaw(
      `[${ts()}] [MISS] count=${data?.count ?? "--"} note=${data?.note ?? ""}`
    );
  } catch (e) {
    logRaw(`[${ts()}] [FAIL] missingMonths ${String(e.message || e)}`);
  }

  el.nowTs.textContent = state.lastUpdate
    ? state.lastUpdate.toLocaleString()
    : nowFull();
}

async function pullSummary() {
  try {
    const monthQ = toMonthQuery(state.q);
    const { url, data, ms } = await api.summary(monthQ);
    logAna(`[${ts()}] [REQ] ${url} (${ms}ms)`);
    el.sumBox.textContent = prettyJson(data).slice(0, 1200);
    setOnline(true);
  } catch (e) {
    el.sumBox.textContent = "OFFLINE：/profile/monthly-summary 尚未提供或連線失敗";
    logAna(`[${ts()}] [FAIL] summary ${String(e.message || e)}`);
  }
}

async function pullTxns() {
  const qText = el.inQ.value || "";

  try {
    const { url, data, ms } = await api.txns({ ...state.q, limit: 500 });
    logAna(`[${ts()}] [REQ] ${url} (${ms}ms)`);

    const rows = Array.isArray(data?.rows)
      ? data.rows
      : Array.isArray(data)
        ? data
        : [];
    renderTxns(rows, qText);
    setOnline(true);
  } catch (e) {
    renderTxns([], qText);
    logAna(`[${ts()}] [FAIL] txns ${String(e.message || e)}`);
  }
}

/* -----------------------------
 * UX Actions
 * ----------------------------- */

function fillQueryInputs() {
  el.inBook.value = state.q.book;
  el.inBank.value = state.q.bank_code;
  el.inFrom.value = state.q.from;
  el.inTo.value = state.q.to;
}

function applyQueryFromInputs() {
  state.q = {
    book: (el.inBook.value || "A").trim(),
    bank_code: (el.inBank.value || "SinoPac").trim(),
    from: (el.inFrom.value || "2018-08-01").trim(),
    to: (el.inTo.value || "2018-08-31").trim(),
  };
  logAna(`[${ts()}] [SET] ${JSON.stringify(state.q)}`);
}

async function runNavigatorAnalysis() {
  setView("analytics");
  fillQueryInputs();

  logAna(`[${ts()}] [NAV] start`);
  await probeStatus();
  await pullSummary();
  await pullTxns();
  logAna(`[${ts()}] [NAV] done`);
}

/* -----------------------------
 * Bind
 * ----------------------------- */

function bind() {
  el.btnTheme.addEventListener("click", toggleTheme);

  el.btnHud.addEventListener("click", () => {
    setView("hud");
    logRaw(`[${ts()}] [VIEW] hud`);
  });

  el.btnAnalytics.addEventListener("click", () => {
    runNavigatorAnalysis();
  });

  el.btnRefresh.addEventListener("click", async () => {
    setView("hud");
    logRaw(`[${ts()}] [SYNC] hud`);
    await pullHud();
  });

  el.btnApply.addEventListener("click", async () => {
    applyQueryFromInputs();
    await pullHud();
    await pullSummary();
    await pullTxns();
  });

  el.btnTxns.addEventListener("click", pullTxns);

  el.inQ.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") pullTxns();
  });
}

/* -----------------------------
 * Boot
 * ----------------------------- */

document.addEventListener("DOMContentLoaded", async () => {
  setTheme(getTheme() || "night");
  bind();
  fillQueryInputs();

  logRaw(`[${ts()}] [BOOT] base=${api.base}`);
  await initBackgroundAssets();

  await pullHud();
});

