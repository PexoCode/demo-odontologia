/* Clínica Dental Arenal: demo de Pexo. Sin dependencias.
   Los horarios libres se generan en el navegador (en un sistema real vienen de la agenda). */
(() => {
  "use strict";
  document.documentElement.classList.add("js");
  // Al abrir o recargar, la página arranca siempre arriba (salvo que el link apunte a una sección).
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  const toTop = () => { if (!location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" }); };
  toTop();
  window.addEventListener("load", toTop, { once: true });
  window.addEventListener("pageshow", (e) => { if (e.persisted) toTop(); });

  // ---------- Datos ----------
  const TOOTH = "M12 3.4c-2.2-1.5-6-1.2-6 3.2 0 3.1 1.3 4.7 1.8 8.1.4 2.6 1 3.9 1.9 3.9 1.3 0 1.2-4.8 2.3-4.8s1 4.8 2.3 4.8c.9 0 1.5-1.3 1.9-3.9.5-3.4 1.8-5 1.8-8.1 0-4.4-3.8-4.7-6-3.2Z";
  const SKINS = {
    arenal: { name: "Clínica Dental Arenal", address: "Av. Brasil 2840, Pocitos, Montevideo", theme: "#16343B" },
    prado: { name: "Sonrisa Prado", address: "Av. Agraciada 3410, Prado, Montevideo", theme: "#2B2550" },
  };

  const TYPES = [
    { id: "primera", name: "Primera consulta", desc: "Evaluación y presupuesto. Sin costo.", min: 30 },
    { id: "control", name: "Control y limpieza", desc: "Revisión de rutina y limpieza.", min: 45 },
    { id: "tratamiento", name: "Sesión de tratamiento", desc: "Si ya estás en tratamiento con nosotros.", min: 60 },
    { id: "urgencia", name: "Urgencia", desc: "Dolor, golpe o algo que se rompió. Hoy mismo.", min: 20 },
  ];

  const SPECS = [
    { name: "Odontología general", desc: "Controles, limpiezas, caries y arreglos. El punto de partida para toda la familia.", type: "control",
      icon: `<path pathLength="1" d="${TOOTH}"/><path pathLength="1" d="M9.2 7.4c.3-1.2 1.2-1.8 2.3-1.6"/>` },
    { name: "Ortodoncia", desc: "Brackets y alineadores transparentes, para chicos y adultos.", type: "primera",
      icon: `<rect pathLength="1" x="2.5" y="6" width="5.5" height="12" rx="2.4"/><rect pathLength="1" x="9.25" y="5" width="5.5" height="14" rx="2.4"/><rect pathLength="1" x="16" y="6" width="5.5" height="12" rx="2.4"/><line pathLength="1" x1="1" y1="12" x2="23" y2="12"/>` },
    { name: "Implantes y cirugía", desc: "Reemplazo de piezas, extracciones y muelas de juicio.", type: "primera",
      icon: `<path pathLength="1" d="M6.5 3.5h11c.6 0 1 .5.9 1.1l-.9 4.4H6.5l-.9-4.4c-.1-.6.3-1.1.9-1.1Z"/><path pathLength="1" d="M8.5 11.5h7M9 14.5h6M9.5 17.5h5M12 20.5v1"/>` },
    { name: "Endodoncia", desc: "Tratamientos de conducto, con anestesia y sin apuro.", type: "primera",
      icon: `<path pathLength="1" d="${TOOTH}"/><path pathLength="1" d="M10.3 9.5l-.6 6M13.7 9.5l.6 6"/>` },
    { name: "Odontopediatría", desc: "Atención para los más chicos, desde el primer diente.", type: "primera",
      icon: `<path pathLength="1" d="M10 8c-1.6-1.1-4.5-.9-4.5 2.4 0 2.2 1 3.4 1.4 5.9.3 1.9.8 2.7 1.4 2.7 1 0 .9-3.4 1.7-3.4s.7 3.4 1.7 3.4c.6 0 1.1-.8 1.4-2.7.4-2.5 1.4-3.7 1.4-5.9 0-3.3-2.9-3.5-4.5-2.4Z"/><path pathLength="1" d="M18 2.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9Z"/>` },
  ];

  // days: 1 = lunes ... 6 = sábado. Horas en minutos desde medianoche.
  const PROS = [
    { id: "rossi", name: "Dr. Pablo Rossi", spec: "Odontología general", initials: "PR", days: [1, 2, 3, 4, 5, 6], from: 9 * 60, to: 20 * 60 },
    { id: "ferreira", name: "Dra. Lucía Ferreira", spec: "Ortodoncia", initials: "LF", days: [1, 3, 5], from: 14 * 60, to: 20 * 60 },
    { id: "olivera", name: "Dr. Martín Olivera", spec: "Implantes y cirugía", initials: "MO", days: [2, 4], from: 9 * 60, to: 17 * 60 },
    { id: "mendez", name: "Dra. Carolina Méndez", spec: "Endodoncia", initials: "CM", days: [1, 2, 4, 5], from: 9 * 60, to: 14 * 60 },
    { id: "suarez", name: "Dra. Ana Suárez", spec: "Odontopediatría", initials: "AS", days: [2, 3, 5, 6], from: 9 * 60, to: 13 * 60 },
  ];
  const URGENT_TIMES = [9 * 60, 18 * 60];

  // ---------- Fechas y horarios ----------
  const DAY_SHORT = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const DAY_LONG = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre"];

  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const sameDay = (a, b) => a.toDateString() === b.toDateString();
  const hhmm = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  const today = () => startOfDay(new Date());
  const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };

  function dayLabel(d) {
    const t = today();
    if (sameDay(d, t)) return "Hoy";
    if (sameDay(d, addDays(t, 1))) return "Mañana";
    return `${DAY_LONG[d.getDay()][0].toUpperCase()}${DAY_LONG[d.getDay()].slice(1)} ${d.getDate()}`;
  }
  const longDate = (d) => `${DAY_LONG[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`;

  // Pseudoaleatorio estable: el mismo día y profesional muestran siempre los mismos huecos.
  function rand(seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 1000) / 1000;
  }

  function freeSlots(pro, date, type) {
    const dow = date.getDay();
    if (!pro.days.includes(dow)) return [];
    const isSat = dow === 6;
    const from = pro.from;
    const to = isSat ? Math.min(pro.to, 13 * 60) : pro.to;
    const isToday = sameDay(date, today());
    const limit = isToday ? nowMin() + 45 : -1;
    const out = [];
    if (type === "urgencia") {
      if (pro.id !== "rossi") return [];
      for (const m of URGENT_TIMES) if (m >= from && m < to && m > limit) out.push(m);
      return out;
    }
    for (let m = from; m + 30 <= to; m += 30) {
      if (URGENT_TIMES.includes(m) && pro.id === "rossi") continue;
      if (m <= limit) continue;
      if (m === 13 * 60) continue; // almuerzo
      if (rand(`${date.toDateString()}|${pro.id}|${m}`) < 0.58) continue; // ocupado
      out.push(m);
    }
    return out;
  }

  function prosFor(typeId) {
    if (typeId === "urgencia") return PROS.filter((p) => p.id === "rossi");
    return PROS;
  }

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

  // ---------- Hero, especialidades y equipo ----------
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function renderHeroSlots(animate) {
    const all = nextFree(PROS, "primera", 4);
    const picked = [];
    const used = new Set();
    const times = new Set();
    // Un horario por profesional, y que no se repita la misma hora del mismo día.
    for (const s of all) {
      const k = `${s.date.toDateString()}|${s.min}`;
      if (used.has(s.pro.id) || times.has(k)) continue;
      picked.push(s); used.add(s.pro.id); times.add(k);
      if (picked.length === 4) break;
    }
    picked.sort((a, b) => a.date - b.date || a.min - b.min);
    $("#hero-slots").innerHTML = picked.map((s, i) => `
      <li><button type="button" class="slot${animate ? " is-new" : ""}" style="--i:${i}" data-action="book" data-type="primera" data-pro="${s.pro.id}" data-date="${s.date.toISOString()}" data-min="${s.min}">
        <span class="slot__time">${hhmm(s.min)}<span class="slot__day">${dayLabel(s.date)}</span></span>
        <span class="slot__who"><strong>${esc(s.pro.name)}</strong><span>${esc(s.pro.spec)}</span></span>
        <span class="slot__cta" aria-hidden="true">Reservar</span>
      </button></li>`).join("");
  }

  function renderSpecs() {
    $("#specs").innerHTML = SPECS.map((s) => {
      const pro = PROS.find((p) => p.spec === s.name);
      return `<li class="spec" style="--i:${SPECS.indexOf(s)}"><span class="spec__icon" aria-hidden="true"><svg viewBox="0 0 24 24">${s.icon}</svg></span><h3>${esc(s.name)}</h3><p>${esc(s.desc)}</p>
        <button type="button" class="spec__book" data-action="book" data-type="${s.type}" data-pro="${pro.id}">Pedir turno<span class="sr"> de ${esc(s.name.toLowerCase())}</span></button></li>`;
    }).join("");
  }

  function renderTeam() {
    $("#team").innerHTML = PROS.map((p, i) => {
      const n = nextFree([p], "primera", 1)[0];
      const next = n ? `Próximo libre: <button type="button" data-action="book" data-type="primera" data-pro="${p.id}" data-date="${n.date.toISOString()}" data-min="${n.min}">${dayLabel(n.date).toLowerCase()} ${hhmm(n.min)}</button>` : "";
      return `<li class="member" style="--i:${i}">
        <div class="member__face" style="background: var(${i % 2 ? "--tint" : "--soft"})" aria-hidden="true">${p.initials}</div>
        <h3>${esc(p.name)}</h3><p>${esc(p.spec)}</p>
        <p class="member__next">${next}</p></li>`;
    }).join("");
  }

  // ---------- Reserva ----------
  const dlg = $("#book");
  const body = $("#book-body");
  const foot = $("#book-foot");
  const STEPS = ["Motivo", "Profesional", "Día y horario", "Tus datos", "Listo"];
  let st;
  let dir = 0; // 1 = avanza, -1 = vuelve, 0 = sin transición

  function reset() { st = { step: 0, type: null, pro: null, date: null, min: null, slotPro: null, name: "", phone: "", note: "", errors: {} }; }

  function openBook(opts = {}) {
    reset();
    if (opts.type) { st.type = opts.type; st.step = 1; }
    if (opts.type === "urgencia") { st.pro = "rossi"; st.step = 2; }
    if (opts.pro) { st.pro = opts.pro; st.step = 2; }
    if (opts.date && opts.min != null) { st.date = new Date(opts.date); st.min = +opts.min; st.slotPro = opts.pro; st.step = 3; }
    render();
    if (!dlg.open) dlg.showModal();
    focusFirst();
  }

  function focusFirst() {
    requestAnimationFrame(() => {
      const el = body.querySelector("input:checked, input, [aria-pressed='true'], button");
      (el || $("#book-title")).focus({ preventScroll: true });
    });
  }

  function canNext() {
    if (st.step === 0) return !!st.type;
    if (st.step === 1) return !!st.pro;
    if (st.step === 2) return st.min != null;
    return true;
  }

  function render() {
    $("#book-step").textContent = st.step < 4 ? `Paso ${st.step + 1} de 4: ${STEPS[st.step]}` : "Turno reservado";
    $("#book-title").textContent = st.step < 4 ? "Pedir turno" : "¡Listo!";
    $("#book-bar").style.width = `${((st.step + 1) / 5) * 100}%`;
    body.scrollTop = 0;
    body.innerHTML = `<div class="pane${dir < 0 ? " pane--back" : ""}">${[stepType, stepPro, stepTime, stepData, stepDone][st.step]()}</div>`;
    dir = 0;
    const [back, next] = foot.querySelectorAll("button");
    back.hidden = st.step === 0 || st.step === 4;
    next.textContent = st.step === 3 ? "Confirmar turno" : st.step === 4 ? "Cerrar" : "Seguir";
    next.dataset.action = st.step === 4 ? "close" : "next";
    next.disabled = !canNext();
  }

  const radio = (name, value, checked, title, small, em) => `
    <div class="choice"><input type="radio" name="${name}" id="${name}-${value}" value="${value}" ${checked ? "checked" : ""}>
    <label for="${name}-${value}"><strong>${esc(title)}</strong>${small ? `<small>${esc(small)}</small>` : ""}${em ? `<em>${esc(em)}</em>` : ""}</label></div>`;

  function stepType() {
    return `<p class="q" id="q0">¿Para qué es el turno?</p>
      <fieldset class="choices" aria-labelledby="q0">${TYPES.map((t) => radio("type", t.id, st.type === t.id, t.name, t.desc, `${t.min} min`)).join("")}</fieldset>`;
  }

  function stepPro() {
    const pros = prosFor(st.type);
    const any = st.type === "urgencia" ? "" : radio("pro", "any", st.pro === "any", "Cualquier profesional", "Te damos el primer horario libre.");
    return `<p class="q" id="q1">¿Con quién?</p>
      <fieldset class="choices" aria-labelledby="q1">${any}${pros.map((p) => radio("pro", p.id, st.pro === p.id, p.name, p.spec)).join("")}</fieldset>`;
  }

  function stepTime() {
    const pros = st.pro === "any" ? PROS : PROS.filter((p) => p.id === st.pro);
    const isUrg = st.type === "urgencia";
    const days = openDays(isUrg ? 2 : 12);
    const has = (d) => pros.some((p) => freeSlots(p, d, st.type).length);
    if (!st.date || !has(st.date)) st.date = days.find(has) || days[0];
    const dayBtns = days.map((d) => `<button type="button" class="day" data-day="${d.toISOString()}" aria-pressed="${sameDay(d, st.date)}" ${has(d) ? "" : "disabled"} aria-label="${longDate(d)}${has(d) ? "" : ", sin horarios"}">
      <small>${sameDay(d, today()) ? "hoy" : DAY_SHORT[d.getDay()]}</small><strong>${d.getDate()}</strong></button>`).join("");

    let times;
    if (st.pro === "any") {
      const map = new Map();
      for (const p of pros) for (const m of freeSlots(p, st.date, st.type)) if (!map.has(m)) map.set(m, p);
      const list = [...map.entries()].sort((a, b) => a[0] - b[0]);
      times = list.length ? groupTimes(list.map(([m, p]) => ({ m, p }))) : `<p class="empty">No quedan horarios este día. Probá con otro.</p>`;
    } else {
      const p = pros[0];
      const list = freeSlots(p, st.date, st.type).map((m) => ({ m, p }));
      times = list.length ? groupTimes(list) : `<p class="empty">${esc(p.name)} no atiende este día. Probá con otro.</p>`;
    }
    const intro = isUrg ? `<p class="empty" style="margin-bottom:1.2rem">Los lugares de urgencia son a las 9:00 y a las 18:00. Si ya pasaron, reservá el de mañana o llamanos.</p>` : "";
    return `${intro}<p class="q">${esc(longDate(st.date)).replace(/^./, (c) => c.toUpperCase())}</p>
      <div class="days" role="group" aria-label="Días">${dayBtns}</div>${times}`;
  }

  function groupTimes(list) {
    const parts = [["Mañana", (m) => m < 13 * 60], ["Tarde", (m) => m >= 13 * 60]];
    return parts.map(([label, f]) => {
      const items = list.filter((x) => f(x.m));
      if (!items.length) return "";
      return `<div class="time-group"><h4>${label}</h4><div class="times" role="group" aria-label="Horarios de la ${label.toLowerCase()}">${items.map(({ m, p }) =>
        `<button type="button" class="time" data-min="${m}" data-pro="${p.id}" aria-pressed="${st.min === m}" ${st.pro === "any" ? `title="${esc(p.name)}"` : ""}>${hhmm(m)}</button>`).join("")}</div></div>`;
    }).join("");
  }

  function slotSummary() {
    const p = PROS.find((x) => x.id === (st.slotPro || st.pro));
    const t = TYPES.find((x) => x.id === st.type);
    return `<div class="summary"><strong>${dayLabel(st.date)}, ${hhmm(st.min)}</strong>
      <span>${esc(t.name)} con ${esc(p.name)}</span><span>${esc(SKINS[skin].address)}</span></div>`;
  }

  function stepData() {
    const e = st.errors;
    const fld = (id, label, attrs, val, hint) => `<div class="field"><label for="${id}">${label}</label>
      ${hint ? `<small id="${id}-hint">${hint}</small>` : ""}
      <input id="${id}" name="${id}" value="${esc(val)}" ${attrs} ${e[id] ? `aria-invalid="true" aria-describedby="${id}-err"` : hint ? `aria-describedby="${id}-hint"` : ""}>
      ${e[id] ? `<p class="err" id="${id}-err">${e[id]}</p>` : ""}</div>`;
    return `${slotSummary()}
      ${fld("name", "Nombre y apellido", 'autocomplete="name" required', st.name)}
      ${fld("phone", "Celular", 'type="tel" inputmode="tel" autocomplete="tel" required placeholder="099 123 456"', st.phone, "Te mandamos la confirmación y el recordatorio por WhatsApp.")}
      <div class="field"><label for="note">Contanos qué te pasa <span style="font-weight:400;color:var(--ink-soft)">(opcional)</span></label>
      <textarea id="note" name="note" rows="3">${esc(st.note)}</textarea></div>`;
  }

  function stepDone() {
    const p = PROS.find((x) => x.id === (st.slotPro || st.pro));
    const first = st.name.trim().split(/\s+/)[0];
    const clinic = SKINS[skin].name;
    const rays = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line class="done__ray" pathLength="1" x1="50" y1="-4" x2="50" y2="-14" transform="rotate(${a} 50 50)"/>`).join("");
    return `<div class="done"><div class="done__badge" aria-hidden="true"><svg viewBox="0 0 100 100">${rays}<circle class="done__ring" pathLength="1" cx="50" cy="50" r="46"/><path class="done__check" pathLength="1" d="M31 51l13 13 26-27"/></svg></div><p class="done__title">Te esperamos, ${esc(first)}.</p>
      <p>Te mandamos la confirmación al ${esc(st.phone)}. Si no podés venir, cancelá desde el mismo mensaje hasta 24 horas antes.</p>
      <div style="margin-top:1.2rem">${slotSummary()}</div>
      <div class="wa" aria-label="Vista previa de los mensajes de WhatsApp">
        <p class="wa__label">Así te llegan los mensajes</p>
        <p class="wa__msg">Hola ${esc(first)}, tu turno en ${esc(clinic)} quedó reservado para el ${longDate(st.date)} a las ${hhmm(st.min)} con ${esc(p.name)}.</p>
        <div class="typing" aria-hidden="true"><span></span><span></span><span></span></div>
        <p class="wa__msg wa__msg--later">Te recordamos tu turno de mañana a las ${hhmm(st.min)}. ¿Venís?</p>
        <div class="wa__btns"><span>Confirmo</span><span>Necesito cambiarlo</span><span>Cancelar</span></div>
      </div></div>`;
  }

  function validate() {
    st.name = $("#name").value; st.phone = $("#phone").value; st.note = $("#note").value;
    const e = {};
    if (st.name.trim().length < 3) e.name = "Escribí tu nombre y apellido.";
    if (st.phone.replace(/\D/g, "").length < 8) e.phone = "Escribí un celular de 8 o 9 números, por ejemplo 099 123 456.";
    st.errors = e;
    return !Object.keys(e).length;
  }

  function next() {
    if (!canNext()) return;
    if (st.step === 3 && !validate()) { render(); body.querySelector("[aria-invalid]").focus(); return; }
    if (st.step === 1 && st.type === "urgencia") st.pro = "rossi";
    if (st.step === 2 && st.pro !== "any") st.slotPro = st.pro;
    st.step++;
    dir = 1;
    render();
    focusFirst();
  }

  function back() {
    st.step--;
    if (st.step === 1 && st.type === "urgencia") st.step = 0;
    dir = -1;
    render();
    focusFirst();
  }

  body.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.name === "type") { st.type = t.value; st.pro = null; st.date = null; st.min = null; }
    if (t.name === "pro") { st.pro = t.value; st.date = null; st.min = null; }
    foot.querySelector("[data-action]:last-child").disabled = !canNext();
  });
  body.addEventListener("input", (ev) => { if (ev.target.id && ev.target.id in st) st[ev.target.id] = ev.target.value; });

  body.addEventListener("click", (ev) => {
    const day = ev.target.closest(".day");
    const time = ev.target.closest(".time");
    if (day && !day.disabled) {
      st.date = new Date(day.dataset.day); st.min = null; render();
      body.querySelector(`.day[aria-pressed="true"]`).focus();
    }
    if (time) {
      st.min = +time.dataset.min; st.slotPro = time.dataset.pro;
      body.querySelectorAll(".time").forEach((b) => b.setAttribute("aria-pressed", b === time));
      foot.querySelector("[data-action]:last-child").disabled = false;
    }
  });

  body.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" && ev.target.matches("input[type=radio]")) { ev.preventDefault(); next(); }
    if (ev.key === "Enter" && ev.target.matches(".field input")) { ev.preventDefault(); next(); }
  });

  dlg.addEventListener("click", (ev) => { if (ev.target === dlg) dlg.close(); });

  // ---------- Marca ----------
  let skin = "arenal";
  function setSkin(name) {
    skin = name;
    document.documentElement.dataset.skin = name;
    document.querySelectorAll("[data-skin-text]").forEach((el) => { el.textContent = SKINS[name][el.dataset.skinText]; });
    document.querySelector('meta[name="theme-color"]').content = SKINS[name].theme;
    document.title = `${SKINS[name].name}, turnos online`;
    const btn = $(".demo-bar__switch");
    btn.setAttribute("aria-pressed", name !== "arenal");
    btn.textContent = name === "arenal" ? "Ver con otra marca" : "Volver a la marca original";
  }

  // ---------- Acciones ----------
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-action]");
    if (!el) return;
    const a = el.dataset.action;
    if (a === "book") openBook({ type: el.dataset.type, pro: el.dataset.pro, date: el.dataset.date, min: el.dataset.min });
    else if (a === "next") next();
    else if (a === "back") back();
    else if (a === "close") dlg.close();
    else if (a === "skin") setSkin(skin === "arenal" ? "prado" : "arenal");
  });

  renderHeroSlots(true);
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.target.classList.contains("urgent")) { e.target.classList.toggle("in", e.isIntersecting); continue; }
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }
  }, { rootMargin: "0px 0px -12% 0px" }) : null;
  renderSpecs();
  renderTeam();
  // Si la página queda abierta, los horarios que ya pasaron desaparecen.
  document.querySelectorAll(".steps > li").forEach((li, i) => li.style.setProperty("--i", i));
  const watched = document.querySelectorAll(".reveal, .reveal-group, .urgent");
  if (io) watched.forEach((el) => io.observe(el)); else watched.forEach((el) => el.classList.add("in"));
  setInterval(() => { renderHeroSlots(false); renderTeam(); }, 5 * 60 * 1000);
})();
