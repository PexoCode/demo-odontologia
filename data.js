/* Datos compartidos por la web pública y el panel del consultorio.
   Todo es de ejemplo: los turnos ocupados se generan con un pseudoaleatorio estable,
   así la web y el panel muestran exactamente los mismos huecos. Las reservas hechas
   desde la web y los cambios del panel se guardan en este navegador (localStorage). */
window.Clinica = (() => {
  "use strict";

  const SKINS = {
    arenal: { name: "Clínica Dental Arenal", address: "Av. Brasil 2840, Pocitos, Montevideo", theme: "#16343B" },
    prado: { name: "Sonrisa Prado", address: "Av. Agraciada 3410, Prado, Montevideo", theme: "#2B2550" },
  };

  const TYPES = [
    { id: "primera", name: "Primera consulta", short: "Primera", desc: "Evaluación y presupuesto. Sin costo.", min: 30 },
    { id: "control", name: "Control y limpieza", short: "Control", desc: "Revisión de rutina y limpieza.", min: 45 },
    { id: "tratamiento", name: "Sesión de tratamiento", short: "Tratamiento", desc: "Si ya estás en tratamiento con nosotros.", min: 60 },
    { id: "urgencia", name: "Urgencia", short: "Urgencia", desc: "Dolor, golpe o algo que se rompió. Hoy mismo.", min: 20 },
  ];
  const typeById = (id) => TYPES.find((t) => t.id === id);

  // days: 1 = lunes ... 6 = sábado. Horas en minutos desde medianoche.
  const PROS = [
    { id: "rossi", name: "Dr. Pablo Rossi", spec: "Odontología general", initials: "PR", days: [1, 2, 3, 4, 5, 6], from: 9 * 60, to: 20 * 60 },
    { id: "ferreira", name: "Dra. Lucía Ferreira", spec: "Ortodoncia", initials: "LF", days: [1, 3, 5], from: 14 * 60, to: 20 * 60 },
    { id: "olivera", name: "Dr. Martín Olivera", spec: "Implantes y cirugía", initials: "MO", days: [2, 4], from: 9 * 60, to: 17 * 60 },
    { id: "mendez", name: "Dra. Carolina Méndez", spec: "Endodoncia", initials: "CM", days: [1, 2, 4, 5], from: 9 * 60, to: 14 * 60 },
    { id: "suarez", name: "Dra. Ana Suárez", spec: "Odontopediatría", initials: "AS", days: [2, 3, 5, 6], from: 9 * 60, to: 13 * 60 },
  ];
  const proById = (id) => PROS.find((p) => p.id === id);
  const URGENT_TIMES = [9 * 60, 18 * 60];

  // ---------- Fechas ----------
  const DAY_SHORT = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const DAY_LONG = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre"];
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const sameDay = (a, b) => a.toDateString() === b.toDateString();
  const hhmm = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  const today = () => startOfDay(new Date());
  const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
  const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const fromKey = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function dayLabel(d) {
    const t = today();
    if (sameDay(d, t)) return "Hoy";
    if (sameDay(d, addDays(t, 1))) return "Mañana";
    if (sameDay(d, addDays(t, -1))) return "Ayer";
    return `${cap(DAY_LONG[d.getDay()])} ${d.getDate()}`;
  }
  const longDate = (d) => `${DAY_LONG[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
  const shortDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}${d.getFullYear() !== today().getFullYear() ? ` ${d.getFullYear()}` : ""}`;

  // Pseudoaleatorio estable a partir de un texto.
  function rand(seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return ((h >>> 0) % 10000) / 10000;
  }
  const pick = (arr, seed) => arr[Math.floor(rand(seed) * arr.length)];

  // ---------- Pacientes ----------
  const FIRST = ["Valentina", "Martín", "Sofía", "Diego", "Camila", "Federico", "Lucía", "Nicolás", "Florencia", "Joaquín", "Agustina", "Santiago", "Micaela", "Facundo", "Carolina",
    "Matías", "Paula", "Gonzalo", "Victoria", "Rodrigo", "Natalia", "Andrés", "Mariana", "Pablo", "Laura", "Sebastián", "Gabriela", "Ignacio", "Cecilia", "Bruno"];
  const LAST = ["Pereira", "Rodríguez", "González", "Fernández", "López", "Silva", "Martínez", "Sosa", "Díaz", "Castro", "Romero", "Álvarez", "Torres", "Ruiz", "Benítez",
    "Acosta", "Medina", "Núñez", "Cabrera", "Ramos", "Vázquez", "Rivero", "Olivera", "Morales", "Duarte", "Correa", "Viera", "Pintos", "Techera", "Cardozo"];
  const KID_FIRST = ["Mateo", "Emma", "Benjamín", "Olivia", "Thiago", "Isabella", "Lorenzo", "Martina", "Felipe", "Renata", "Bautista", "Catalina", "Juan", "Mía", "Lucas", "Julieta"];
  // 360 adultos y 64 chicos, todos distintos: cada paciente tiene pocas visitas, como en la realidad.
  const ADULTS = Array.from({ length: 360 }, (_, i) => `${FIRST[i % 30]} ${LAST[(7 * (i % 30) + Math.floor(i / 30)) % 30]}`);
  const KIDS = Array.from({ length: 64 }, (_, i) => { const last = LAST[(i * 11) % 30]; return [`${KID_FIRST[i % 16]} ${last}`, 3 + Math.floor(rand(`kid${i}`) * 10), `${FIRST[(i * 7) % 30]} ${last}`]; });
  const ALLERGIES = ["Alergia a la penicilina", "Alergia al látex", "Hipertensión controlada", "Toma anticoagulantes", "Usa marcapasos", "Diabetes tipo 2"];

  const PATIENTS = [
    ...ADULTS.map((name, i) => ({ id: `a${i}`, name, kid: false })),
    ...KIDS.map(([name, age, parent], i) => ({ id: `k${i}`, name, kid: true, age, parent })),
  ].map((p, i) => {
    const phone = `09${1 + Math.floor(rand(p.id + "ph") * 9)} ${String(100 + Math.floor(rand(p.id + "p1") * 900))} ${String(100 + Math.floor(rand(p.id + "p2") * 900))}`;
    const age = p.kid ? p.age : 19 + Math.floor(rand(p.id + "age") * 55);
    const since = 2016 + Math.floor(rand(p.id + "since") * 10);
    const health = rand(p.id + "h") < 0.22 ? pick(ALLERGIES, p.id + "hx") : "";
    const lastControlDays = 120 + Math.floor(rand(p.id + "lc") * 220);
    return { ...p, phone, age, since, health, lastControlDays, index: i };
  });
  const patientById = (id) => PATIENTS.find((p) => p.id === id) || null;

  // Planes de tratamiento (presupuesto en cuotas) de algunos pacientes.
  const PLANS = {
    ferreira: ["Ortodoncia con brackets", 18, 3200], olivera: ["Implante pieza 36 con corona", 10, 6900],
    mendez: ["Endodoncia y corona pieza 14", 6, 4100], rossi: ["Arreglos y blanqueamiento", 4, 2600], suarez: ["Sellantes y flúor", 3, 1500],
  };

  // ---------- Turnos ----------
  const REASONS = {
    primera: ["Dolor al masticar del lado derecho", "Quiere evaluar ortodoncia", "Le sangran las encías", "Presupuesto para un implante", "Sensibilidad al frío", "Le molesta una muela de juicio"],
    control: ["Control semestral y limpieza", "Limpieza y control", "Control después del tratamiento", "Control de rutina"],
    urgencia: ["Dolor intenso desde anoche", "Se le partió un diente", "Se le salió una corona", "Inflamación en la encía"],
    tratamiento: {
      rossi: ["Arreglo de caries pieza 25", "Restauración pieza 16", "Blanqueamiento, segunda sesión"],
      ferreira: ["Ajuste de brackets", "Cambio de alineadores", "Ajuste de arco superior"],
      olivera: ["Colocación de implante pieza 36", "Control después de la extracción", "Extracción muela de juicio"],
      mendez: ["Conducto pieza 14, segunda sesión", "Conducto pieza 46", "Retratamiento pieza 21"],
      suarez: ["Sellantes en molares", "Aplicación de flúor", "Arreglo de caries de leche"],
    },
  };

  function proHours(pro, date) {
    const dow = date.getDay();
    if (!pro.days.includes(dow)) return null;
    return { from: pro.from, to: dow === 6 ? Math.min(pro.to, 13 * 60) : pro.to };
  }
  function slotsOf(pro, date) {
    const h = proHours(pro, date);
    if (!h) return [];
    const out = [];
    for (let m = h.from; m + 30 <= h.to; m += 30) if (m !== 13 * 60) out.push(m);
    return out;
  }
  const isUrgentSlot = (pro, m) => pro.id === "rossi" && URGENT_TIMES.includes(m);

  // Turno generado para un hueco (o null si está libre).
  function generated(pro, date, m) {
    const seed = `${date.toDateString()}|${pro.id}|${m}`;
    const t = today();
    if (isUrgentSlot(pro, m)) {
      const past = date < t || (sameDay(date, t) && m < nowMin());
      if (!past || rand(seed + "u") > 0.55) return null;
      return make(pro, date, m, "urgencia", seed);
    }
    // Mismo umbral que usaba la web: lo que la web muestra libre, el panel lo muestra libre.
    if (rand(seed) >= 0.58) return null;
    const r = rand(seed + "t");
    const type = pro.id === "rossi" ? (r < 0.5 ? "control" : r < 0.72 ? "primera" : "tratamiento") : (r < 0.55 ? "tratamiento" : r < 0.8 ? "primera" : "control");
    return make(pro, date, m, type, seed);
  }
  function make(pro, date, m, type, seed) {
    const pool = pro.id === "suarez" ? PATIENTS.filter((p) => p.kid) : PATIENTS.filter((p) => !p.kid);
    const patient = pick(pool, seed + "p");
    const reasons = type === "tratamiento" ? REASONS.tratamiento[pro.id] : REASONS[type];
    return { id: `${dateKey(date)}|${pro.id}|${m}`, date: dateKey(date), min: m, pro: pro.id, type, patient: patient.id, reason: pick(reasons, seed + "r"), source: rand(seed + "s") < 0.45 ? "web" : "recepcion" };
  }

  // ---------- Lo guardado en este navegador ----------
  const KEY = "pexo-demo-odontologia";
  let store = { bookings: [], overrides: {}, reminders: {}, patients: [] };
  try { store = { ...store, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch (e) { /* sin almacenamiento: sigue en memoria */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* nada */ } };

  function bookingAt(proId, key, m) { return store.bookings.find((b) => b.pro === proId && b.date === key && b.min === m) || null; }

  function apptAt(pro, date, m) {
    const b = bookingAt(pro.id, dateKey(date), m);
    const a = b || generated(pro, date, m);
    return a ? withState(a) : null;
  }

  function withState(a) {
    const o = store.overrides[a.id] || {};
    return { ...a, status: o.status || autoStatus(a), note: o.note ?? "" };
  }
  function autoStatus(a) {
    const d = fromKey(a.date), t = today();
    const seed = a.id + "st";
    if (d < t || (sameDay(d, t) && a.min + 30 <= nowMin())) return rand(seed) < 0.08 ? "ausente" : "atendido";
    if (sameDay(d, t) && a.min <= nowMin()) return "en-consulta";
    if (d <= addDays(t, 1)) return a.source === "web-nueva" ? "pendiente" : rand(seed) < 0.72 ? "confirmado" : "pendiente";
    return "reservado";
  }

  function dayAppts(pro, date) {
    return slotsOf(pro, date).map((m) => apptAt(pro, date, m)).filter(Boolean);
  }

  function isFree(pro, date, m) { const a = apptAt(pro, date, m); return !a || a.status === "cancelado"; }

  function freeSlots(pro, date, type) {
    const h = proHours(pro, date);
    if (!h) return [];
    const limit = sameDay(date, today()) ? nowMin() + 45 : -1;
    if (type === "urgencia") {
      if (pro.id !== "rossi") return [];
      return URGENT_TIMES.filter((m) => m >= h.from && m < h.to && m > limit && isFree(pro, date, m));
    }
    return slotsOf(pro, date).filter((m) => !isUrgentSlot(pro, m) && m > limit && isFree(pro, date, m));
  }

  function prosFor(typeId) { return typeId === "urgencia" ? PROS.filter((p) => p.id === "rossi") : PROS; }
  function openDays(n) {
    const out = [];
    for (let d = today(); out.length < n; d = addDays(d, 1)) if (d.getDay() !== 0) out.push(d);
    return out;
  }
  function nextFree(pros, type, max) {
    const res = [];
    for (const d of openDays(14)) {
      for (const p of pros) for (const m of freeSlots(p, d, type)) res.push({ pro: p, date: d, min: m });
      if (new Set(res.map((r) => r.pro.id)).size >= Math.min(max, pros.length)) break;
    }
    res.sort((a, b) => a.date - b.date || a.min - b.min);
    return res;
  }

  // Reserva hecha desde la web: crea el paciente si no existe (por celular).
  function addBooking({ pro, date, min, type, name, phone, note }) {
    const digits = phone.replace(/\D/g, "");
    let p = [...PATIENTS, ...store.patients].find((x) => x.phone.replace(/\D/g, "") === digits);
    if (!p) {
      p = { id: `w${Date.now()}`, name: name.trim(), phone: phone.trim(), kid: false, age: null, since: today().getFullYear(), health: "", lastControlDays: null, fromWeb: true };
      store.patients.push(p);
    }
    const reason = note.trim() || typeById(type).name;
    const b = { id: `${dateKey(date)}|${pro}|${min}`, date: dateKey(date), min, pro, type, patient: p.id, reason, source: "web-nueva", createdAt: new Date().toISOString() };
    store.bookings = store.bookings.filter((x) => x.id !== b.id).concat(b);
    delete store.overrides[b.id];
    save();
    return b;
  }
  const webBookings = () => store.bookings.map(withState);

  function setStatus(id, status) { store.overrides[id] = { ...store.overrides[id], status }; save(); }
  function setNote(id, note) { store.overrides[id] = { ...store.overrides[id], note }; save(); }
  function cancel(id) { setStatus(id, "cancelado"); }
  function markReminder(pid) { store.reminders[pid] = new Date().toISOString(); save(); }
  const reminderSent = (pid) => store.reminders[pid] || null;
  function resetDemo() { store = { bookings: [], overrides: {}, reminders: {}, patients: [] }; save(); }

  const allPatients = () => [...PATIENTS, ...store.patients];
  const getPatient = (id) => allPatients().find((p) => p.id === id) || null;

  // Historial de un paciente: recorre los días de la ventana de la demo.
  function patientAppts(pid, fromDays = -120, toDays = 30) {
    const out = [];
    const t = today();
    for (let i = fromDays; i <= toDays; i++) {
      const d = addDays(t, i);
      for (const pro of PROS) for (const a of dayAppts(pro, d)) if (a.patient === pid) out.push(a);
    }
    return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.min - b.min));
  }

  function planFor(p, proId) {
    if (!p || p.fromWeb || rand(p.id + "plan" + proId) > 0.35) return null;
    const [name, cuotas, monto] = PLANS[proId];
    const pagas = 1 + Math.floor(rand(p.id + "paid" + proId) * (cuotas - 1));
    return { name, cuotas, monto, pagas };
  }

  return {
    SKINS, TYPES, PROS, URGENT_TIMES, DAY_SHORT, DAY_LONG, MONTHS,
    typeById, proById, startOfDay, addDays, sameDay, hhmm, today, nowMin, dateKey, fromKey, cap, dayLabel, longDate, shortDate, rand,
    slotsOf, proHours, isUrgentSlot, apptAt, dayAppts, freeSlots, prosFor, openDays, nextFree,
    addBooking, webBookings, setStatus, setNote, cancel, markReminder, reminderSent, resetDemo,
    allPatients, getPatient, patientById, patientAppts, planFor,
    getSkin: () => { try { return localStorage.getItem(KEY + "-skin") || "arenal"; } catch (e) { return "arenal"; } },
    saveSkin: (s) => { try { localStorage.setItem(KEY + "-skin", s); } catch (e) { /* nada */ } },
  };
})();
