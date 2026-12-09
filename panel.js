/* Panel del consultorio: demo de Pexo. Sin dependencias.
   Lee los mismos turnos que la web (data.js) y guarda los cambios en este navegador. */
(() => {
  "use strict";
  const C = window.Clinica;
  const { PROS, SKINS, hhmm, today, addDays, sameDay, dateKey, fromKey, dayLabel, longDate, shortDate, cap, typeById, proById } = C;

  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const main = $("#main");

  const STATUS = {
    reservado: { label: "Reservado", tone: "idle" },
    pendiente: { label: "Sin confirmar", tone: "warn" },
    confirmado: { label: "Confirmó", tone: "ok" },
    "en-sala": { label: "En sala de espera", tone: "info" },
    "en-consulta": { label: "En consulta", tone: "info" },
    atendido: { label: "Atendido", tone: "done" },
    ausente: { label: "No vino", tone: "bad" },
    cancelado: { label: "Cancelado", tone: "bad" },
  };
  const chip = (st) => `<span class="chip chip--${STATUS[st].tone}">${STATUS[st].label}</span>`;
  const typeTag = (t) => `<span class="tag tag--${t}">${typeById(t).short}</span>`;
  const firstName = (name) => name.replace(/^(Dr\.|Dra\.)\s+/, "").split(" ")[0];

  // ---------- Usuario de demo ----------
  let user = null;
  try { user = sessionStorage.getItem("pexo-panel-user"); } catch (e) { /* nada */ }
  const isRecep = () => user === "recepcion";
  const myPros = () => (isRecep() ? PROS : PROS.filter((p) => p.id === user));
  const userName = () => (isRecep() ? "Recepción" : proById(user).name);

  function renderLogin() {
    $("#login-list").innerHTML = [
      `<li><button type="button" class="who" data-login="recepcion"><span class="avatar avatar--recep" aria-hidden="true">R</span><span><strong>Recepción</strong><small>Ve y maneja las agendas de todos</small></span></button></li>`,
      ...PROS.map((p, i) => `<li><button type="button" class="who" data-login="${p.id}"><span class="avatar" style="background:var(${i % 2 ? "--tint" : "--soft"})" aria-hidden="true">${p.initials}</span><span><strong>${esc(p.name)}</strong><small>${esc(p.spec)}, solo su agenda</small></span></button></li>`),
    ].join("");
  }

  function enter(u) {
    user = u;
    try { sessionStorage.setItem("pexo-panel-user", u); } catch (e) { /* nada */ }
    $("#login").hidden = true; $("#app").hidden = false;
    $("#me").innerHTML = `<span class="avatar${isRecep() ? " avatar--recep" : ""}" aria-hidden="true">${isRecep() ? "R" : proById(user).initials}</span><span><strong>${esc(userName())}</strong><small>${isRecep() ? "Todas las agendas" : esc(proById(user).spec)}</small></span>`;
    agendaDate = firstWorkDay(today());
    route();
  }
  function logout() {
    user = null;
    try { sessionStorage.removeItem("pexo-panel-user"); } catch (e) { /* nada */ }
    $("#app").hidden = true; $("#login").hidden = false;
    history.replaceState(null, "", location.pathname);
    renderLogin();
    $(".who").focus();
  }

  // ---------- Datos según quién mira ----------
  const appts = (date) => myPros().flatMap((p) => C.dayAppts(p, date)).sort((a, b) => a.min - b.min || a.pro.localeCompare(b.pro));
  const active = (a) => a.status !== "cancelado";
  function firstWorkDay(d) {
    for (let i = 0; i < 8; i++) { const x = addDays(d, i); if (appts(x).length) return x; }
    return d;
  }

  let index = null; // paciente -> turnos (en la ventana de la demo)
  function buildIndex() {
    index = new Map();
    const t = today();
    for (let i = -120; i <= 30; i++) {
      const d = addDays(t, i);
      for (const p of myPros()) for (const a of C.dayAppts(p, d)) {
        if (!index.has(a.patient)) index.set(a.patient, []);
        index.get(a.patient).push(a);
      }
    }
    for (const list of index.values()) list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.min - b.min));
  }
  const invalidate = () => { index = null; };
  const patientList = () => { if (!index) buildIndex(); return index; };
  const lastVisit = (list) => [...list].reverse().find((a) => a.status === "atendido");
  const nextVisit = (list) => list.find((a) => ["reservado", "pendiente", "confirmado", "en-sala"].includes(a.status) && fromKey(a.date) >= today());

  // ---------- Router ----------
  let agendaDate = today();
  let hoyFilter = "todos";
  let search = "";

  function route() {
    if (!user) return;
    const h = location.hash.slice(1) || "hoy";
    const [view, arg] = h.split(/-(.+)/);
    document.querySelectorAll("#nav a").forEach((a) => a.toggleAttribute("aria-current", a.dataset.view === (view === "paciente" ? "pacientes" : view)));
    const views = { hoy: viewHoy, agenda: viewAgenda, pacientes: viewPacientes, paciente: () => viewPaciente(arg), recordatorios: viewRecordatorios };
    const mtop = `<div class="mtop"><span class="brand"><svg class="brand__mark" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 6c-4.5-3-12-2.4-12 6.2 0 6 2.6 9 3.6 15.6.8 5 2 7.2 3.8 7.2 2.6 0 2.4-9.2 4.6-9.2s2 9.2 4.6 9.2c1.8 0 3-2.2 3.8-7.2 1-6.6 3.6-9.6 3.6-15.6C32 3.6 24.5 3 20 6Z"/></svg><span class="brand__name">${esc(SKINS[skin].name)}</span></span>
      <span class="mtop__who"><button type="button" class="filter" data-action="skin">Otra marca</button><button type="button" class="filter" data-action="logout">Salir</button></span></div>`;
    main.innerHTML = `${mtop}<div class="view">${(views[view] || viewHoy)()}</div>`;
    updateBadge();
    if (view === "pacientes") { const s = $("#search"); if (s && document.activeElement !== s && search) { s.focus(); s.setSelectionRange(search.length, search.length); } }
  }
  window.addEventListener("hashchange", () => { route(); main.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: "instant" }); });

  // ---------- Hoy ----------
  function viewHoy() {
    const t = today();
    const pendingDay = (d) => appts(d).some((a) => ["reservado", "pendiente", "confirmado", "en-sala", "en-consulta"].includes(a.status));
    let day = t;
    for (let i = 0; i < 8 && !pendingDay(day); i++) day = addDays(t, i + 1);
    if (!pendingDay(day)) day = firstWorkDay(t);
    const isToday = sameDay(day, t);
    const dayEnded = !isToday && appts(t).length > 0;
    let list = appts(day);
    const fresh = C.webBookings().filter((b) => myPros().some((p) => p.id === b.pro) && fromKey(b.date) >= t && b.status !== "cancelado");
    if (isRecep() && hoyFilter !== "todos") list = list.filter((a) => a.pro === hoyFilter);
    const live = list.filter(active);
    const count = (f) => live.filter(f).length;
    const now = live.find((a) => a.status === "en-consulta") || live.find((a) => a.status === "en-sala") || live.find((a) => ["confirmado", "pendiente", "reservado"].includes(a.status));
    const greet = new Date().getHours() < 13 ? "Buen día" : new Date().getHours() < 20 ? "Buenas tardes" : "Buenas noches";

    return `
      <header class="vhead">
        <div>
          <h1>${greet}${isRecep() ? "" : `, ${esc(firstName(proById(user).name))}`}</h1>
          <p>${isToday ? cap(longDate(day)) : dayEnded ? `La agenda de hoy ya terminó. Esto es lo de ${dayLabel(day).toLowerCase()}, ${longDate(day)}.` : `Hoy no hay consultas. Próximo día con turnos: ${longDate(day)}.`}</p>
        </div>
        <a class="btn btn--ghost btn--sm" href="#agenda">Ver la agenda</a>
      </header>

      ${fresh.length ? `<section class="fresh" aria-labelledby="fresh-t">
        <h2 id="fresh-t">Reservas nuevas desde la web</h2>
        <ul>${fresh.map((a) => { const p = C.getPatient(a.patient); return `<li><button type="button" class="fresh__item" data-appt="${esc(a.id)}">
          <span class="fresh__dot" aria-hidden="true"></span><strong>${esc(p.name)}</strong><span>${dayLabel(fromKey(a.date))} ${hhmm(a.min)}, ${esc(typeById(a.type).name.toLowerCase())}${isRecep() ? ` con ${esc(proById(a.pro).name)}` : ""}</span></button></li>`; }).join("")}</ul>
      </section>` : ""}

      <ul class="counts" aria-label="Resumen del día">
        <li><b>${live.length}</b> turnos</li>
        <li><b>${count((a) => ["confirmado", "atendido", "en-sala", "en-consulta"].includes(a.status))}</b> confirmados o atendidos</li>
        <li><b>${count((a) => a.status === "pendiente")}</b> sin confirmar</li>
        <li><b>${count((a) => a.type === "urgencia")}</b> urgencias</li>
        <li><b>${count((a) => a.type === "primera")}</b> primeras consultas</li>
      </ul>

      ${isRecep() ? `<div class="filters" role="group" aria-label="Filtrar por profesional">
        <button type="button" class="filter" data-filter="todos" aria-pressed="${hoyFilter === "todos"}">Todos</button>
        ${PROS.filter((p) => C.proHours(p, day)).map((p) => `<button type="button" class="filter" data-filter="${p.id}" aria-pressed="${hoyFilter === p.id}">${esc(p.name)}</button>`).join("")}
      </div>` : ""}

      <div class="today">
        ${now ? nowCard(now) : `<div class="nowcard nowcard--empty"><p>No quedan pacientes por atender ${isToday ? "hoy" : "ese día"}.</p></div>`}
        <ol class="timeline" aria-label="Turnos del día">
          ${list.length ? list.map((a) => row(a, { showPro: isRecep() })).join("") : `<li class="empty">No hay turnos.</li>`}
        </ol>
      </div>`;
  }

  function nowCard(a) {
    const p = C.getPatient(a.patient);
    const label = a.status === "en-consulta" ? "En consulta ahora" : a.status === "en-sala" ? "Esperando en sala" : "Próximo paciente";
    return `<article class="nowcard">
      <p class="nowcard__k">${label}${isRecep() ? `, ${esc(proById(a.pro).name)}` : ""}</p>
      <p class="nowcard__time">${hhmm(a.min)}</p>
      <h2>${esc(p.name)}</h2>
      <p class="nowcard__reason">${typeTag(a.type)} ${esc(a.reason)}</p>
      ${p.health ? `<p class="alert"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 2.8 19.5h18.4L12 3.5Z"/><path d="M12 10v4.2M12 16.8v.2"/></svg>${esc(p.health)}</p>` : ""}
      ${p.kid ? `<p class="nowcard__meta">${p.age} años, viene con ${esc(p.parent)}</p>` : ""}
      <div class="nowcard__actions">
        ${a.status === "en-consulta" ? `<button type="button" class="btn btn--solid btn--sm" data-status="atendido" data-id="${esc(a.id)}">Terminar consulta</button>`
          : a.status === "en-sala" ? `<button type="button" class="btn btn--solid btn--sm" data-status="en-consulta" data-id="${esc(a.id)}">Hacer pasar</button>`
          : `<button type="button" class="btn btn--solid btn--sm" data-status="en-sala" data-id="${esc(a.id)}">Llegó</button>`}
        <a class="btn btn--ghost btn--sm" href="#paciente-${esc(p.id)}">Ver ficha</a>
      </div>
    </article>`;
  }

  function row(a, { showPro }) {
    const p = C.getPatient(a.patient);
    const past = ["atendido", "ausente", "cancelado"].includes(a.status);
    return `<li><button type="button" class="trow${past ? " is-past" : ""}" data-appt="${esc(a.id)}">
      <span class="trow__time">${hhmm(a.min)}</span>
      <span class="trow__main"><strong>${esc(p.name)}${p.health ? ` <span class="dot-alert" title="${esc(p.health)}" aria-label="Tiene una alerta">!</span>` : ""}${a.source === "web-nueva" ? ` <span class="new">Nueva</span>` : ""}</strong>
        <span>${typeTag(a.type)} ${esc(a.reason)}</span>${showPro ? `<span class="trow__pro">${esc(proById(a.pro).name)}</span>` : ""}</span>
      ${chip(a.status)}
    </button></li>`;
  }

  // ---------- Agenda ----------
  function viewAgenda() {
    const d = agendaDate;
    if (isRecep()) {
      const working = PROS.filter((p) => C.proHours(p, d));
      const off = PROS.filter((p) => !C.proHours(p, d));
      return `${agendaHead(cap(longDate(d)), "día")}
        ${working.length ? `<div class="cols" style="--n:${working.length}">${working.map((p) => column(`<strong>${esc(p.name)}</strong><span>${esc(p.spec)}</span>`, p, d)).join("")}</div>` : `<p class="empty">El consultorio está cerrado este día.</p>`}
        ${off.length && working.length ? `<p class="muted">No atienden este día: ${off.map((p) => esc(p.name)).join(", ")}.</p>` : ""}`;
    }
    const pro = proById(user);
    const monday = addDays(d, -((d.getDay() + 6) % 7));
    const days = [0, 1, 2, 3, 4, 5].map((i) => addDays(monday, i)).filter((x) => C.proHours(pro, x));
    return `${agendaHead(`Semana del ${monday.getDate()} de ${C.MONTHS[monday.getMonth()]}`, "semana")}
      <div class="cols" style="--n:${days.length}">${days.map((x) => column(`<strong>${dayLabel(x)}</strong><span>${shortDate(x)}</span>`, pro, x, sameDay(x, today()))).join("")}</div>`;
  }
  function agendaHead(title, unit) {
    return `<header class="vhead">
      <div><h1>${title}</h1><p>${isRecep() ? "Agenda de todos los profesionales" : "Tu agenda"}</p></div>
      <div class="pager" role="group" aria-label="Cambiar ${unit}">
        <button type="button" class="pager__btn" data-move="-1" aria-label="${unit === "día" ? "Día anterior" : "Semana anterior"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
        <button type="button" class="btn btn--ghost btn--sm" data-move="0">Hoy</button>
        <button type="button" class="pager__btn" data-move="1" aria-label="${unit === "día" ? "Día siguiente" : "Semana siguiente"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
      </div>
    </header>`;
  }
  function column(head, pro, d, current) {
    const slots = C.slotsOf(pro, d);
    const nowM = C.nowMin();
    return `<section class="col${current ? " is-today" : ""}"><header class="col__head">${head}</header><ol class="slots-col">
      ${slots.map((m) => {
        const a = C.apptAt(pro, d, m);
        const isNow = sameDay(d, today()) && m <= nowM && nowM < m + 30;
        if (!a || a.status === "cancelado") {
          const urg = C.isUrgentSlot(pro, m);
          return `<li class="cell cell--free${urg ? " cell--urg" : ""}${isNow ? " is-now" : ""}"><span class="cell__time">${hhmm(m)}</span><span>${urg ? "Lugar de urgencia" : "Libre"}</span></li>`;
        }
        const p = C.getPatient(a.patient);
        return `<li class="cell${isNow ? " is-now" : ""}"><button type="button" class="appt appt--${a.type} st-${STATUS[a.status].tone}" data-appt="${esc(a.id)}">
          <span class="cell__time">${hhmm(m)}</span>
          <span class="appt__name">${esc(p.name)}${p.health ? ' <span class="dot-alert" aria-label="Tiene una alerta">!</span>' : ""}</span>
          <span class="appt__meta">${typeById(a.type).short}, ${STATUS[a.status].label.toLowerCase()}</span>
        </button></li>`;
      }).join("")}
    </ol></section>`;
  }

  // ---------- Pacientes ----------
  function viewPacientes() {
    const idx = patientList();
    const q = search.trim().toLowerCase();
    const rows = [...idx.entries()].map(([id, list]) => ({ p: C.getPatient(id), list }))
      .filter(({ p }) => p && (!q || p.name.toLowerCase().includes(q) || p.phone.replace(/\D/g, "").includes(q.replace(/\D/g, "") || "§")))
      .sort((a, b) => a.p.name.localeCompare(b.p.name, "es"));
    return `<header class="vhead">
        <div><h1>Pacientes</h1><p>${isRecep() ? "Todos los pacientes del consultorio" : "Los pacientes que atendés"} en los últimos 4 meses.</p></div>
      </header>
      <div class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
        <label class="sr" for="search">Buscar paciente</label>
        <input id="search" type="search" placeholder="Buscar por nombre o celular" value="${esc(search)}" autocomplete="off"></div>
      ${rows.length ? `<ul class="plist">${rows.map(({ p, list }) => {
        const last = lastVisit(list), next = nextVisit(list);
        return `<li><a class="prow" href="#paciente-${esc(p.id)}">
          <span class="avatar" aria-hidden="true">${esc(p.name.split(" ").map((w) => w[0]).slice(0, 2).join(""))}</span>
          <span class="prow__main"><strong>${esc(p.name)}${p.health ? ' <span class="dot-alert" aria-label="Tiene una alerta">!</span>' : ""}</strong>
            <span>${p.kid ? `${p.age} años, con ${esc(p.parent)}` : esc(p.phone)}</span></span>
          <span class="prow__col"><small>Última visita</small>${last ? shortDate(fromKey(last.date)) : "Todavía no vino"}</span>
          <span class="prow__col"><small>Próximo turno</small>${next ? `${dayLabel(fromKey(next.date))} ${hhmm(next.min)}` : "Sin turno"}</span>
        </a></li>`;
      }).join("")}</ul>` : `<p class="empty">No hay pacientes que coincidan con "${esc(search)}". Probá con el apellido o con parte del celular.</p>`}`;
  }

  function viewPaciente(id) {
    const p = C.getPatient(id);
    if (!p) return `<p class="empty">No encontramos ese paciente. <a href="#pacientes">Volver a pacientes</a></p>`;
    const list = patientList().get(id) || C.patientAppts(id);
    const next = nextVisit(list), last = lastVisit(list);
    const proIds = [...new Set(list.map((a) => a.pro))];
    // Un plan como máximo: el del profesional con más visitas.
    const top = proIds.sort((x, y) => list.filter((a) => a.pro === y).length - list.filter((a) => a.pro === x).length)[0];
    const plans = top ? [{ pid: top, plan: C.planFor(p, top) }].filter((x) => x.plan) : [];
    const ctrl = controlInfo(p, list);
    const sent = C.reminderSent(p.id);
    const noteKey = `p:${p.id}`;
    return `<p class="crumb"><a href="#pacientes">Pacientes</a></p>
      <header class="vhead vhead--patient">
        <span class="avatar avatar--lg" aria-hidden="true">${esc(p.name.split(" ").map((w) => w[0]).slice(0, 2).join(""))}</span>
        <div><h1>${esc(p.name)}</h1>
          <p>${p.age ? `${p.age} años` : "Paciente nuevo"}${p.kid ? `, viene con ${esc(p.parent)}` : ""}. ${esc(p.phone)}. ${p.fromWeb ? "Se registró al reservar online." : `Paciente desde ${p.since}.`}</p></div>
      </header>
      ${p.health ? `<p class="alert alert--block"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 2.8 19.5h18.4L12 3.5Z"/><path d="M12 10v4.2M12 16.8v.2"/></svg><span><strong>Antes de atender:</strong> ${esc(p.health)}</span></p>` : ""}
      <div class="fgrid">
        <section class="box">
          <h2>Próximo turno</h2>
          ${next ? `<p class="box__big">${dayLabel(fromKey(next.date))}, ${hhmm(next.min)}</p><p>${esc(typeById(next.type).name)} con ${esc(proById(next.pro).name)}</p><p>${chip(next.status)}</p>`
            : `<p>No tiene turnos reservados.</p>`}
        </section>
        <section class="box">
          <h2>Control de 6 meses</h2>
          ${ctrl.booked ? `<p class="box__big">Reservado</p><p>${dayLabel(fromKey(ctrl.booked.date))} a las ${hhmm(ctrl.booked.min)} con ${esc(proById(ctrl.booked.pro).name)}.</p>`
            : ctrl.due ? (ctrl.due <= today()
            ? `<p class="box__big box__big--warn">Vencido hace ${Math.round((today() - ctrl.due) / 864e5)} días</p><p>${sent ? "Le mandamos el recordatorio." : "Todavía no le avisamos."}</p>${sent ? "" : `<button type="button" class="btn btn--ghost btn--sm" data-remind="${esc(p.id)}">Mandar recordatorio</button>`}`
            : `<p class="box__big">${cap(longDate(ctrl.due))}</p><p>El recordatorio sale solo una semana antes.</p>`) : `<p>Se programa después de la primera consulta.</p>`}
        </section>
        ${plans.map(({ pid, plan }) => `<section class="box box--wide">
          <h2>Tratamiento en curso</h2>
          <p class="box__big">${esc(plan.name)}</p>
          <p>${esc(proById(pid).name)}. ${plan.cuotas} cuotas de $ ${plan.monto.toLocaleString("es-UY")}.</p>
          <div class="meter" role="img" aria-label="${plan.pagas} de ${plan.cuotas} cuotas pagas"><span style="width:${(plan.pagas / plan.cuotas) * 100}%"></span></div>
          <p class="meter__label"><strong>${plan.pagas} de ${plan.cuotas} cuotas pagas.</strong> Faltan $ ${((plan.cuotas - plan.pagas) * plan.monto).toLocaleString("es-UY")}.</p>
        </section>`).join("")}
        <section class="box box--wide">
          <h2><label for="pnote">Notas</label></h2>
          <textarea id="pnote" class="note" rows="3" data-note="${esc(noteKey)}" placeholder="Lo que conviene recordar de este paciente">${esc(C.apptAt ? noteOf(noteKey) : "")}</textarea>
          <p class="muted">Se guarda solo. En un sistema real, esta ficha se conecta con la historia clínica que ya use el consultorio.</p>
        </section>
      </div>
      <section class="history" aria-labelledby="hist-t">
        <h2 id="hist-t">Historial</h2>
        ${list.length ? `<ol class="timeline">${[...list].reverse().map((a) => `<li><button type="button" class="trow${fromKey(a.date) < today() ? " is-past" : ""}" data-appt="${esc(a.id)}">
          <span class="trow__time trow__time--date">${shortDate(fromKey(a.date))}</span>
          <span class="trow__main"><strong>${esc(a.reason)}</strong><span>${typeTag(a.type)} ${esc(proById(a.pro).name)}, ${hhmm(a.min)}</span></span>
          ${chip(a.status)}</button></li>`).join("")}</ol>` : `<p class="empty">Sin turnos en los últimos 4 meses.</p>`}
        ${last ? "" : ""}
      </section>`;
  }
  function controlInfo(p, list) {
    const t = today();
    const booked = list.find((a) => a.type === "control" && fromKey(a.date) >= t && a.status !== "cancelado");
    if (booked) return { booked };
    const done = [...list].reverse().find((a) => a.type === "control" && a.status === "atendido");
    if (done) return { due: addDays(fromKey(done.date), 182) };
    if (p.lastControlDays == null) return {};
    return { due: addDays(t, 182 - p.lastControlDays) };
  }
  const notes = (() => { try { return JSON.parse(localStorage.getItem("pexo-demo-odontologia-notas") || "{}"); } catch (e) { return {}; } })();
  const noteOf = (k) => notes[k] || "";
  function saveNote(k, v) { notes[k] = v; try { localStorage.setItem("pexo-demo-odontologia-notas", JSON.stringify(notes)); } catch (e) { /* nada */ } }

  // ---------- Recordatorios ----------
  function viewRecordatorios() {
    const tomorrow = firstWorkDay(addDays(today(), 1));
    const list = appts(tomorrow).filter(active);
    const reply = (a) => a.status === "confirmado" ? ["ok", "Confirmó"] : a.status === "pendiente" ? (C.rand(a.id + "rep") < 0.3 ? ["warn", "Pidió cambiar el horario"] : ["idle", "Todavía no contestó"]) : ["idle", "Se envía mañana a las 10:00"];
    const due = [...patientList().entries()].map(([id, list]) => ({ p: C.getPatient(id), c: controlInfo(C.getPatient(id) || {}, list) }))
      .filter(({ p, c }) => p && c.due && c.due <= today()).sort((a, b) => a.c.due - b.c.due);
    const clinic = SKINS[skin].name;
    return `<header class="vhead"><div><h1>Recordatorios</h1><p>Salen solos por WhatsApp. Acá ves quién contestó y a quién hay que llamar.</p></div></header>
      <div class="rgrid">
        <section class="box box--wide" aria-labelledby="r1">
          <h2 id="r1">Turnos de ${dayLabel(tomorrow).toLowerCase()}</h2>
          <p class="muted">Mensaje que reciben el día antes, a las 10:00: <q>Hola ${esc(list[0] ? C.getPatient(list[0].patient).name.split(" ")[0] : "Ana")}, te recordamos tu turno en ${esc(clinic)} mañana a las ${list[0] ? hhmm(list[0].min) : "9:00"}. ¿Venís?</q></p>
          ${list.length ? `<ul class="rlist">${list.map((a) => { const p = C.getPatient(a.patient); const [tone, txt] = reply(a); return `<li>
            <button type="button" class="rrow" data-appt="${esc(a.id)}"><span class="trow__time">${hhmm(a.min)}</span>
            <span class="trow__main"><strong>${esc(p.name)}</strong><span>${isRecep() ? esc(proById(a.pro).name) : esc(a.reason)}</span></span>
            <span class="chip chip--${tone}">${txt}</span></button></li>`; }).join("")}</ul>` : `<p class="empty">No hay turnos ese día.</p>`}
        </section>
        <section class="box box--wide" aria-labelledby="r2">
          <h2 id="r2">Controles de 6 meses vencidos</h2>
          <p class="muted">Pacientes a los que ya les toca el control. El sistema les escribe solo; desde acá podés mandarlo de nuevo.</p>
          ${due.length ? `<ul class="rlist">${due.slice(0, 14).map(({ p, c }) => { const s = C.reminderSent(p.id); return `<li class="rrow rrow--static">
            <span class="trow__main"><a href="#paciente-${esc(p.id)}"><strong>${esc(p.name)}</strong></a><span>Le tocaba hace ${Math.max(1, Math.round((today() - c.due) / 864e5 / 7))} semanas</span></span>
            ${s ? `<span class="chip chip--ok">Enviado hoy</span>` : `<button type="button" class="btn btn--ghost btn--sm" data-remind="${esc(p.id)}">Mandar recordatorio</button>`}</li>`; }).join("")}</ul>` : `<p class="empty">Nadie tiene el control vencido.</p>`}
        </section>
      </div>`;
  }
  function updateBadge() {
    const n = appts(firstWorkDay(addDays(today(), 1))).filter((a) => a.status === "pendiente").length;
    const b = $("#nav-badge");
    b.hidden = !n; b.textContent = n; b.setAttribute("aria-label", `${n} sin confirmar`);
  }

  // ---------- Detalle del turno ----------
  const drawer = $("#drawer");
  function findAppt(id) {
    const [key, proId, m] = id.split("|");
    return C.apptAt(proById(proId), fromKey(key), Number(m));
  }
  function openAppt(id) {
    const a = findAppt(id);
    if (!a) return;
    const p = C.getPatient(a.patient);
    const t = typeById(a.type);
    $("#drawer-kicker").textContent = `${dayLabel(fromKey(a.date))}, ${hhmm(a.min)} a ${hhmm(a.min + t.min)}`;
    $("#drawer-title").textContent = p.name;
    const btn = (st, label, kind = "ghost") => `<button type="button" class="btn btn--${kind} btn--sm" data-status="${st}" data-id="${esc(a.id)}"${a.status === st ? ' aria-pressed="true"' : ""}>${label}</button>`;
    $("#drawer-body").innerHTML = `<div class="pane">
      <p class="dmeta">${chip(a.status)} ${typeTag(a.type)} ${a.source === "web-nueva" || a.source === "web" ? `<span class="chip chip--idle">Reservó online</span>` : ""}</p>
      <dl class="dl">
        <div><dt>Motivo</dt><dd>${esc(a.reason)}</dd></div>
        <div><dt>Profesional</dt><dd>${esc(proById(a.pro).name)}</dd></div>
        <div><dt>Celular</dt><dd>${esc(p.phone)}</dd></div>
        ${p.kid ? `<div><dt>Acompañante</dt><dd>${esc(p.parent)}</dd></div>` : ""}
      </dl>
      ${p.health ? `<p class="alert alert--block"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 2.8 19.5h18.4L12 3.5Z"/><path d="M12 10v4.2M12 16.8v.2"/></svg><span>${esc(p.health)}</span></p>` : ""}
      <h3 class="dh">Estado</h3>
      <div class="dactions">
        ${btn("confirmado", "Confirmó")}${btn("en-sala", "Llegó")}${btn("en-consulta", "En consulta")}${btn("atendido", "Atendido")}${btn("ausente", "No vino")}
      </div>
      <h3 class="dh"><label for="anote">Notas de la consulta</label></h3>
      <textarea id="anote" class="note" rows="4" data-anote="${esc(a.id)}" placeholder="Qué se hizo, qué queda para la próxima">${esc(a.note)}</textarea>
      <div class="dfoot">
        <a class="btn btn--solid btn--sm" href="#paciente-${esc(p.id)}" data-action="close-drawer">Ver ficha del paciente</a>
        ${a.status !== "cancelado" ? `<button type="button" class="btn btn--ghost btn--sm btn--danger" data-status="cancelado" data-id="${esc(a.id)}">Cancelar turno</button>` : ""}
      </div>
    </div>`;
    if (!drawer.open) drawer.showModal();
  }

  // ---------- Avisos ----------
  function toast(msg) {
    const el = document.createElement("p");
    el.className = "toast"; el.textContent = msg;
    $("#toasts").append(el);
    setTimeout(() => el.classList.add("is-out"), 2600);
    setTimeout(() => el.remove(), 3000);
  }

  // ---------- Marca ----------
  let skin = C.getSkin();
  function applySkin() {
    document.documentElement.dataset.skin = skin;
    document.querySelectorAll("[data-skin-text]").forEach((el) => { el.textContent = SKINS[skin][el.dataset.skinText]; });
    document.querySelector('meta[name="theme-color"]').content = SKINS[skin].theme;
    document.title = `Panel del consultorio, ${SKINS[skin].name}`;
  }

  // ---------- Eventos ----------
  document.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-login],[data-action],[data-appt],[data-status],[data-filter],[data-move],[data-remind]");
    if (!t) return;
    if (t.dataset.login) return enter(t.dataset.login);
    if (t.dataset.action === "logout") return logout();
    if (t.dataset.action === "skin") { skin = skin === "arenal" ? "prado" : "arenal"; C.saveSkin(skin); applySkin(); route(); return; }
    if (t.dataset.action === "close-drawer") { drawer.close(); return; }
    if (t.dataset.appt) return openAppt(t.dataset.appt);
    if (t.dataset.status) {
      C.setStatus(t.dataset.id, t.dataset.status); invalidate();
      toast(t.dataset.status === "cancelado" ? "Turno cancelado. El horario quedó libre en la web." : `Listo: ${STATUS[t.dataset.status].label.toLowerCase()}.`);
      if (drawer.open) openAppt(t.dataset.id);
      route(); return;
    }
    if (t.dataset.filter) { hoyFilter = t.dataset.filter; route(); return; }
    if (t.dataset.move) {
      const n = Number(t.dataset.move), step = isRecep() ? 1 : 7;
      agendaDate = n === 0 ? today() : addDays(agendaDate, n * step);
      if (isRecep() && agendaDate.getDay() === 0) agendaDate = addDays(agendaDate, n || 1);
      route(); return;
    }
    if (t.dataset.remind) { C.markReminder(t.dataset.remind); toast("Recordatorio enviado por WhatsApp."); route(); }
  });
  drawer.addEventListener("click", (ev) => { if (ev.target === drawer) drawer.close(); });
  drawer.addEventListener("close", () => route());

  let noteTimer;
  document.addEventListener("input", (ev) => {
    const el = ev.target;
    if (el.id === "search") { search = el.value; const pos = el.selectionStart; route(); const s = $("#search"); s.focus(); s.setSelectionRange(pos, pos); return; }
    if (el.dataset.note) { clearTimeout(noteTimer); noteTimer = setTimeout(() => saveNote(el.dataset.note, el.value), 300); }
    if (el.dataset.anote) { clearTimeout(noteTimer); noteTimer = setTimeout(() => C.setNote(el.dataset.anote, el.value), 300); }
  });

  // Si otra pestaña (la web) guarda una reserva, el panel se actualiza.
  window.addEventListener("storage", () => location.reload());

  applySkin();
  if (user && (user === "recepcion" || proById(user))) enter(user);
  else { $("#login").hidden = false; renderLogin(); }
})();
