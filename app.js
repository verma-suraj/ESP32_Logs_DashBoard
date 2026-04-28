import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase, ref, onValue, set, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const db  = getDatabase(app);

// ── DOM ──
const $ = (id) => document.getElementById(id);
const statusEl    = $("status");
const statusHint  = $("statusHint");
const currentEl   = $("current");
const voltageEl   = $("voltage");
const powerEl     = $("power");
const powerUnitEl = $("powerUnit");
const energyEl    = $("energy");
const billEl      = $("bill");
const tempEl      = $("temp");
const tempCard    = $("tempCard");
const timeEl      = $("time");
const toggleEl    = $("relayToggle");
const switchLabel = $("switchLabel");
const liveEl      = $("live");
const liveText    = $("liveText");
const lastSeen    = $("lastSeen");

// ── State ──
let lastUpdate  = 0;
let userTogglePending = false;  // avoid fighting device's echoed state

// ── Helpers ──
const fmt = (n, d = 2) => Number(n || 0).toFixed(d);
const fmtTime = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
};

// ── Subscribe to live sensor status ──
onValue(ref(db, "status"), (snap) => {
  const d = snap.val() || {};
  lastUpdate = Date.now();

  currentEl.textContent = fmt(d.current, 2);
  voltageEl.textContent = Math.round(d.voltage || 0);

  const p = d.power || 0;
  if (p >= 1000) {
    powerEl.textContent = fmt(p / 1000, 2);
    powerUnitEl.textContent = "kW";
  } else {
    powerEl.textContent = Math.round(p);
    powerUnitEl.textContent = "W";
  }

  energyEl.textContent = fmt(d.energy, 3);
  billEl.textContent   = fmt(d.bill, 2);
  tempEl.textContent   = fmt(d.temp, 1);
  timeEl.textContent   = fmtTime(d.elapsed);

  // temp visual cue
  tempCard.classList.toggle("hot",      (d.temp || 0) >= 32 && (d.temp || 0) < 40);
  tempCard.classList.toggle("overheat", (d.temp || 0) >= 40);

  // status text
  const relay = !!d.relay;
  const overheat = !!d.overheat;
  statusEl.classList.remove("on", "overheat");
  if (overheat) {
    statusEl.textContent = "OVERHEAT";
    statusEl.classList.add("overheat");
    statusHint.textContent = `Cut off at ${fmt(d.temp, 1)}°C — waiting to cool`;
  } else if (relay) {
    statusEl.textContent = "CHARGING";
    statusEl.classList.add("on");
    statusHint.textContent = "Power flowing to vehicle";
  } else {
    statusEl.textContent = "IDLE";
    statusHint.textContent = "Ready";
  }

  // reflect device state on toggle (unless user just tapped)
  if (!userTogglePending) {
    toggleEl.checked = relay;
    switchLabel.textContent = relay ? "ON" : "OFF";
  }
});

// ── User toggled the switch ──
toggleEl.addEventListener("change", async (e) => {
  const wanted = e.target.checked;
  userTogglePending = true;
  toggleEl.disabled = true;
  switchLabel.textContent = wanted ? "ON" : "OFF";

  try {
    await set(ref(db, "control"), {
      relay: wanted,
      requestedAt: serverTimestamp()
    });
  } catch (err) {
    console.error("toggle write failed", err);
    toggleEl.checked = !wanted;
    switchLabel.textContent = !wanted ? "ON" : "OFF";
  } finally {
    setTimeout(() => {
      userTogglePending = false;
      toggleEl.disabled = false;
    }, 1500);
  }
});

// ── Device logs ──
const logBox     = $("logBox");
const autoscroll = $("autoscroll");

onValue(ref(db, "logs"), (snap) => {
  const d = snap.val() || {};
  const entries = Object.values(d)
    .filter(Boolean)
    .sort((a, b) => (a.t || 0) - (b.t || 0));

  if (!entries.length) {
    logBox.textContent = "no logs yet…";
    return;
  }

  logBox.innerHTML = entries.map((e) => {
    const lvl = (e.lvl || "info").toLowerCase();
    const ts  = e.t ? new Date(e.t).toLocaleTimeString() : "";
    const msg = String(e.msg || "").replace(/[<&>]/g, (c) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c])
    );
    return `<span class="ts">${ts}</span><span class="lvl-${lvl}">${msg}</span>`;
  }).join("\n");

  if (autoscroll.checked) logBox.scrollTop = logBox.scrollHeight;
});

// ── Liveness indicator ──
setInterval(() => {
  const age = Date.now() - lastUpdate;
  const alive = lastUpdate > 0 && age < 15000;
  liveEl.classList.toggle("online", alive);
  liveText.textContent = alive ? "live" : (lastUpdate ? "offline" : "connecting…");
  if (lastUpdate) {
    const s = Math.floor(age / 1000);
    lastSeen.textContent = `last update ${s}s ago`;
  }
}, 1000);
