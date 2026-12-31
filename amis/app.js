{
const KEY = 'reprise-amis-v1', $ = s => document.querySelector(s), app = $('#app');
const lvl = () => ['debutant', 'intermediaire', 'regulier'].indexOf((S.p || PLAN.DEF).niveau);
/* def : objectif proposé selon le profil ; ok : test proposé ou non */
const GOALS = [
  { id: 'pompes', n: 'Pompes d’affilée', p: 'force', u: 'reps', def: () => ({ 0: 10, 5: 20, 16: 30 })[S.p.pompes], ok: () => can('pompes') || can('pompesg'), how: 'Une série jusqu’à ce que la technique se dégrade. Sur les genoux, ça compte aussi.' },
  { id: 'planche', n: 'Planche tenue', p: 'force', u: 's', def: () => [60, 90, 120][lvl()], ok: () => can('planche'), how: 'Chrono arrêté dès que le bassin descend.' },
  { id: 'corde', n: 'Corde sans pause', p: 'endurance', u: 's', def: () => [60, 120, 180][lvl()], ok: () => can('corde'), how: 'Un accrochage de moins de 3 secondes ne compte pas.' },
  { id: 'genoux', n: 'Montées de genoux', p: 'endurance', u: 's', def: () => [60, 90, 120][lvl()], ok: () => !can('corde') && can('genoux'), how: 'Sans pause, à un rythme que tu peux garder.' },
  { id: 'squatbas', n: 'Squat profond tenu', p: 'mobilite', u: 's', def: () => [45, 90, 120][lvl()], ok: () => can('squatbas'), how: 'Talons au sol, sans se tenir.' },
  { id: 'bras', n: 'Tour de bras', p: 'repos', u: 'cm', body: 1, how: 'Bras contracté, au plus large.' },
  { id: 'taille', n: 'Tour de taille', p: 'repos', u: 'cm', body: 1, how: 'Au niveau du nombril, le matin.' },
  { id: 'poids', n: 'Poids', p: 'repos', u: 'kg', body: 1, how: 'Le matin à jeun, une fois par semaine.' }
];
const can = id => PLAN.can(id, 'maison') || ((S.p.lieu !== 'maison' || S.at && S.at.p === 'salle') && PLAN.can(id, 'salle'));
const tests = () => GOALS.filter(g => !g.body && g.ok());
const aim = g => S.goals[g.id].target ?? (g.def ? g.def() : 0);
const FEEL = { facile: 'Facile', bien: 'Bien dosée', dur: 'Trop dure' };

/* ——— Dates locales ——— */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const date = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const plus = (s, n) => { const d = date(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const fr = (s, o = { day: 'numeric', month: 'long' }) => date(s).toLocaleDateString('fr-FR', o);

/* Séance du programme qui correspond, version salle ou maison */
const core = id => id.replace(/h$/, ''), baseIn = (id, order) => order.find(s => core(s) === core(id)) || id, base = id => baseIn(id, S.order);

/* ——— Remplacements ——— */
const ZONES = { cuisses: 'Cuisses', ischios: 'Arrière des cuisses', fessiers: 'Fessiers', mollets: 'Mollets, chevilles', hanches: 'Hanches', dos: 'Dos', pectoraux: 'Pectoraux', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', abdos: 'Abdos', souffle: 'Cœur, souffle' };
const atHome = x => PLAN.can(x.id, 'maison');
/* Charge suivie : tout à la salle, et à la maison pour qui a des haltères */
const weighs = (id, sid) => EX[id].w && (PLAN.SESSIONS[sid].at === 'salle' || S.p.eq.includes('halt') && (PLAN.NEED[id] || []).includes('halt'));
/* Remplaçants possibles : même mesure (répétitions ou temps), même famille, matériel du lieu, pas déjà dans la séance.
   near : partage une zone sans avoir la même zone principale */
function options(sid, from) {
  const it = PLAN.build(sid, 1).find(i => (i.from || i.ex) === from); if (!it || it.moves) return { same: [], near: [] };
  const o = EX[from], k = it.sec ? 't' : 'r', soft = x => x.p === 'mobilite', used = PLAN.build(sid, 1).flatMap(i => i.moves || i.ex);
  const all = Object.values(EX).filter(x => x.id !== from && x.id !== 'marche' && x.k.includes(k) && PLAN.can(x.id, PLAN.SESSIONS[sid].at) && (soft(x) === soft(o) || x.id === 'birddog' && o.g[0] === 'abdos' || x.g[0] === o.g[0] && [x.id, from].includes('apart')) && (!used.includes(x.id) || (S.subs[sid] || {})[from] === x.id) && !PLAN.SESSIONS[sid].items.some(i => i.ex === x.id));
  const score = x => x.g.filter(g => o.g.includes(g)).length;
  return { same: all.filter(x => x.g[0] === o.g[0]).sort((a, b) => score(b) - score(a)), near: all.filter(x => x.g[0] !== o.g[0] && score(x)).sort((a, b) => score(b) - score(a)).slice(0, 4) };
}
const hasOptions = (sid, from) => { const o = options(sid, from); return o.same.length + o.near.length > 0; };

/* ——— Données ——— */
const num = (v, max = 100000) => { const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : 0; };
const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const byDay = (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0;
/* Reconstruit un état propre : sert au chargement et à l’import */
function clean(o) {
  o = o && typeof o === 'object' ? o : {};
  const out = { sound: o.sound !== false, health: o.health === true, at: o.at && isDate(o.at.d) && ['salle', 'maison'].includes(o.at.p) ? { d: o.at.d, p: o.at.p } : null, name: typeof o.name === 'string' ? o.name.trim().slice(0, 24) : '', msg: num(o.msg), mix: null, ch: [], circ: null, subs: {}, doses: {}, order: [], p: null, w: 1, ok: [], logs: [], goals: {}, run: null };
  /* Le profil d’abord : il fixe les séances */
  const q = QUIZ.sane(o.p); if (QUIZ.full(q)) out.p = q;
  out.order = PLAN.make(out.p || PLAN.DEF);
  const list = [...new Set((Array.isArray(o.order) ? o.order : []).filter(s => out.order.includes(s)))];
  if (list.length === out.order.length) out.order = list;
  /* Séances conseillées : on les recrée avant de lire l’historique */
  for (const id of [...(Array.isArray(o.logs) ? o.logs.map(l => l && l.s) : []), o.run && o.run.s, ...Object.keys(o.subs || {}), ...Object.keys(o.doses || {})]) PLAN.revive(id);
  const m = o.mix || {}, lim = (v, a, b) => Math.min(b, Math.max(a, Math.round(num(v)))), has = (l, v) => l.includes(v);
  out.mix = { f: (Array.isArray(m.f) ? m.f : []).filter(f => Object.hasOwn(PLAN.FOCUS, f)).slice(0, 4), min: has(QUIZ.DUREE, m.min) ? m.min : 0, lvl: Object.hasOwn(PLAN.TABATA, m.lvl) ? m.lvl : '', v: num(m.v, 99), type: has(['force', 'cardio', 'tabata', 'mobilite'], m.type) ? m.type : '', alt: num(m.alt, 99), own: m.own === true, day: isDate(m.day) ? m.day : '', tired: m.tired === true, pain: (Array.isArray(m.pain) ? m.pain : []).filter(p => Object.hasOwn(PLAN.PAIN, p)) };
  out.ch = (Array.isArray(o.ch) ? o.ch : []).filter(c => c && /^c[a-z0-9]+$/.test(c.id) && EX[c.ex] && isDate(c.from) && num(c.goal) && num(c.days)).map(c => ({ id: c.id, ex: c.ex, goal: num(c.goal, 2000), days: num(c.days, 365), from: c.from, time: /^\d\d:\d\d$/.test(c.time) ? c.time : '18:00', log: Object.fromEntries(Object.entries(c.log || {}).filter(([d]) => isDate(d)).map(([d, n]) => [d, num(n, 5000)])) }));
  if (Array.isArray(o.circ)) out.circ = o.circ.filter(c => c && /^k[a-z0-9]+$/.test(c.id) && Array.isArray(c.moves)).map(c => ({ id: c.id, n: String(c.n || 'Circuit').slice(0, 30), moves: [...new Set(c.moves.filter(e => typeof e === 'string' && Object.hasOwn(EX, e)))].slice(0, 10), sec: lim(c.sec, 10, 90), rest: lim(c.rest, 5, 60), tours: lim(c.tours, 1, 10), pause: lim(c.pause, 15, 180), warm: c.warm !== false })).filter(c => c.moves.length > 1);
  if (Array.isArray(o.logs)) out.logs = o.logs.filter(l => l && isDate(l.d) && PLAN.SESSIONS[l.s]).map(l => {
    const ex = {};
    for (const id in l.ex || {}) if (EX[id] && Array.isArray(l.ex[id])) ex[id] = l.ex[id].map(s => ({ kg: num(s.kg), r: num(s.r), t: num(s.t), s: num(s.s) }));
    return { d: l.d, s: l.s, w: Math.min(12, Math.max(1, num(l.w) || 1)), mins: num(l.mins), feel: FEEL[l.feel] ? l.feel : '', ex };
  }).sort(byDay);
  if (o.draft) {
    /* Reprend à la question en cours, ou à la première sans réponse */
    const q = QUIZ.sane(o.draft.q), f = QUIZ.flow(q), g = f.indexOf(QUIZ.gap(q)), i = f.indexOf(o.draft.s);
    out.draft = { s: f[i < 0 ? g : Math.min(i, g)], q, name: String(o.draft.name || '').slice(0, 24), back: o.draft.back === true };
  }
  out.w = Math.min(12, Math.max(1, num(o.w) || (out.logs.length ? out.logs.at(-1).w : 1)));
  out.ok = [...new Set(Array.isArray(o.ok) ? o.ok : out.logs.filter(l => l.w === out.w).map(l => baseIn(l.s, out.order)))].filter(s => out.order.includes(s));
  if (out.ok.length === out.order.length) { out.ok = []; out.w = out.w % 12 + 1; }
  for (const g of GOALS) {
    const v = (o.goals || {})[g.id] || {};
    out.goals[g.id] = { target: v.target == null ? null : num(v.target), vals: (Array.isArray(v.vals) ? v.vals : []).filter(x => x && isDate(x.d)).map(x => ({ d: x.d, v: num(x.v) })) };
  }
  for (const sid in o.subs || {}) for (const f in o.subs[sid] || {}) { const n = o.subs[sid][f]; if (PLAN.SESSIONS[sid] && PLAN.SESSIONS[sid].items.some(i => i.ex === f) && typeof n === 'string' && Object.hasOwn(EX, n)) (out.subs[sid] = out.subs[sid] || {})[f] = n; }
  for (const sid in o.doses || {}) for (const f in o.doses[sid] || {}) { const c = o.doses[sid][f] || {}, n = (v, a, b) => Math.min(b, Math.max(a, Math.round(num(v)))); if (PLAN.SESSIONS[sid] && PLAN.build(sid, 1).some(i => i.key === f) && num(c.sets) && (num(c.sec) || num(c.reps))) (out.doses[sid] = out.doses[sid] || {})[f] = { sets: n(c.sets, 1, 10), ...(num(c.sec) ? { sec: n(c.sec, 10, 3600) } : { reps: n(c.reps, 1, 50) }) }; }
  /* Ancien choix « version maison » du jour */
  if (o.swap && isDate(o.swap.d) && !out.at) out.at = { d: o.swap.d, p: 'maison' };
  const r = o.run;
  if (r && PLAN.SESSIONS[r.s] && isDate(r.d)) out.run = { ...r, week: Math.min(12, Math.max(1, num(r.week) || 1)), i: num(r.i), k: num(r.k), log: r.log || {} };
  return out;
}
let mem = null;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return mem; } };
let S = clean(read());
PLAN.use(() => S.subs, () => S.doses);
/* Sans profil, on commence par le questionnaire */
function boot() { if (S.p) PLAN.make(S.p); else S.draft = S.draft || { s: 'guide', q: {}, name: S.name }; Fig.guide = (S.p || PLAN.DEF).guide; }
boot();
let warned = false;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { mem = S; if (!warned) { warned = true; toast('Ce navigateur ne garde pas les données. Sors de la navigation privée.'); } }
}

/* ——— Déroulé ——— */
const phase = w => PLAN.PHASES[Math.floor((w - 1) / 4)];
const light = w => w % 4 === 0;
const todo = () => S.order.filter(id => !S.ok.includes(id));
/* Lieu choisi pour aujourd’hui, sinon celui prévu par le profil */
const spot = b => S.at && S.at.d === today() ? S.at.p : PLAN.SESSIONS[b].at;
const plan = b => PLAN.SESSIONS[b].at === spot(b) ? b : PLAN.SESSIONS[b].alt;
/* Lieu du jour pour les séances conseillées */
const here = () => S.at && S.at.d === today() ? S.at.p : PLAN.SESSIONS[todo()[0]].at;
const where = () => `<div class="two where" role="group" aria-label="Où tu t’entraînes">${['salle', 'maison'].map(p => `<button data-act="place" data-p="${p}" aria-pressed="${here() === p}">${pic(p)}<span>${p === 'salle' ? 'Salle' : 'Maison'}</span></button>`).join('')}</div>`;
const logsOn = d => S.logs.filter(l => l.d === d);
const recent = n => new Set(S.logs.filter(l => l.d > plus(today(), -n)).map(l => l.d)).size;
const gap = () => S.logs.length ? Math.round((date(today()) - date(S.logs.at(-1).d)) / 864e5) : 0;
const plural = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;

/* Le programme avance quand les séances sont faites, jamais avec le calendrier */
function credit(log) {
  const b = base(log.s), n = S.order.length, w = S.w;
  S.logs.push(log);
  if (PLAN.SESSIONS[log.s].free) return `Séance enregistrée. Ta séance prévue t’attend : ${PLAN.SESSIONS[todo()[0]].n.toLowerCase()}.`;
  if (log.w !== w || !S.order.includes(b)) return 'Séance ajoutée à ton historique.';
  if (!S.ok.includes(b)) S.ok.push(b);
  if (S.ok.length < n) return `${plural(S.ok.length, 'séance')} sur ${n} pour la semaine ${w}.`;
  S.ok = []; S.w = w % 12 + 1;
  return w === 12 ? 'Les 12 semaines sont bouclées. On repart sur un cycle avec tes nouvelles charges.' : `Semaine ${w} terminée. Place à la semaine ${S.w}.`;
}

/* ——— Textes ——— */
const clock = s => s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ' ' + String(s % 60).padStart(2, '0') : ''}` : `${s} s`;
/* Compte à rebours : en minutes dès 100 secondes */
const tick = s => s >= 100 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s);
const dose = i => `${i.sets > 1 ? i.sets + ' × ' : ''}${i.sec ? clock(i.sec) : i.reps}`;
const fmt = n => String(Math.round(n * 10) / 10).replace('.', ',');
const place = s => s.at === 'salle' ? 'Salle' : 'Maison';
const ICO = {
  salle: '<rect x="6" y="4.5" width="4" height="15" rx="2"/><rect x="14" y="4.5" width="4" height="15" rx="2"/><path d="M10 12h4M6 8H4.500A1.500 1.500 0 0 0 3 9.500v5A1.500 1.500 0 0 0 4.500 16H6M18 8h1.500A1.500 1.500 0 0 1 21 9.500v5a1.500 1.500 0 0 1-1.500 1.500H18M3 12H1M21 12h2"/>',
  temps: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  suite: '<path d="M9 6.500h11M9 12h11M9 17.500h11M4 6.500h.01M4 12h.01M4 17.500h.01"/>',
  fait: '<path d="m5.500 12.500 4.200 4.200L18.500 8"/>',
  reglages: '<path d="M4 7.500h9M19 7.500h1M4 16.500h1M11 16.500h9"/><circle cx="16" cy="7.500" r="2.700"/><circle cx="8" cy="16.500" r="2.700"/>',
  suivant: '<path d="M9.500 5.500 16 12l-6.500 6.500"/>',
  changer: '<path d="M4 8.500h14M14.500 5 18 8.500 14.500 12M20 15.500H6M9.500 12 6 15.500 9.500 19"/>',
  partage: '<path d="M12 15V3.500M7.500 7.500 12 3.500l4.500 4M5 12v7a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19v-7"/>',
  tendance: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  defi: '<path d="M6 21V4M6 5h11l-2.500 3.500L17 12H6"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20c1-4 4-6 7.500-6s6.500 2 7.500 6"/>',
  bas: '<path d="m7 10 5 5 5-5"/>',
  conseil: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
  fatigue: '<path d="M3 8h15v8H3zM21 11v2M6.500 11v2"/>',
  douleur: '<path d="M12 4 2.800 20h18.400zM12 10v4.500M12 17.500h.01"/>',
  retour: '<path d="M14.500 5.500 8 12l6.500 6.500"/>',
  maison: '<path d="M5 10.500V19a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19v-8.500"/><path d="M2.500 12 12 3.500l9.500 8.500"/><path d="M9.500 20.500V16a2.500 2.500 0 0 1 5 0v4.500z"/>'
};
const pic = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
const ico = s => pic(s.at === 'salle' ? 'salle' : 'maison');
const lieu = s => `<span class="lieu">${ico(s)}${place(s)}</span>`;
const thumb = x => `<div class="thumb ${x.p}">${Fig.still(x)}</div>`;

let timer = 0;
function toast(msg, undo) {
  const t = $('#toast'); t.textContent = msg; clearTimeout(timer);
  if (undo) { const b = document.createElement('button'); b.className = 'plain'; b.style.color = 'inherit'; b.textContent = 'Annuler'; b.onclick = () => { undo(); t.textContent = ''; }; t.append(b); }
  timer = setTimeout(() => t.textContent = '', undo ? 7000 : 3500);
}

/* ——— Conseil de charge : on monte quand toutes les séries ont atteint l’objectif ——— */
function lastSets(id) {
  for (let i = S.logs.length - 1; i >= 0; i--) { const v = S.logs[i].ex[id]; if (v && v.some(s => s.kg)) return { sets: v.filter(s => s.kg), log: S.logs[i] }; }
}
function advise(id, w, soft) {
  const l = lastSets(id), x = EX[id];
  if (!l) return { kg: 0, txt: `Première fois : choisis un poids où il te resterait ${PLAN.reserve(w)} répétitions possibles.` };
  const kg = Math.max(...l.sets.map(s => s.kg)), past = `Dernière fois : ${fmt(kg)} kg × ${l.sets.map(s => s.r).join(', ')}.`;
  if (light(w) || soft) return { kg: Math.max(x.w, Math.round(kg * .9 / x.w) * x.w), txt: past + (soft ? ' Tu as demandé une séance allégée, on baisse un peu.' : ' Semaine légère, on baisse un peu.') };
  if (l.log.feel !== 'dur' && l.sets.every(s => s.r >= s.t)) return { kg: Math.round((kg + x.w) * 10) / 10, txt: past + ' Objectif atteint, on monte.' };
  return { kg, txt: past + ' Garde ce poids et vise toutes les répétitions.' };
}

/* ——— Écrans ——— */
let sel = null, viewWeek = 0, filter = 'toi', zone = '', query = '', tuning = false;

/* Semaine en cours, du lundi au dimanche */
const monday = d => plus(d, -((date(d).getDay() + 6) % 7));
const DAYS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
const dayLabel = (d, l) => `${fr(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${l.length ? 'entraînement fait, ' + l.map(x => place(PLAN.SESSIONS[x.s]).toLowerCase()).join(' et ') : d < today() ? 'pas d’entraînement' : d === today() ? 'aujourd’hui' : 'à venir'}`;
function strip() {
  const t = today(), m = monday(t);
  return `<div class="days">${DAYS.map((n, i) => {
    const d = plus(m, i), l = logsOn(d);
    return `<button class="day ${l.length ? 'done' : ''}" data-act="day" data-d="${d}" ${d === t ? 'aria-current="date"' : ''} aria-label="${dayLabel(d, l)}"><span>${n[0].toUpperCase()}</span>${d > t ? '<span class="rings"></span>' : rings(dayParts(d))}</button>`;
  }).join('')}</div>`;
}

/* ——— Anneaux : séance du jour et semaine ——— */
const RING = ['seance', 'sem'];
/* Exercices de travail, sans l’échauffement ni le retour au calme ; un exercice présent deux fois ne compte qu’une fois */
const worked = L => [...new Set(L.filter(i => i.kind !== 'prep').flatMap(i => i.moves || i.ex))];
/* Exercices de travail vraiment faits : un vélo d’échauffement ne valide pas le vélo de la séance */
function workDone(l) {
  const L = PLAN.build(l.s, l.w), warm = {}; for (const i of L) if (i.kind === 'prep') warm[i.ex] = (warm[i.ex] || 0) + units(i);
  const work = worked(L); return Object.keys(l.ex).filter(id => l.ex[id].length > (work.includes(id) ? warm[id] || 0 : warm[id] ? 1e9 : 0));
}
/* Une séance notée à la main compte en entier */
function parts(l) { const wn = worked(PLAN.build(l.s, l.w)).length || 1; return { w: Object.values(l.ex).some(v => v.length) ? Math.min(workDone(l).length, wn) : wn, wn }; }
function dayParts(d) {
  const L = logsOn(d).slice(), r = S.run; if (r && d === today()) L.push({ s: r.s, w: r.week, ex: r.log, on: 1 });
  const all = L.map(l => l.on && !Object.keys(l.ex).length ? { ...parts(l), w: 0 } : parts(l)), best = all.sort((a, b) => b.w / b.wn - a.w / a.wn)[0], m = monday(d);
  const n = S.logs.filter(l => l.d >= m && l.d <= d).length;
  return { ...(best || { w: 0, wn: 1 }), n, goal: S.order.length, any: L.length };
}
const fill = p => [p.w / p.wn, Math.min(1, p.n / p.goal)];
function rings(p, big) {
  const t = big ? 14 : 15, g = big ? 2.2 : 3;
  return `<svg class="rings ${big ? 'big' : ''}" viewBox="0 0 100 100" aria-hidden="true">${fill(p).map((v, i) => { const r = 50 - t / 2 - i * (t + g); return `<g class="${RING[i]}" fill="none" stroke-width="${t}"><circle cx="50" cy="50" r="${r}" opacity=".24"/>${v > 0 ? `<circle class="arc" cx="50" cy="50" r="${r}" pathLength="100" stroke-dasharray="100" style="stroke-dashoffset:${100 - v * 100}" stroke-linecap="round" transform="rotate(-90 50 50)"/>` : ''}</g>`; }).join('')}</svg>`;
}
function ringCard(p) {
  const row = (k, n, a, b, u) => `<div class="${k}"><dt>${n}</dt><dd>${a}<span>/${b}</span> <small>${u}</small></dd></div>`;
  return `<div class="card ringcard">${rings(p, 1)}<dl>${row('seance', 'Séance', p.w, p.wn, 'exercices')}${row('sem', 'Semaine', p.n, p.goal, 'séances')}</dl></div>`;
}

/* ——— Bonjour : le mot du jour s’affiche au lancement de la séance ——— */
const esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
function helloText() {
  const t = !S.logs.length ? 'debut' : gap() >= 4 ? 'retour' : recent(7) >= 3 && S.msg % 2 ? 'elan' : 'tous', l = HELLO[t];
  return l[S.msg % l.length].replace(/ ([:;!?])/g, '\u00a0$1');
}
const backBtn = `<button class="round" data-act="back" aria-label="Retour">${pic('retour')}</button>`;
/* Ligne qui mène à un autre écran */
const link = (href, img, t, s, c = '') => `<a class="weekrow ${c}" href="#${href}">${img ? thumb(EX[img]) : ''}<span><b>${t}</b><span class="s">${s}</span></span>${pic('suivant')}</a>`;

/* ——— Calendrier ——— */
let calMode = 'mois', calAt = '', calDay = '', adding = false;
const inPeriod = k => S.logs.filter(l => l.d.startsWith(k));
const shift = (k, n) => k.length === 4 ? String(+k + n) : iso(new Date(+k.slice(0, 4), +k.slice(5) - 1 + n, 1, 12)).slice(0, 7);
const monthName = (k, o = { month: 'long' }) => fr(k + '-01', o);
const hours = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : `${m} min`;
/* Cases d’un mois, précédées des vides qui calent le 1er sur son jour */
function monthDays(k) {
  const n = new Date(+k.slice(0, 4), +k.slice(5), 0).getDate(), pad = (date(k + '-01').getDay() + 6) % 7;
  return [...Array(pad).fill(''), ...Array.from({ length: n }, (_, i) => `${k}-${String(i + 1).padStart(2, '0')}`)];
}
function summary(k) {
  const L = inPeriod(k), days = new Set(L.map(l => l.d)).size, mins = L.reduce((a, l) => a + l.mins, 0), gym = L.filter(l => PLAN.SESSIONS[l.s].at === 'salle').length;
  const year = k.length === 4, now = today().slice(0, k.length), before = shift(k, -1), was = inPeriod(before).length, dif = L.length - was;
  const than = year ? `qu’en ${before}` : 'qu’en ' + monthName(before);
  let note = '';
  if (was) note = (k === now ? 'Pour l’instant, ' : '') + (dif ? `${plural(Math.abs(dif), 'séance')} de ${dif > 0 ? 'plus' : 'moins'} ${than}.` : `autant de séances ${than}.`);
  if (year && L.length) {
    const by = {}; L.forEach(l => by[l.d.slice(0, 7)] = (by[l.d.slice(0, 7)] || 0) + 1);
    const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
    note = `Ton meilleur mois : ${monthName(top[0])}, avec ${plural(top[1], 'séance')}. ` + (note && note[0].toUpperCase() + note.slice(1));
  }
  note = note && note[0].toUpperCase() + note.slice(1);
  const cell = (v, t, c) => `<div class="${c}"><dd>${v}</dd><dt>${t}</dt></div>`;
  return `<section><h2 style="margin-bottom:12px">Résumé ${year ? 'de ' + k : (/^[ao]/.test(monthName(k)) ? 'd’' : 'de ') + monthName(k)}</h2>${L.length ? `<dl class="stats">${cell(days, days > 1 ? 'jours entraînés' : 'jour entraîné', 'seance')}${cell(hours(mins), 'd’entraînement', '')}${cell(gym, gym > 1 ? 'séances en salle' : 'séance en salle', 'sem')}${cell(L.length - gym, L.length - gym > 1 ? 'séances à la maison' : 'séance à la maison', '')}</dl>${note ? `<p style="margin-top:14px">${note}</p>` : ''}` : `<p>Aucune séance ${year ? 'cette année-là' : 'ce mois-là'}.</p>`}</section>`;
}
function dayCard(d) {
  const l = S.logs.map((l, i) => ({ l, i })).filter(x => x.l.d === d), t = fr(d, { weekday: 'long', day: 'numeric', month: 'long' });
  const list = l.map(({ l, i }) => { const s = PLAN.SESSIONS[l.s]; return `<div class="row between" style="flex-wrap:nowrap"><span style="flex:1"><b>${s.n}</b><br><span class="s">${[place(s), l.mins ? l.mins + ' min' : '', l.feel ? FEEL[l.feel].toLowerCase() : ''].filter(Boolean).join(', ')}</span></span>${Object.keys(l.ex).length ? `<a class="btn" href="#recap-${i}">Récap</a>` : ''}<button data-act="dellog" data-i="${i}" aria-label="Supprimer ${s.n}">Supprimer</button></div>`; }).join('');
  const form = adding ? `<form data-add="${d}" class="stack"><label class="f">Séance<select id="add-s">${[...S.order, ...S.order.map(x => PLAN.SESSIONS[x].alt).filter(Boolean)].map(x => `<option value="${x}">${PLAN.SESSIONS[x].n}, ${place(PLAN.SESSIONS[x]).toLowerCase()}</option>`).join('')}</select></label><label class="f">Durée en minutes<input id="add-m" inputmode="numeric" autocomplete="off" value="${PLAN.minutes(S.order[0], S.w)}"></label><button class="go">Ajouter la séance</button><button type="button" class="plain" data-act="addlog">Annuler</button></form>` : '';
  return `<div class="card stack" style="margin-top:14px"><h2 class="cap">${t}</h2>${l.length ? ringCard(dayParts(d)) : ''}${list || (adding ? '' : `<p class="s">${d > today() ? 'Ce jour est à venir.' : d === today() ? 'Pas encore d’entraînement aujourd’hui.' : 'Pas d’entraînement ce jour-là.'}</p>`)}${form}${!adding && d <= today() ? `<button data-act="addlog">${l.length ? 'Ajouter une autre séance' : 'Ajouter une séance faite'}</button>` : ''}</div>`;
}
function vCalendar() {
  const t = today(), year = calMode === 'annee', k = (calAt || t).slice(0, year ? 4 : 7), now = t.slice(0, k.length);
  const title = year ? k : monthName(k, { month: 'long', year: 'numeric' });
  const head = `<div class="row between" style="flex-wrap:nowrap;margin-block:18px 12px"><button class="round" data-act="cal" data-n="-1" aria-label="${year ? 'Année précédente' : 'Mois précédent'}">${pic('retour')}</button><h2 class="cap" aria-live="polite">${title}</h2><button class="round" data-act="cal" data-n="1" aria-label="${year ? 'Année suivante' : 'Mois suivant'}" ${k >= now ? 'disabled' : ''}>${pic('suivant')}</button></div>`;
  const done = new Set(S.logs.map(l => l.d));
  const body = year
    ? `<div class="year">${Array.from({ length: 12 }, (_, i) => { const m = `${k}-${String(i + 1).padStart(2, '0')}`, n = new Set(inPeriod(m).map(l => l.d)).size; return `<button data-act="month" data-m="${m}" ${m > t.slice(0, 7) ? 'disabled' : ''} aria-label="${monthName(m)}, ${plural(n, 'jour')} d’entraînement"><span class="row between"><b class="cap">${monthName(m, { month: 'short' })}</b><span>${n || ''}</span></span><span class="mini">${monthDays(m).map(d => d ? `<i class="${done.has(d) ? 'on' : ''}"></i>` : '<i class="no"></i>').join('')}</span></button>`; }).join('')}</div>`
    : `<div class="month"><div class="heads" aria-hidden="true">${DAYS.map(d => `<span>${d}</span>`).join('')}</div>${monthDays(k).map(d => { if (!d) return '<span></span>'; const l = logsOn(d); return `<button data-act="pickday" data-d="${d}" class="${l.length ? 'done' : ''} ${d > t ? 'later' : ''}" ${d === t ? 'aria-current="date"' : ''} aria-pressed="${d === calDay}" aria-label="${dayLabel(d, l)}"><b>${date(d).getDate()}</b>${l.length ? rings(dayParts(d)) : '<span class="rings none"></span>'}</button>`; }).join('')}</div>${calDay.startsWith(k) ? dayCard(calDay) : ''}`;
  return `<div class="wrap"><section>${backBtn}<h1 style="margin-top:16px">Calendrier</h1><div class="two" style="margin-top:16px"><button data-act="calmode" data-m="mois" aria-pressed="${!year}">Mois</button><button data-act="calmode" data-m="annee" aria-pressed="${year}">Année</button></div>${head}${body}</section>${summary(k)}</div>`;
}

const doseLine = i => [dose(i) + (i.sec ? '' : i.sets > 1 ? '' : ' répétitions'), i.side ? 'par côté' : '', i.sets > 1 ? 'repos ' + clock(i.rest) : ''].filter(Boolean).join(', ');
const names = i => i.round ? 'Ton circuit' : i.moves.map((m, n) => n ? EX[m].n.toLowerCase() : EX[m].n).join(' et ');
const itemsList = (id, w) => `<div class="stack">${PLAN.build(id, w).map(i => itemRow(id, i)).join('')}</div>`;
function itemRow(id, i) {
  if (i.round) return `<p class="s">${i.tours} tours : ${i.sec} s d’effort, ${i.rest} s de repos, ${clock(i.pause)} entre les tours.</p>${i.moves.map(m => `<div class="item"><a href="#exo-${m}">${thumb(EX[m])}<span><b>${EX[m].n}</b>${EX[m].eq === EX[m].n ? '' : `<span class="dose">${EX[m].eq}</span>`}</span></a></div>`).join('')}`;
  if (i.moves) return `<div class="item"><span class="duo">${i.moves.map(m => `<a href="#exo-${m}" aria-label="${EX[m].n}">${thumb(EX[m])}</a>`).join('')}<span><b>${names(i)}</b><span class="dose">${i.sets} tours : ${i.sec} s d’effort, ${i.rest} s de repos</span></span></span></div>`;
  const x = EX[i.ex], f = i.from || i.ex;
  return `<div class="item"><a href="#exo-${i.ex}">${thumb(x)}<span><b>${x.n}</b><span class="dose">${doseLine(i)}</span>${i.plan ? `<span class="s">prévu : ${dose({ ...i, ...i.plan })}</span>` : ''}${i.from ? `<span class="s">à la place de : ${EX[f].n}</span>` : ''}</span></a><a class="btn round" href="#changer-${id}-${i.key}" aria-label="Ajuster ou remplacer ${x.n}">${pic('reglages')}</a></div>`;
}
function vChange(sid, key) {
  /* « velo.2 » : le deuxième vélo de la séance */
  const from = key.split('.')[0], o = options(sid, from), x = EX[from], cur = (S.subs[sid] || {})[from], s = PLAN.SESSIONS[sid];
  const opt = y => `<button class="opt" data-act="sub" data-s="${sid}" data-f="${from}" data-x="${y.id}" aria-pressed="${(cur || from) === y.id}">${thumb(y)}<span><b>${y.n}</b><span class="s">${y.m}</span><span class="s">${y.eq}</span></span></button>`;
  const block = (t, l, p) => l.length ? `<section><h2>${t}</h2><p class="s" style="margin:4px 0 12px">${p}</p><div class="stack">${l.map(opt).join('')}</div></section>` : '';
  const w = doseWeek(sid), it = doseItem(sid, key), now = EX[it.ex], min = doseMin(sid, it), v = it.sec || it.reps, plan = it.plan || it;
  const step = (k, label, val, low, high) => `<div class="step"><button data-act="dose" data-s="${sid}" data-f="${key}" data-k="${k}" data-n="-1" aria-label="Moins, ${label}" ${low ? 'disabled' : ''}>−</button><div><span class="s">${label}</span><b>${val}</b></div><button data-act="dose" data-s="${sid}" data-f="${key}" data-k="${k}" data-n="1" aria-label="Plus, ${label}" ${high ? 'disabled' : ''}>+</button></div>`;
  const quick = CARDIO.includes(it.ex) ? `<div><p class="s" style="margin-bottom:8px">En continu, une seule série</p><div class="four">${[10, 15, 20, 30].map(m => `<button data-act="doseto" data-s="${sid}" data-f="${key}" data-v="${m * 60}" aria-pressed="${it.sets === 1 && it.sec === m * 60}" ${min > 1 ? 'disabled' : ''}>${m} min</button>`).join('')}</div></div>` : '';
  return `<div class="wrap"><section><button class="round" data-act="back" aria-label="Retour">${pic('retour')}</button><h1 style="margin-top:16px">${now.n}</h1><p class="s" style="margin-top:8px">${s.n}, ${place(s).toLowerCase()}</p></section>
  <section style="padding-top:20px"><div class="card stack tune">${step('sets', 'Séries', it.sets, it.sets <= min, it.sets >= 10)}${step('v', (it.sec ? 'Durée' : 'Répétitions') + (it.side ? ' par côté' : it.sets > 1 ? ' par série' : ''), it.sec ? clock(it.sec) : it.reps, v <= (it.sec ? 10 : 1), v >= (it.sec ? 3600 : 50))}${quick}
  <p class="s">${it.plan ? `Prévu en semaine ${w} : ${dose({ ...it, ...plan })}. Ton réglage reste en place chaque semaine.` : `C’est ce qui est prévu en semaine ${w}.`} La séance dure ${PLAN.minutes(sid, w)} min.</p>
  ${it.plan ? `<button data-act="dosereset" data-s="${sid}" data-f="${key}">Remettre ce qui était prévu</button>` : ''}<button class="go" data-act="back">C’est bon</button></div></section>
  ${o.same.length + o.near.length ? `<section><h2 style="margin-bottom:4px">Faire un autre exercice</h2><p class="s" style="margin-bottom:12px">Ton choix reste en place jusqu’à ce que tu le changes.</p>${opt(x)}</section>` : ''}${block('Même muscle', o.same, 'Zone principale : ' + ZONES[x.g[0]].toLowerCase() + '.')}${block('Zone proche', o.near, 'Ils travaillent en partie les mêmes muscles.')}</div>`;
}
/* ——— Séries, répétitions et durée au choix ——— */
const CARDIO = ['velo', 'tapis', 'rameur', 'corde', 'marche'], MACHINES = ['velo', 'tapis', 'rameur'];
const doseWeek = sid => S.run && S.run.s === sid ? S.run.week : viewWeek || S.w;
const doseItem = (sid, f) => PLAN.build(sid, doseWeek(sid)).find(i => i.key === f);
/* En séance, on ne descend pas sous les séries déjà faites */
function doseMin(sid, it) { const r = S.run; if (!r || r.s !== sid) return 1; const c = items()[r.i]; return c.key === it.key ? (it.sec && it.side ? Math.floor(r.k / 2) : r.k) + 1 : 1; }
function setDose(sid, f, sets, v) {
  const it = doseItem(sid, f), p = it.plan || it, m = { ...(S.doses[sid] || {}) }, r = S.run;
  if (v === undefined || sets === p.sets && v === (it.sec ? p.sec : p.reps)) delete m[f]; else m[f] = { sets, ...(it.sec ? { sec: v } : { reps: v }) };
  S.doses = { ...S.doses, [sid]: m };
  /* La série en cours repart avec la nouvelle durée */
  if (r && r.s === sid) { const c = items()[r.i]; if (c.key === f) { r.k = Math.min(r.k, units(c) - 1); if (r.ph !== 'rest' || r.ready) { r.ph = 'work'; r.left = 0; r.ready = 0; } } }
  save(); redraw();
}

const testDue = () => (S.w === 1 || light(S.w)) && !tests().every(g => S.goals[g.id].vals.some(v => v.d > plus(today(), -14)));
/* Aujourd’hui : une seule question, « je m’y mets ? ». Le détail de la séance est derrière « exercices ». */
function vToday() {
  const t = today(), r = S.run, h = new Date().getHours(), done = !sel && !r && logsOn(t).at(-1), nxt = todo()[0], b = sel || nxt, id = r ? r.s : done ? done.s : plan(b), w = r ? r.week : done ? done.w : S.w;
  const s = PLAN.SESSIONS[id], L = PLAN.build(id, w), first = L.find(i => i.kind !== 'prep') || L[0], again = S.ok.includes(b), away = gap(), rec = done && Object.keys(done.ex).length;
  const card = !S.logs.length ? `<div class="card stack"><h2>Avance à ton rythme</h2><p>Les séances s’enchaînent dans l’ordre, sans jour imposé. Si tu sautes un jour, rien n’est raté : la suivante t’attend. Vise ${S.order.length} séances par semaine.</p><p class="s">${S.p.avis ? 'Attends l’accord de ton médecin avant de commencer.' : 'Si un geste te fait mal, arrête et change d’exercice.'}</p></div>`
    : !r && away > 9 && w > 1 ? `<div class="card stack"><h2>${away} jours sans séance</h2><p>Reviens en douceur : refais une semaine plus facile avant de continuer.</p><button data-act="setweek" data-w="${w - 1}">Reprendre à la semaine ${w - 1}</button></div>`
    : !r && !done && recent(7) >= 6 ? `<div class="card"><h3>Six jours sur sept</h3><p class="s">Tu as bien travaillé. Un jour de repos t’aidera plus qu’une séance de plus.</p></div>` : '';
  const act = r ? '<a class="btn go" href="#entrainement">Reprendre</a>'
    : done ? `${rec ? `<a class="btn go" href="#recap-${S.logs.indexOf(done)}">Voir et partager</a>` : ''}<p class="s">${recent(7) >= 6 ? 'Prends un jour de repos demain, une marche suffit.' : `Prochaine séance : ${PLAN.SESSIONS[nxt].n.toLowerCase()}, demain ou quand tu peux.`}</p><div class="two"><button data-act="pick" data-s="${nxt}">Enchaîner</button><a class="btn" href="#entrainer">Autre chose</a></div>`
    : `<button class="go" data-act="start" data-s="${id}" data-w="${w}">${again ? 'Refaire' : 'Commencer'}</button><a class="btn plain" href="#entrainer">Faire autre chose</a>`;
  const infos = r || done ? `<p class="infos">${lieu(s)}<span>${pic('temps')}${done ? done.mins : PLAN.minutes(id, w)} min</span></p>`
    : `<div class="facts"><label class="pl">${pic(s.at)}<select id="at" aria-label="Où tu t’entraînes">${['salle', 'maison'].map(p => `<option value="${p}" ${s.at === p ? 'selected' : ''}>${p === 'salle' ? 'Salle' : 'Maison'}</option>`).join('')}</select>${pic('bas')}</label><span>${PLAN.minutes(id, w)} min</span><a href="#seance-${b}">${plural(L.length, 'exercice')}${pic('suivant')}</a></div>`;
  return `<div class="wrap today">
    <div class="row between top"><span><span class="s date">${fr(t, { weekday: 'long', day: 'numeric', month: 'long' })}</span><b class="hey">${h >= 18 || h < 4 ? 'Bonsoir' : 'Bonjour'}${S.name ? ' ' + esc(S.name) : ''}</b></span><a class="btn round" href="#reglages" aria-label="Réglages">${pic('profil')}</a></div>
    ${strip()}
    <div class="hero">${done ? ringCard({ ...dayParts(t), ...parts(done) }) : `<button class="figbox" data-fig="${first.ex}" aria-label="Mettre l’animation en pause ou la relancer"></button>`}
      <p class="s">${r ? 'Séance en cours' : done ? 'Séance faite' : `Semaine ${w}, séance ${S.order.indexOf(base(id)) + 1} sur ${S.order.length}`}</p><h1>${s.n}</h1>${infos}<div class="stack">${act}</div></div>
    ${defiToday()}${card}</div>`;
}

/* ——— Conseil ———
   Tout vient de l’historique : ce qui a été travaillé, et quand. Un muscle se repose environ 48 h. */
const MUS = { jambes: 'jambes', fessiers: 'fessiers', dos: 'dos', epaules: 'épaules', pectoraux: 'poitrine', biceps: 'biceps', triceps: 'triceps' };
const musOf = ex => ({ cuisses: 'jambes', ischios: 'jambes', mollets: 'jambes' })[EX[ex].g[0]] || EX[ex].g[0];
/* Ce qu’une séance a fait travailler, sans l’échauffement. On part des exercices vraiment faits :
   si le profil a changé depuis, la séance d’origine n’a plus la même composition. */
const typeOf = ex => EX[ex].g[0] === 'souffle' || ['swing', 'fermier', 'climber'].includes(ex) ? 'cardio' : EX[ex].p === 'mobilite' ? 'mobilite' : EX[ex].g[0] === 'abdos' ? 'abdos' : 'force';
function trained(l) {
  const L = PLAN.build(l.s, l.w), work = worked(L), did = Object.keys(l.ex).filter(id => l.ex[id].length), tab = L.filter(i => i.moves).flatMap(i => i.moves), prep = L.filter(i => i.kind === 'prep').map(i => i.ex);
  const list = did.length ? did.filter(e => work.includes(e) || !prep.includes(e)) : work, mus = new Set(), types = new Set();
  for (const e of list) { const t = typeOf(e); if (t !== 'mobilite') mus.add(musOf(e)); types.add(tab.includes(e) ? 'tabata' : t); }
  return { mus, types };
}
/* Nombre de jours depuis la dernière fois : Infinity si jamais */
function body() {
  const t = today(), mus = {}, type = {}, at = (o, k) => o[k] ?? Infinity;
  for (const l of S.logs) { const n = between(l.d, t); if (n < 0) continue; const w = trained(l); w.mus.forEach(m => mus[m] = Math.min(at(mus, m), n)); w.types.forEach(k => type[k] = Math.min(at(type, k), n)); }
  const days = new Set(S.logs.map(l => l.d)); let row = 0; for (let d = days.has(t) ? t : plus(t, -1); days.has(d); d = plus(d, -1)) row++;
  return { mus: m => at(mus, m), type: k => at(type, k), row, now: days.has(t) };
}
const ago = n => n === 0 ? 'aujourd’hui' : n === 1 ? 'hier' : n < 7 ? fr(plus(today(), -n), { weekday: 'long' }) : `il y a ${n} jours`;
const since = n => n < 7 ? 'depuis ' + ago(n) : n < 60 ? `depuis ${n} jours` : 'depuis longtemps';
const ensemble = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l.at(-1) : l[0] || '';
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
/* Le type conseillé aujourd’hui, avec sa raison */
function advice() {
  const b = body(), f = b.type('force'), c = Math.min(b.type('cardio'), b.type('tabata'));
  if (!S.logs.length) return { type: 'force', why: 'Pour commencer, une séance corps entier est la meilleure base.' };
  if (b.now) return { type: 'mobilite', why: 'Tu t’es déjà entraîné aujourd’hui. Un peu de souplesse suffit, ou rien du tout.' };
  if (Math.min(f, c) > 9) return { type: 'force', why: 'Ça fait un moment. On reprend par une séance corps entier, sans forcer.' };
  if (b.row >= 3) return { type: 'mobilite', why: `Tu as enchaîné ${b.row} jours. Une séance douce t’aidera à récupérer.` };
  if (f >= 2 && (c <= f + 2 || !canDo(['cardio']))) return { type: 'force', why: f === Infinity ? 'Tu n’as pas encore fait de force ici.' : `${c < 2 ? `${cap1(ago(c))}, c’était cardio. ` : ''}Tu n’as pas fait de force ${since(f)}.` };
  if (c >= 2 && canDo(['cardio'])) { const t = !PLAN.soft() && S.logs.length > 5 && b.type('tabata') > b.type('cardio') ? 'tabata' : 'cardio'; return { type: t, why: c === Infinity ? 'Tu n’as pas encore fait de cardio ici. Ton souffle en a besoin aussi.' : `Ton souffle n’a pas travaillé ${since(c)}.` }; }
  return { type: 'mobilite', why: 'Tu as bien travaillé ces deux derniers jours. Récupère en douceur.' };
}
const SPLIT = [['jambes', 'fessiers'], ['dos', 'epaules'], ['pectoraux', 'triceps'], ['dos', 'biceps'], ['epaules', 'triceps'], ['dos', 'abdos']];
/* Réglages de départ tirés du profil : durée et niveau du Tabata */
const mixMin = () => Math.max(S.mix.min || S.p.duree, PLAN.least(S.mix.f.length)), mixLvl = () => PLAN.soft() ? 'facile' : S.mix.lvl || ['facile', 'moyen', 'difficile'][lvl()];
const mixId = (o = {}) => { const m = { ...S.mix, ...o }; return PLAN.propose({ f: m.f, at: here(), min: Math.max(S.mix.min || S.p.duree, PLAN.least(m.f.length)), lvl: m.tired ? 'facile' : mixLvl(), v: m.v, tired: m.tired, pain: m.pain, own: m.own }); };
const canDo = f => !!mixId({ f, own: false });
/* Zones de force possibles, de la plus reposée à la moins reposée. On ménage aussi ce que la prochaine séance prévue fera travailler. */
function zones() {
  const b = body(), full = b.type('force') > 9, nxt = new Set(PLAN.build(plan(todo()[0]), S.w).filter(i => i.kind !== 'prep').map(i => musOf(i.ex)));
  const score = g => { const f = g.filter(x => MUS[x]); return Math.min(...f.map(m => Math.min(8, b.mus(m)))) * 2 + f.reduce((a, m) => a + Math.min(8, b.mus(m)), 0) / f.length - f.filter(m => nxt.has(m)).length - (f.some(m => b.mus(m) < 2) ? 50 : 0); };
  const l = SPLIT.filter(canDo).sort((x, y) => score(y) - score(x));
  return full && canDo(['force']) ? [['force'], ...l] : l;
}
/* Applique le conseil : l’appli choisit la zone, « alt » passe à la proposition suivante */
function propose(type, alt = 0) {
  const m = S.mix; Object.assign(m, { type, alt, own: false, v: 0 });
  if (m.day !== today()) Object.assign(m, { day: today(), tired: false, pain: [] });
  if (type !== 'force') {
    m.f = [type]; m.v = alt % 12;
  } else { const z = zones(); m.f = z.length ? z[alt % z.length] : ['force']; m.v = z.length ? Math.floor(alt / z.length) % 12 : 0; }
  save();
}
/* Pourquoi cette séance */
function whyCard() {
  const m = S.mix, b = body(), ms = m.f.filter(f => MUS[f]), rest = Object.keys(MUS).filter(k => b.mus(k) < 2), hot = ms.filter(k => rest.includes(k)), ready = ms.filter(k => !rest.includes(k)); let t;
  if (hot.length) t = `${cap1(ensemble(hot.map(k => MUS[k])))} : déjà au travail ${ago(Math.min(...hot.map(b.mus)))}. ${m.own ? 'Garde des charges légères, ou choisis une autre zone.' : 'Toutes les zones récupèrent encore : reste léger, ou préfère la mobilité.'}`;
  else if (m.own) t = 'C’est ton choix, et ces zones sont prêtes à travailler.';
  else if (m.type === 'force' && m.f[0] === 'force') t = S.logs.length ? 'Ça fait un moment que tu n’as pas fait de force. On reprend par tout le corps.' : 'Au début, travailler tout le corps est ce qui fait progresser le plus vite.';
  else if (m.type === 'force') { const far = Math.min(...ms.map(b.mus)); t = `${rest.length ? `${cap1(ensemble(rest.map(k => MUS[k])))} : au travail ${ago(Math.min(...rest.map(b.mus)))}, on laisse récupérer. ` : ''}${far === Infinity ? 'Cette zone n’a pas encore travaillé ici.' : `Cette zone n’a pas travaillé ${since(far)}.`}`; }
  else if (m.type === 'mobilite') t = b.row >= 3 ? `Tu as enchaîné ${b.row} jours. Bouger en douceur aide à récupérer.` : 'Pour garder des gestes amples et moins de raideur. Sans fatigue.';
  else { const c = Math.min(b.type('cardio'), b.type('tabata')); t = c === Infinity ? 'Tu n’as pas encore travaillé ton souffle ici.' : c < 2 ? `Ton souffle a déjà travaillé ${ago(c)}. Vas-y à ton rythme.` : `Ton souffle n’a pas travaillé ${since(c)}.`; }
  const dots = ms.length ? `<div class="dots9">${ready.length ? `<span><i></i>Prêt : ${ensemble(ready.map(k => MUS[k]))}</span>` : ''}${rest.length ? `<span class="w"><i></i>Au repos : ${ensemble(rest.map(k => MUS[k]))}</span>` : ''}</div>` : '';
  return `<div class="why"><b>Pourquoi cette séance ?</b><p>${t}</p>${dots}</div>`;
}

const mixInfo = () => { const m = S.mix; if (m.day !== today()) Object.assign(m, { day: today(), tired: false, pain: [] }); const id = m.f.length ? mixId() : ''; return { m, id, mins: id ? PLAN.minutes(id, S.w) : 0 }; };
const stop = t => `<div class="wrap"><section class="stack">${backBtn}<h1>${t}</h1><p>Ton profil demande l’avis d’un médecin. Les efforts intenses peuvent attendre son accord.</p><p class="s">Une fois l’accord obtenu, change ta réponse dans ton profil.</p><a class="btn go" href="#entrainer">Voir les autres envies</a><a class="btn" href="#reglages">Mon profil</a></section></div>`;
/* Dernier Tabata : on propose le niveau d’après ou d’avant selon le ressenti */
function tabHint() {
  const K = Object.keys(PLAN.TABATA), l = S.logs.filter(l => PLAN.SESSIONS[l.s].items.some(i => i.lvl) && l.feel).at(-1); if (!l || PLAN.soft()) return '';
  const i = K.indexOf(PLAN.SESSIONS[l.s].items.find(i => i.lvl).lvl), to = l.feel === 'facile' ? K[i + 1] : l.feel === 'dur' ? K[i - 1] : '';
  return to ? ` Le dernier t’a paru ${l.feel === 'dur' ? 'trop dur' : 'facile'} : essaie ${PLAN.TABATA[to].n.toLowerCase()}.` : '';
}
const COMBOS = [['pectoraux', 'triceps'], ['dos', 'biceps'], ['jambes', 'fessiers'], ['force', 'tabata'], ['cardio', 'abdos']];
const comboName = c => c.map((f, i) => i ? PLAN.FOCUS[f].toLowerCase().replace('tabata', 'Tabata') : PLAN.FOCUS[f]).join(' et ');
/* S’entraîner : on choisit une envie, l’appli choisit le reste */
const TYPES = [['force', 'Charges et muscle', 'goblet'], ['cardio', 'Souffle et endurance', 'genoux'], ['tabata', 'Court et intense', 'jack'], ['mobilite', 'Souplesse et aisance', 'thorax']];
function vTrain() {
  const a = advice(), A = active(), L = circs(), c = L.length === 1 ? L[0] : null;
  return `<div class="wrap"><section><h1>S’entraîner</h1></section>
  <section class="stack" style="padding-top:20px"><h2>Envie de quoi ?</h2><div class="types">${TYPES.map(([k, d, i]) => `<button data-act="type" data-t="${k}" class="${a.type === k ? 'rec' : ''}"><b>${PLAN.FOCUS[k]}</b><span class="s">${d}</span>${a.type === k ? '<em>Conseillé</em>' : ''}<img src="${Fig.src(EX[i], 2)}" width="640" height="552" alt=""></button>`).join('')}</div>
  <div class="say">${pic('conseil')}<p><b>Aujourd’hui, je te conseille ${{ force: 'la force', cardio: 'le cardio', tabata: 'un Tabata', mobilite: 'la mobilité' }[a.type]}.</b> ${a.why}</p></div></section>
  <section class="stack"><h2>Aussi</h2>${link('programme', '', 'Mon programme', `Semaine ${S.w} sur 12, ${plural(S.ok.length, 'séance')} sur ${S.order.length}`, 'slim')}${link('circuits', '', 'Mes circuits Tabata', c ? `${esc(c.n)}, ${circLine(c)}` : `${L.length} circuits enregistrés`, 'slim')}${link(S.ch.length ? 'defis' : 'defi', '', 'Défis', A.length ? `${A.length} en cours, jour ${chStat(A[0]).day} sur ${A[0].days}` : 'Un petit objectif chaque jour', 'slim')}${link('exercices', '', 'Tous les exercices', `${Object.keys(EX).length - 1} mouvements expliqués`, 'slim')}</section></div>`;
}
/* La séance proposée : la zone, la raison, puis « Commencer » ou « Adapter » */
function vMix() {
  const { m, id, mins } = mixInfo(), none = m.f.filter(f => !canDo([f])).map(f => PLAN.FOCUS[f].toLowerCase()), tags = [m.tired ? ['tired', 'Séance allégée'] : 0, ...m.pain.map(p => [p, 'Sans : ' + PLAN.PAIN[p].n.toLowerCase()])].filter(Boolean);
  const tagRow = tags.length ? `<div class="pick tags">${tags.map(([k, n]) => `<button data-act="untag" data-k="${k}" aria-label="Enlever : ${n}">${n}<span aria-hidden="true">×</span></button>`).join('')}</div>` : '', hurt = m.pain.length ? '<p class="s">Arrête si un mouvement fait mal. Si la douleur dure ou t’inquiète, vois un médecin.</p>' : '';
  if (m.f.includes('tabata') && S.p.avis) return stop('Pas de Tabata pour l’instant');
  if (!id && !m.pain.length) return `<div class="wrap"><section class="stack">${backBtn}<h1>Pas possible ici</h1><p>${none.length ? `Avec ton matériel et ton profil, je n’ai pas assez d’exercices pour : ${ensemble(none)}.` : 'Avec ton matériel et ton profil, je n’ai pas assez d’exercices pour cette séance.'}</p><button class="go" data-act="adapt">Adapter</button><a class="btn" href="#reglages">Voir mon matériel et mon profil</a></section></div>`;
  if (!id) return `<div class="wrap"><section class="stack">${backBtn}<h1>On se repose ?</h1><p>Avec les zones à éviter, il ne reste pas assez d’exercices sûrs pour cette séance.</p>${tagRow}${hurt}<button class="go" data-act="adapt">Adapter</button><a class="btn" href="#entrainer">Choisir une autre envie</a></section></div>`;
  const s = PLAN.SESSIONS[id], L = PLAN.build(id, S.w), hot = m.f.includes('tabata'), LV = m.tired ? 'facile' : mixLvl(), T = PLAN.TABATA[LV];
  return `<div class="hero page mix"><div class="wrap">${backBtn}<button class="figbox" data-fig="${(L.find(i => i.kind !== 'prep') || L[0]).ex}" aria-label="Mettre l’animation en pause ou la relancer"></button><p class="s">${m.own ? 'Ta composition' : m.type ? PLAN.FOCUS[m.type] + ', proposé pour toi' : 'Séance au choix'}</p><h1>${s.n}</h1>
  <div class="facts"><label class="pl">${pic(here())}<select id="at" aria-label="Où tu t’entraînes">${['salle', 'maison'].map(p => `<option value="${p}" ${here() === p ? 'selected' : ''}>${p === 'salle' ? 'Salle' : 'Maison'}</option>`).join('')}</select>${pic('bas')}</label><span>${mins} min</span></div>
  <div class="stack">${tagRow}${whyCard()}${hurt}${mins < mixMin() - 10 ? '<p class="s">Un peu plus court que ta durée habituelle : les premières semaines montent en douceur, et on ne répète pas les mêmes exercices.</p>' : ''}${hot ? `${PLAN.soft() ? '' : `<div class="three">${Object.entries(PLAN.TABATA).map(([k, t]) => `<button data-act="mixset" data-k="lvl" data-v="${k}" aria-pressed="${LV === k}">${t.n}</button>`).join('')}</div>`}<p class="s">${T.sec} s d’effort, ${T.rest} s de repos, ${T.sets} tours.${tabHint()}</p>` : ''}${S.run ? '<a class="btn go" href="#entrainement">Reprendre la séance en cours</a>' : `<button class="go" data-act="start" data-s="${id}" data-w="${S.w}">Commencer</button>`}<button data-act="adapt">Adapter</button></div></div></div>
  <div class="wrap">${hot ? `<section class="stack">${gearCard(L.flatMap(i => i.moves || []))}${link('circuits', '', 'Choisir moi-même les exercices', 'Mes circuits : effort, repos, tours et pause', 'slim')}</section>` : ''}<section><h2 style="margin-bottom:14px">Au programme</h2>${itemsList(id, S.w)}</section></div>`;
}
/* ——— « Adapter » : des situations, pas de l’anatomie ——— */
const sheet = document.createElement('dialog'); sheet.id = 'adapt'; sheet.setAttribute('aria-label', 'Adapter la séance'); document.body.append(sheet);
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
function vAdapt(view = '') {
  const m = S.mix, min9 = mixMin(), on = v => `aria-pressed="${v}"`, need = PLAN.least(m.f.length), home = here() === 'maison', op = (k, i, t, s, v = '') => `<button class="op" data-act="${k}" ${v}><i>${pic(i)}</i><span><b>${t}</b><span class="s">${s}</span></span>${pic('suivant')}</button>`, head = (t, s) => `<h2>${t}</h2>${s ? `<p class="s">${s}</p>` : ''}`, ok = '<button class="go" data-act="adaptok">C’est bon</button>';
  const html = view === 'temps' ? head('Combien de minutes ?') + `<div class="nums">${QUIZ.DUREE.map(n => `<button data-act="mixmin" data-v="${n}" ${on(min9 === n)} ${n < need ? 'disabled' : ''}>${n}</button>`).join('')}</div>${need > 15 ? `<p class="s">Avec ${m.f.length} thèmes, compte au moins ${need} min.</p>` : ''}` + ok
    : view === 'mal' ? head('Où as-tu mal ?', 'On enlève les exercices qui sollicitent cette zone.') + `<div class="pick">${Object.entries(PLAN.PAIN).map(([k, p]) => `<button data-act="mixpain" data-k="${k}" ${on(m.pain.includes(k))}>${p.n}</button>`).join('')}</div><p class="s">Ce n’est pas un avis médical. Si la douleur est forte, dure ou t’inquiète, repose-toi et vois un médecin.</p>` + ok
    : view === 'moi' ? head('Tu travailles quoi ?', 'Un ou plusieurs thèmes, quatre au plus.') + `<div class="pick">${['pectoraux', 'dos', 'epaules', 'biceps', 'triceps', 'jambes', 'fessiers', 'abdos', 'force', 'cardio', 'tabata', 'mobilite'].map(f => `<button data-act="mixf" data-f="${f}" ${on(m.own && m.f.includes(f))}>${PLAN.FOCUS[f]}</button>`).join('')}</div><p class="s">Combos tout prêts</p><div class="chips">${COMBOS.map(c => `<button data-act="mixc" data-c="${c}">${comboName(c)}</button>`).join('')}</div>` + ok
    : head('Qu’est-ce qui change ?') + `<div>${op('adapt', 'temps', 'J’ai moins de temps', 'Choisis ta durée, l’essentiel d’abord', 'data-v="temps"')}${op('mixplace', home ? 'salle' : 'maison', home ? 'Je suis à la salle' : 'Je suis à la maison', home ? 'Avec les machines et les charges' : 'Avec ton matériel')}${op('mixtired', 'fatigue', m.tired ? 'Je me sens mieux' : 'Je suis fatigué', m.tired ? 'On remet la séance complète' : 'Plus léger, moins de séries')}${op('adapt', 'douleur', 'J’ai mal quelque part', 'On évite la zone', 'data-v="mal"')}${op('mixother', 'changer', 'Propose autre chose', m.type === 'force' && !m.own ? 'Une autre zone' : 'D’autres exercices')}</div><button class="own" data-act="adapt" data-v="moi">Choisir mes muscles moi-même${pic('suivant')}</button>`;
  sheet.innerHTML = `<div class="stack">${html}</div>`; if (!sheet.open) sheet.showModal(); sheet.dataset.v = view;
}

/* ——— Circuits Tabata ———
   Ce qu’il faut sortir avant de commencer : dans un circuit, on n’a que quelques secondes pour changer d’exercice */
function gear(ids) {
  const g = new Set(), any = ids.some(id => /^Kettlebell/.test(EX[id].eq));
  for (const id of ids) { const x = EX[id], e = x.eq; if (/^(Sans matériel|Mur|Dehors)/.test(e)) continue; if (/^(Machine|Poulie|Banc)/.test(e)) { g.add(/^Banc/.test(e) ? e.replace('Banc, h', 'Banc et h') : x.n); continue; } if (/ou kettlebell/i.test(e)) { g.add(any ? 'Kettlebell' : e); continue; } for (const p of e.split(', ')) g.add(/^Kettlebell/.test(p) ? 'Kettlebell' : /chaise/i.test(p) ? 'Chaise stable' : p); }
  return [...g];
}
const gearCard = ids => { const g = gear(ids); return `<div class="card stack gear"><h2>${g.length ? 'À sortir avant de commencer' : 'Rien à préparer'}</h2>${g.length ? `<div class="pick">${g.map(n => `<span class="pill">${n}</span>`).join('')}</div>` : '<p class="s">Tout se fait au poids du corps.</p>'}</div>`; };
const CLV = { facile: ['Facile', 20, 20, 3, 90], moyen: ['Moyen', 25, 15, 4, 60], difficile: ['Difficile', 30, 10, 5, 60] };
/* Premier circuit, fait avec le matériel et le niveau de chacun */
const fits = e => PLAN.okay(e) && (PLAN.can(e, 'maison') || here() === 'salle' && (PLAN.can(e, 'salle') || e === 'corde'));
function circs() {
  if (!S.circ) { const moves = ['corde', 'squat', 'swing', 'jack', 'genoux', 'pompesg', 'pont', 'deadbug', 'planche', 'superman'].filter(fits).slice(0, 5), [, sec, rest, tours, pause] = CLV[mixLvl()]; S.circ = moves.length > 1 ? [{ id: 'k1', n: 'Mon premier circuit', moves, sec, rest, tours, pause, warm: true }] : []; }
  return S.circ;
}
const circ = id => circs().find(c => c.id === id);
const circSid = c => { return PLAN.circuit(c, here()); };
const circLine = c => `${c.moves.length} exercices, ${PLAN.minutes(circSid(c), S.w)} min`;
function vCircs() {
  if (S.p.avis) return stop('Pas de circuit pour l’instant');
  return `<div class="wrap"><section>${backBtn}<h1 style="margin-top:16px">Circuits Tabata</h1><p class="s" style="margin-top:8px">Tu choisis les exercices, tu les enchaînes, puis tu recommences.</p></section><section class="stack" style="padding-top:20px">${circs().map(c => link('circuit-' + c.id, c.moves[0], esc(c.n), circLine(c))).join('')}<button data-act="circnew">Nouveau circuit</button></section></div>`;
}
function vCirc(id) {
  if (S.p.avis) return stop('Pas de circuit pour l’instant');
  const c = circ(id), sid = circSid(c), on = v => `aria-pressed="${v}"`;
  const step = (k, label, val, low, high) => `<div class="step"><button data-act="circset" data-c="${id}" data-k="${k}" data-n="-1" aria-label="Moins, ${label}" ${low ? 'disabled' : ''}>−</button><div><span class="s">${label}</span><b>${val}</b></div><button data-act="circset" data-c="${id}" data-k="${k}" data-n="1" aria-label="Plus, ${label}" ${high ? 'disabled' : ''}>+</button></div>`;
  const tune = tuning ? `<div class="stack tune"><div class="three">${Object.entries(CLV).map(([k, [n, ...v]]) => `<button data-act="circlvl" data-c="${id}" data-k="${k}" ${on([c.sec, c.rest, c.tours, c.pause].join() === v.join())}>${n}</button>`).join('')}</div>${step('sec', 'Effort', clock(c.sec), c.sec <= 10, c.sec >= 90)}${step('rest', 'Repos entre les exercices', clock(c.rest), c.rest <= 5, c.rest >= 60)}${step('tours', 'Tours', c.tours, c.tours <= 1, c.tours >= 10)}${step('pause', 'Pause entre les tours', clock(c.pause), c.pause <= 15, c.pause >= 180)}
    <label class="row check"><input type="checkbox" data-circ="${id}" data-k="warm" ${c.warm ? 'checked' : ''}><span>Échauffement<span class="s">2 minutes, en douceur</span></span></label>${where()}
    <label class="f">Nom du circuit<input data-circ="${id}" data-k="n" maxlength="30" value="${esc(c.n)}"></label>${S.circ.length > 1 ? `<button data-act="circdel" data-c="${id}">Supprimer ce circuit</button>` : ''}</div>` : '';
  return `<div class="wrap"><section>${backBtn}<h1 style="margin-top:16px">${esc(c.n)}</h1><p class="infos" style="margin-bottom:0"><span>${pic('temps')}${PLAN.minutes(sid, S.w)} min</span></p></section>
  <section class="stack" style="padding-top:18px"><div class="card stack"><div class="row between" style="flex-wrap:nowrap"><span><b class="lead">${plural(c.tours, 'tour')} de ${c.moves.length} exercices</b><span class="s" style="display:block">${c.sec} s d’effort, ${c.rest} s de repos, ${clock(c.pause)} entre les tours</span></span><button data-act="tuneopen" aria-expanded="${tuning}">${tuning ? 'Fermer' : 'Régler'}</button></div>${tune}</div>${gearCard(c.moves)}</section>
  <section class="stack"><h2>Les exercices, dans l’ordre</h2>${c.moves.map((m, i) => `<div class="item circ"><i>${i + 1}</i><a href="#exo-${m}">${thumb(EX[m])}<span><b>${EX[m].n}</b>${EX[m].eq === EX[m].n ? '' : `<span class="s">${EX[m].eq}</span>`}</span></a><a class="btn round" href="#choix-${id}-${i}" aria-label="Remplacer ou déplacer ${EX[m].n}">${pic('changer')}</a></div>`).join('')}${c.moves.length < 10 ? `<a class="btn" href="#choix-${id}-${c.moves.length}">Ajouter un exercice</a>` : ''}</section>
  <div class="stick">${S.run ? '<a class="btn go" href="#entrainement">Reprendre la séance en cours</a>' : `<button class="go" data-act="start" data-s="${sid}" data-w="${S.w}">Tout est prêt</button>`}</div></div>`;
}
/* Mouvements qui tiennent dans un circuit : pas de machine à régler, pas de changement de côté */
const CGROUP = [['Cardio', x => x.g[0] === 'souffle'], ['Bas du corps', x => ['cuisses', 'ischios', 'fessiers', 'mollets'].includes(x.g[0])], ['Haut du corps', x => ['pectoraux', 'dos', 'epaules', 'biceps', 'triceps'].includes(x.g[0])], ['Abdos', x => x.g[0] === 'abdos']];
function vPick(id, i) {
  const c = circ(id), cur = c.moves[i], all = Object.values(EX).filter(x => x.id !== 'marche' && !x.u && x.p !== 'mobilite' && !/^(Machine|Poulie|Banc)/.test(x.eq) && (fits(x.id) || x.id === cur) && (x.id === cur || !c.moves.includes(x.id)));
  return `<div class="wrap"><section>${backBtn}<h1 style="margin-top:16px">${cur ? 'Exercice ' + (i + 1) : 'Ajouter'}</h1><p class="s" style="margin-top:8px">${cur ? EX[cur].n + '. Touche un autre exercice pour le remplacer.' : 'Touche un exercice pour l’ajouter à la fin du circuit.'}</p>${cur ? `<div class="three" style="margin-top:14px"><button data-act="circmove" data-c="${id}" data-i="${i}" data-n="-1" ${i ? '' : 'disabled'}>Plus tôt</button><button data-act="circmove" data-c="${id}" data-i="${i}" data-n="1" ${i < c.moves.length - 1 ? '' : 'disabled'}>Plus tard</button><button data-act="circout" data-c="${id}" data-i="${i}" ${c.moves.length > 2 ? '' : 'disabled'}>Retirer</button></div>` : ''}</section>
  ${CGROUP.map(([n, f]) => { const l = all.filter(f); return l.length ? `<section class="stack"><h2>${n}</h2>${l.map(x => `<button class="opt" data-act="circpick" data-c="${id}" data-i="${i}" data-x="${x.id}" aria-pressed="${x.id === cur}">${thumb(x)}<span><b>${x.n}</b><span class="s">${x.eq}</span></span></button>`).join('')}</section>` : ''; }).join('')}</div>`;
}

/* ——— Défis : un objectif par jour, pendant des jours ——— */
/* Objectifs selon le niveau, sans les exercices que le profil écarte */
const defis = () => { const n = lvl(); return [['squat', [30, 50, 100][n], 30], S.p.pompes < 5 ? ['pompesg', 10, 30] : ['pompes', [10, 20, 30][n], 30], ['planche', [30, 45, 60][n], 30], ['genoux', [45, 60, 120][n], 30], ['burpee', [10, 20, 50][n], 30]].filter(d => PLAN.okay(d[0]) && (!PLAN.soft() || d[0] !== 'burpee')); };
const secs = ex => ['planche', 'genoux', 'corde'].includes(ex);
const goalTxt = (ex, n) => secs(ex) ? `${clock(n)} de ${EX[ex].n.toLowerCase()}` : `${n} ${EX[ex].n.toLowerCase().replace(/^squat$/, 'squats')}`;
const between = (a, b) => Math.round((date(b) - date(a)) / 864e5);
function chStat(c) {
  const t = today(), full = d => (c.log[d] || 0) >= c.goal, days = Array.from({ length: Math.max(1, between(c.from, t) + 1) }, (_, i) => plus(c.from, i));
  const done = days.filter(full).length, now = c.log[t] || 0, okT = full(t), missed = days.filter(d => d < t && !full(d));
  let run = 0; for (let d = okT ? t : plus(t, -1); full(d); d = plus(d, -1)) run++;
  return { t, days, full, now, okT, done, missed, run, day: Math.min(c.days, done + (okT ? 0 : 1)), total: Object.values(c.log).reduce((a, n) => a + n, 0), over: done >= c.days };
}
const active = () => S.ch.filter(c => !chStat(c).over);
const dayRing = (c, s) => { const v = Math.min(1, s.now / c.goal); return `<svg class="rings big dring" viewBox="0 0 100 100" aria-hidden="true"><g class="defi" fill="none" stroke-width="12"><circle cx="50" cy="50" r="44" opacity=".24"/>${v ? `<circle class="arc" cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="100" style="stroke-dashoffset:${100 - v * 100}" stroke-linecap="round" transform="rotate(-90 50 50)"/>` : ''}</g></svg>`; };
/* Boutons du jour : par paquets, ou d’un coup */
function chAdd(c, s) {
  const left = c.goal - s.now, st = secs(c.ex) ? [15, 30] : c.goal >= 40 ? [5, 10] : [5];
  return s.okT ? '' : `<div class="add">${st.filter(n => n < left).map(n => `<button data-act="chadd" data-c="${c.id}" data-n="${n}">+ ${n}${secs(c.ex) ? ' s' : ''}</button>`).join('')}<button class="go" data-act="chadd" data-c="${c.id}" data-n="${left}">${s.now ? 'Les ' + (secs(c.ex) ? left + ' s' : left) + ' restants' : 'Tout est fait'}</button></div>`;
}
const defiRow = c => {
  const s = chStat(c), left = c.goal - s.now, u = secs(c.ex) ? ' s' : '', n = Math.min(left, secs(c.ex) ? 30 : c.goal >= 40 ? 10 : 5);
  return `<div class="card defirow"><a href="#defi-${c.id}"><span class="dval">${dayRing(c, s)}<b>${s.okT ? pic('fait') : s.now}</b></span><span><b>${EX[c.ex].n}, ${s.over ? 'défi réussi' : 'jour ' + s.day}</b><span class="s">${s.over ? plural(c.days, 'jour') : s.okT ? 'Fait pour aujourd’hui' : (s.now ? 'Encore ' : '') + (secs(c.ex) ? clock(left) : left) + (s.now ? '' : ' à faire')}</span></span></a>${s.okT || s.over ? pic('suivant') : `<button data-act="chadd" data-c="${c.id}" data-n="${n}" aria-label="Ajouter ${n}${u}, ${EX[c.ex].n}">+ ${n}${u}</button>`}</div>`;
};
const defiToday = () => active().map(defiRow).join('') || (S.logs.length && !S.p.avis ? link('defi', '', 'Relever un défi', 'Un petit objectif chaque jour, comme 30 squats', 'slim') : '');
function vDefis() {
  const on = active(), over = S.ch.filter(c => !on.includes(c));
  return `<div class="wrap"><section>${backBtn}<h1 style="margin-top:16px">Défis</h1></section><section class="stack" style="padding-top:20px">${on.map(defiRow).join('') || '<p>Aucun défi en cours.</p>'}<a class="btn" href="#defi">Nouveau défi</a></section>${over.length ? `<section class="stack"><h2>Réussis</h2>${over.map(defiRow).join('')}</section>` : ''}</div>`;
}
let chd = null;
function vDefiNew() {
  if (S.p.avis || !defis().length) return stop('Pas de défi pour l’instant');
  const d = chd = chd || { ex: defis()[0][0], goal: defis()[0][1], days: defis()[0][2], past: 0 }, st = secs(d.ex) ? 15 : 5;
  const step = (k, label, val, low, high) => `<div class="step"><button data-act="chset" data-k="${k}" data-n="-1" aria-label="Moins, ${label}" ${low ? 'disabled' : ''}>−</button><div><span class="s">${label}</span><b>${val}</b></div><button data-act="chset" data-k="${k}" data-n="1" aria-label="Plus, ${label}" ${high ? 'disabled' : ''}>+</button></div>`;
  return `<div class="wrap"><section class="stack"><button class="round" data-act="back" aria-label="Retour">${pic('retour')}</button><h1>Nouveau défi</h1><p class="s">Un objectif par jour. Tu peux le faire en plusieurs fois dans la journée.</p></section>
  <section class="stack" style="padding-top:20px">${defis().map(([ex, g, n]) => `<button class="opt" data-act="chpick" data-x="${ex}" aria-pressed="${d.ex === ex}">${thumb(EX[ex])}<span><b>${EX[ex].n}</b><span class="s">${secs(ex) ? clock(g) : g} par jour, ${n} jours</span></span></button>`).join('')}</section>
  <section><div class="card stack tune">${step('goal', 'Chaque jour', secs(d.ex) ? clock(d.goal) : d.goal, d.goal <= st, d.goal >= 500)}<div class="four">${[21, 30, 50, 100].map(n => `<button data-act="chdays" data-n="${n}" aria-pressed="${d.days === n}">${n} jours</button>`).join('')}</div>
  ${step('past', 'Jours déjà faits', d.past, !d.past, d.past >= d.days - 1)}<p class="s">${d.past ? `Tu reprends au jour ${d.past + 1}. Aujourd’hui n’est pas compté.` : 'Tu as déjà commencé ? Indique tes jours faits, sans compter aujourd’hui.'}</p><button class="go" data-act="chnew">Je me lance</button></div><p class="s" style="margin-top:14px">Garde un geste propre. En cas de douleur au dos, aux poignets ou aux épaules, réduis le nombre ou fais une pause.</p></section></div>`;
}
function vDefi(id) {
  const c = S.ch.find(c => c.id === id), s = chStat(c), n = c.days + s.missed.length, cell = (v, t, k) => `<div class="${k}"><dd>${v}</dd><dt>${t}</dt></div>`;
  return `<div class="hero page"><div class="wrap">${backBtn}<button class="figbox" data-fig="${c.ex}" aria-label="Mettre l’animation en pause ou la relancer"></button><h1>${s.over ? 'Défi réussi' : `Jour ${s.day} sur ${c.days}`}</h1><p class="s" style="margin:8px 0 16px;font-size:16px">${goalTxt(c.ex, c.goal)} par jour</p>
  ${s.over ? '' : s.okT ? '<p class="lead">C’est fait pour aujourd’hui. À demain.</p>' : `<p class="dbig"><b>${secs(c.ex) ? s.now + ' s' : s.now}</b><span class="s"> sur ${secs(c.ex) ? clock(c.goal) : c.goal} aujourd’hui</span></p>${chAdd(c, s)}`}${s.now ? `<button class="plain" data-act="chzero" data-c="${id}">Corriger : remettre aujourd’hui à zéro</button>` : ''}</div></div>
  <div class="wrap"><section><dl class="stats tri">${cell(s.done, s.done > 1 ? 'jours faits' : 'jour fait', 'seance')}${cell(s.run, 'd’affilée', 'fin')}${cell(secs(c.ex) ? hours(Math.round(s.total / 60)) : s.total, 'au total', 'sem')}</dl></section>
  <section><div class="cells" role="img" aria-label="${s.done} jours faits sur ${c.days}">${Array.from({ length: n }, (_, i) => { const d = s.days[i]; return `<i class="${!d ? '' : s.full(d) ? 'on' : d === s.t ? 'now' : 'no'}"></i>`; }).join('')}</div>${s.missed.length ? `<p class="s" style="margin:14px 0 8px">Un jour manqué ne remet rien à zéro, il s’ajoute à la fin. Tu l’avais fait sans le noter ?</p><div class="chips">${s.missed.slice(-7).reverse().map(d => `<button data-act="chpast" data-c="${id}" data-d="${d}">${fr(d, { weekday: 'short', day: 'numeric', month: 'short' })}</button>`).join('')}</div>` : ''}
  <div class="stack" style="margin-top:18px"><button data-act="share" data-l="defi" data-x="${id}">${pic('partage')}Partager mon défi</button><a class="btn" href="#exo-${c.ex}">Revoir le mouvement</a></div></section>
  ${s.over ? '' : `<section class="stack"><h2>Rappel chaque jour</h2><p>Ton calendrier t’envoie une notification à l’heure choisie, avec un mot pour te motiver, jusqu’au dernier jour. Ça marche même quand l’app est fermée.</p><label class="f">Heure du rappel<input type="time" id="chtime" data-c="${id}" value="${c.time}"></label><button class="go" data-act="chics" data-c="${id}">Ajouter à mon calendrier</button><a class="btn" target="_blank" rel="noopener" href="${gcal(c, s)}">Utiliser Google Agenda</a><p class="s">Un seul des deux suffit. Pour arrêter, supprime les événements « Défi » dans ton calendrier (un par jour de la semaine, qui se répète).</p></section>`}
  <section><button class="plain" data-act="chdel" data-c="${id}">Supprimer ce défi</button></section></div>`;
}
/* Rappels : sept messages, un par jour de la semaine, répétés jusqu’à la fin du défi */
const MOTS = ['Pas besoin d’envie, juste de commencer.', 'Fais les cinq premiers, le reste suivra.', 'Tu as tenu hier, tu peux tenir aujourd’hui.', 'Dix maintenant, dix plus tard : ça compte aussi.', 'Quelques minutes, et c’est derrière toi.', 'Lentement, c’est encore avancer.', 'Un jour de plus, et tu ne lâches rien.'];
function slots(c, s) {
  const now = new Date(), hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  return { from: s.okT || hm >= c.time ? plus(s.t, 1) : s.t, left: Math.max(1, c.days - s.done) };
}
const stamp = (d, t) => d.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';
const later = (t, m) => { const x = Math.min(1439, +t.slice(0, 2) * 60 + +t.slice(3) + m); return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
function gcal(c, s) {
  const { from, left } = slots(c, s), q = { action: 'TEMPLATE', text: `Défi : ${goalTxt(c.ex, c.goal)}`, details: MOTS.join('\n'), dates: stamp(from, c.time) + '/' + stamp(from, later(c.time, 10)), recur: `RRULE:FREQ=DAILY;COUNT=${left}` };
  return ('https://calendar.google.com/calendar/render?' + new URLSearchParams(q)).replace(/&/g, '&amp;');
}
function ics(c) {
  const s = chStat(c), { from, left } = slots(c, s), T = t => t.replace(/([,;\\])/g, '\\$1'), now = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  /* Une ligne ne dépasse pas 75 octets : on la replie */
  const fold = l => { const out = []; let cur = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 72) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } return [...out, cur].join('\r\n'); };
  const ev = Array.from({ length: Math.min(7, left) }, (_, i) => ['BEGIN:VEVENT', `UID:${c.id}-${i}@assup`, `DTSTAMP:${now}`, `DTSTART:${stamp(plus(from, i), c.time)}`, `DTEND:${stamp(plus(from, i), later(c.time, 10))}`, `RRULE:FREQ=WEEKLY;COUNT=${Math.ceil((left - i) / 7)}`, `SUMMARY:${T(`Défi : ${goalTxt(c.ex, c.goal)}. ${MOTS[i]}`)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${T(MOTS[i])}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Assup//Defi//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...ev.flat(), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
async function sendIcs(c) {
  const f = new File([ics(c)], 'rappel-defi.ics', { type: 'text/calendar' });
  /* Installée, l’app ouvre le fichier comme une vraie page : le téléphone propose alors de l’ajouter au calendrier */
  if (navigator.serviceWorker?.controller) try { await (await caches.open('rappel')).put(new URL('rappel-defi.ics', location.href.split('#')[0]).href, new Response(f, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } })); const a = document.createElement('a'); a.href = 'rappel-defi.ics'; a.target = '_blank'; a.click(); return toast('Choisis « Ajouter » dans ton calendrier.'); } catch { /* on passe au téléchargement */ }
  const dl = await save9; try { await dl.save({ filename: f.name, data: f }); toast('Ouvre le fichier pour l’ajouter à ton calendrier.'); } catch { toast('Utilise plutôt Google Agenda.'); }
}


function vProgram() {
  const w = viewWeek || S.w, ph = phase(w), res = PLAN.reserve(w);
  const row = id => { const s = PLAN.SESSIONS[id], ok = w === S.w && S.ok.includes(id); return `<a class="weekrow ${ok ? 'ok' : ''}" href="#seance-${id}"><span class="d">${ok ? pic('fait') : ico(s)}</span><span><b>${s.n}</b><span class="s">${ok ? 'Faite cette semaine' : place(s)}</span></span><span class="tag">${PLAN.minutes(id, w)} min</span></a>`; };
  return `<div class="wrap"><section>${backBtn}<h1 style="margin-top:16px">12 semaines</h1><p style="margin-top:8px">Trois blocs de quatre semaines. La quatrième est plus légère : c’est là que le corps assimile.</p></section>
  <section style="padding-top:20px"><div class="grid12">${Array.from({ length: 12 }, (_, i) => {
    const n = i + 1 < S.w ? 1 : i + 1 === S.w ? S.ok.length / S.order.length : 0;
    return `<button class="wk" data-act="week" data-w="${i + 1}" aria-pressed="${i + 1 === w}" aria-label="Semaine ${i + 1}, ${Math.round(n * 100)} %"><u style="width:${n * 100}%"></u><span>${i + 1}</span></button>`;
  }).join('')}</div>
  <div class="card" style="margin-top:14px"><h2>Semaine ${w} : ${ph.n.toLowerCase()}${light(w) ? ' allégée' : ''}</h2><p style="margin-top:6px">${ph.t} Termine chaque série avec environ ${plural(res, 'répétition')} en réserve.</p>${w === S.w ? '' : `<button style="margin-top:12px" data-act="setweek" data-w="${w}">Me placer en semaine ${w}</button>`}</div></section>
  <section><h2>Les séances, dans l’ordre</h2><p class="s" style="margin:4px 0 12px">${plural(recent(7), 'jour')} d’entraînement sur les 7 derniers.</p><div class="stack">${S.order.map(row).join('')}</div><p class="s" style="margin-top:12px">Chaque séance existe à la salle et à la maison : tu choisis le jour même, et le programme avance pareil. Garde au moins un jour de repos sur sept.</p></section>
  <section><a class="btn" href="#reglages">Changer le rythme ou l’ordre</a></section></div>`;
}

function vSession(b) {
  const id = plan(base(b)), s = PLAN.SESSIONS[id], w = viewWeek || S.w;
  return `<div class="hero page"><div class="wrap">${backBtn}<button class="figbox" data-fig="${(PLAN.build(id, w).find(i => i.kind !== 'prep') || {}).ex || 'marche'}" aria-label="Mettre l’animation en pause ou la relancer"></button><h1>${s.n}</h1><p class="infos"><span>${pic('temps')}${PLAN.minutes(id, w)} min</span><span>Semaine ${w}</span></p>
  <div style="margin-bottom:12px"><div class="two where" role="group" aria-label="Où tu t’entraînes">${['salle', 'maison'].map(p => `<button data-act="place" data-p="${p}" aria-pressed="${s.at === p}">${pic(p)}<span>${p === 'salle' ? 'Salle' : 'Maison'}</span></button>`).join('')}</div></div>${S.run ? '<a class="btn go" href="#entrainement">Reprendre la séance en cours</a>' : `<button class="go" data-act="start" data-s="${id}" data-w="${w}">Commencer la séance</button><button class="plain" data-act="mark" data-s="${id}" data-w="${w}">Je l’ai déjà faite aujourd’hui</button>`}</div></div>
  <div class="wrap"><section>${itemsList(id, w)}</section></div>`;
}

const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const libItems = () => Object.values(EX).filter(x => x.id !== 'marche' && (!filter || (filter === 'maison' ? atHome(x) : filter === 'toi' ? can(x.id) : x.p === filter)) && (!zone || x.g.includes(zone)) && norm([x.n, x.m, x.eq, ...x.g.map(g => ZONES[g])].join(' ')).includes(norm(query))).sort((a, b) => zone ? (b.g[0] === zone) - (a.g[0] === zone) : 0);
const libHTML = () => libItems().map(x => `<a href="#exo-${x.id}">${thumb(x)}<b>${x.n}</b><span class="s">${x.m}</span></a>`).join('') || '<p>Aucun exercice trouvé. Enlève un filtre ou essaie un autre mot.</p>';
function vLibrary() {
  return `<div class="wrap"><section>${backBtn}<h1 style="margin-top:16px">Exercices</h1></section><section style="padding-top:16px" class="stack"><input id="search" type="search" placeholder="Chercher un exercice ou un muscle" aria-label="Chercher un exercice ou un muscle" value="${query.replace(/[&"<]/g, c => `&#${c.charCodeAt(0)};`)}">
  <div class="chips">${[['toi', 'Pour toi'], ['maison', 'À la maison'], ['force', 'Force'], ['endurance', 'Endurance'], ['mobilite', 'Mobilité'], ['', 'Tous']].map(([k, n]) => `<button data-act="filter" data-f="${k}" aria-pressed="${filter === k}">${n}</button>`).join('')}</div>
  <h2 style="margin-top:6px">Muscle ou zone</h2><div class="chips">${[['', 'Tout le corps'], ...Object.entries(ZONES)].map(([k, n]) => `<button data-act="zone" data-z="${k}" aria-pressed="${zone === k}">${n}</button>`).join('')}</div>
  <div class="lib" id="lib">${libHTML()}</div></section></div>`;
}

const howTo = x => `<ol>${x.how.map(h => `<li>${h}</li>`).join('')}</ol><p style="margin-top:14px"><b>À éviter :</b> ${x.no.charAt(0).toLowerCase() + x.no.slice(1)}</p>`;
function vExercise(id) {
  const x = EX[id], hist = S.logs.filter(l => l.ex[id] && l.ex[id].some(s => s.r || s.s)).slice(-6).reverse();
  return `<div class="hero page"><div class="wrap"><button class="round" data-act="back" aria-label="Retour">${pic('retour')}</button><button class="figbox" data-fig="${id}" aria-label="Mettre l’animation en pause ou la relancer"></button><h1>${x.n}</h1><p class="s" style="margin-top:10px;font-size:16px">${x.m}. ${x.eq}.</p>${can(id) ? '' : '<p style="margin-top:10px">Cet exercice n’est pas dans ton programme : il demande un matériel que tu n’as pas, ou une zone que tu ménages.</p>'}</div></div>
  <div class="wrap"><section><h2 style="margin-bottom:12px">Comment faire</h2>${howTo(x)}</section>
  ${hist.length ? `<section><h2 style="margin-bottom:12px">Tes dernières fois</h2><div class="stack">${hist.map(l => `<div class="row between"><span>${fr(l.d)}</span><b>${l.ex[id].map(s => s.s ? clock(s.s) : (s.kg ? fmt(s.kg) + ' kg × ' : '') + s.r).join(' / ')}</b></div>`).join('')}${shareBtn(S.logs.indexOf(hist[0]), id, 'Partager ma progression')}</div></section>` : ''}</div>`;
}

function goalCard(g) {
  const o = S.goals[g.id], T = aim(g), v = o.vals, last = v.at(-1), first = v[0];
  let pct = 0;
  if (last && T) pct = g.body ? (first.v === T ? 1 : (last.v - first.v) / (T - first.v)) : last.v / T;
  pct = Math.max(0, Math.min(1, pct)) * 100;
  const a = v.slice(-12), lo = Math.min(...a.map(x => x.v)), hi = Math.max(...a.map(x => x.v)), y = n => hi === lo ? 28 : 50 - (n - lo) / (hi - lo) * 44;
  return `<details class="goal ${g.p}"><summary><span><b>${g.n}</b><span class="s">${[T ? `Objectif ${fmt(T)} ${g.u}` : '', last ? 'le ' + fr(last.d) : ''].filter(Boolean).join(', ') || 'Sans objectif'}</span></span>${last ? `<span class="val">${fmt(last.v)}<small> ${g.u}</small></span>` : '<span class="tag">À mesurer</span>'}${pic('bas')}</summary><div class="stack">
  ${v.length > 1 ? `<p class="s">Départ à ${fmt(first.v)} ${g.u}.</p>` : ''}  ${T && last ? `<div class="track" role="img" aria-label="${Math.round(pct)} % de l’objectif"><i style="width:${pct}%"></i></div>` : ''}
  ${a.length > 2 ? `<svg viewBox="0 0 100 56" preserveAspectRatio="none" aria-hidden="true"><path d="M${a.map((x, i) => `${i / (a.length - 1) * 100} ${y(x.v)}`).join('L')}" fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>` : ''}
  <p style="font-size:15px">${g.how}</p>
  <form data-goal="${g.id}"><input id="g-${g.id}" inputmode="decimal" autocomplete="off" aria-label="Nouvelle mesure, ${g.n}, en ${g.u}" placeholder="Nouvelle mesure (${g.u})"><button>Ajouter</button></form>
  <label class="f">Objectif (${g.u})<input id="t-${g.id}" data-target="${g.id}" inputmode="decimal" value="${T ? fmt(T) : ''}"></label>${last ? `<button data-act="undoval" data-g="${g.id}">Supprimer la dernière mesure</button>` : ''}</div></details>`;
}

function vGoals() {
  return `<div class="wrap"><section>${backBtn}<h1 style="margin-top:16px">Tests et mesures</h1></section>
  <section class="stack" style="padding-top:20px"><h2>Tes tests</h2><p class="s">À refaire aux semaines 1, 4, 8 et 12. Touche un test pour noter ton résultat.</p>${tests().map(goalCard).join('')}</section>
  <section class="stack"><h2>Mesures du corps</h2>${GOALS.filter(g => g.body).map(goalCard).join('')}</section></div>`;
}
/* Charge la plus lourde de chaque séance, exercice par exercice, le plus récent d’abord */
const loads = () => Object.values(EX).filter(x => x.w).map(x => { const l = S.logs.filter(l => (l.ex[x.id] || []).some(s => s.kg)); return { x, d: l.at(-1)?.d, v: l.map(l => Math.max(...l.ex[x.id].map(s => s.kg))) }; }).filter(o => o.d).sort((a, b) => b.d < a.d ? -1 : b.d > a.d ? 1 : b.v.length - a.v.length);
function loadRow({ x, v }) {
  const a = v.slice(-8), lo = Math.min(...a), hi = Math.max(...a), y = n => hi === lo ? 15 : 26 - (n - lo) / (hi - lo) * 22, dif = Math.round((v.at(-1) - v[0]) * 10) / 10;
  return `<a class="load ${dif > 0 ? 'up' : ''}" href="#exo-${x.id}"><span><b>${x.n}</b><span class="s">${v.length < 2 ? 'Première charge' : dif > 0 ? `+${fmt(dif)} kg depuis le début` : dif < 0 ? `−${fmt(-dif)} kg depuis le début` : 'Stable'}</span></span><svg viewBox="0 0 80 30" aria-hidden="true">${a.length > 1 ? `<path d="M${a.map((n, i) => `${3 + i / (a.length - 1) * 74} ${y(n)}`).join('L')}"/>` : '<path d="M77 15h.01"/>'}</svg><b class="kg">${fmt(v.at(-1))}<small> kg</small></b></a>`;
}
/* Progrès : « est-ce que j’avance ? ». Les résultats d’abord, les saisies derrière. */
function vProgress() {
  const t = today(), k = t.slice(0, 7), n = dayParts(t).n, D = active().map(chStat).sort((a, b) => b.run - a.run)[0], days = new Set(inPeriod(k).map(l => l.d)), L = loads(), todoT = tests().filter(g => !S.goals[g.id].vals.length).length, due = testDue();
  const goalsLink = link('objectifs', '', 'Tests et mesures', due ? 'Semaine de tests : c’est le moment de te mesurer' : todoT ? `${plural(todoT, 'repère')} à mesurer` : 'Tes repères et tes mensurations', due ? 'slim due' : 'slim');
  return `<div class="wrap"><section><h1>Progrès</h1></section><section class="stack" style="padding-top:20px">
  <dl class="stats"><div class="seance"><dd>${n}<span>/${S.order.length}</span></dd><dt>${n > 1 ? 'séances' : 'séance'} cette semaine</dt></div>${D ? `<div class="chal"><dd>${D.run}</dd><dt>${D.run > 1 ? 'jours' : 'jour'} de défi d’affilée</dt></div>` : `<div class="sem"><dd>${days.size}</dd><dt>${days.size > 1 ? 'jours entraînés' : 'jour entraîné'} ce mois</dt></div>`}</dl>
  ${due ? goalsLink : ''}
  <div class="card"><div class="row between cardhead"><h2 class="cap">${monthName(k)}</h2><a href="#calendrier">Calendrier</a></div><div class="cal"><span class="heads" aria-hidden="true">${DAYS.map(d => `<span>${d[0].toUpperCase()}</span>`).join('')}</span>${monthDays(k).map(d => d ? `<button data-act="day" data-d="${d}" class="${days.has(d) ? 'done' : ''}" ${d === t ? 'aria-current="date"' : ''} aria-label="${dayLabel(d, logsOn(d))}"><b>${date(d).getDate()}</b></button>` : '<span></span>').join('')}</div></div>
  <div class="card"><div class="row between cardhead"><h2>Tes charges</h2>${L.length > 3 ? '<a href="#charges">Tout voir</a>' : ''}</div>${L.slice(0, 3).map(loadRow).join('') || '<p class="s">Tes charges apparaîtront ici après ta première séance avec des poids.</p>'}</div>
  ${due ? '' : goalsLink}</section></div>`;
}
const vLoads = () => `<div class="wrap"><section>${backBtn}<h1 style="margin-top:16px">Tes charges</h1><p class="s" style="margin-top:8px">La plus lourde de chaque séance.</p></section><section style="padding-top:12px"><div class="card">${loads().map(loadRow).join('') || '<p class="s">Rien à montrer pour l’instant.</p>'}</div></section></div>`;

const profileLine = () => { const p = S.p; return `${p.age} ans. ${QUIZ.BUT[p.but][0]}, ${plural(p.n, 'séance')} de ${p.duree} min par semaine, ${QUIZ.LIEU[p.lieu][0].toLowerCase().replace('les deux', 'entre salle et maison')}.${p.gene.length ? ` À ménager : ${QUIZ.list(p.gene.map(g => QUIZ.GENE[g].toLowerCase()))}.` : ''}`; };
/* ——— Questionnaire ——— */
const quizMiss = () => QUIZ.miss(S.draft.s, S.draft.q);
function vQuiz() {
  const d = S.draft, s = d.s, q = d.q, f = QUIZ.flow(q), i = f.indexOf(s), last = s === 'plan', m = quizMiss();
  let body;
  if (last) {
    const order = PLAN.make(q);
    const mine = `<section class="stack"><h2>Tes réponses</h2><p class="s">Touche une ligne pour la modifier.</p><div class="answers">${QUIZ.recap(q).map(([k, t, v]) => `<button data-act="qgo" data-s="${k}"><span>${t}</span><b>${v}</b>${pic('retour')}</button>`).join('')}</div></section>`;
    body = `<h1>Ton programme</h1><p>${plural(q.n, 'séance')} par semaine, pendant 12 semaines. Tu les fais dans l’ordre, les jours qui t’arrangent.</p><div class="stack">${order.map(id => { const s = PLAN.SESSIONS[id]; return `<div class="weekrow"><span class="d">${ico(s)}</span><span><b>${s.n}</b><span class="s">${place(s)}, ${plural(s.items.length, 'exercice')}</span></span><span class="tag">${PLAN.minutes(id, 1)} min</span></div>`; }).join('')}</div>
    <div class="card"><h2>Pourquoi ce programme</h2><ul>${QUIZ.why(q).map(t => `<li>${t}</li>`).join('')}</ul></div>${q.avis ? '<p><b>Attends l’accord de ton médecin avant de commencer.</b></p>' : '<p class="s">Cette app ne remplace pas un avis médical. Si un geste te fait mal, arrête.</p>'}`;
    body = S.p ? mine + body.replace('<h1>', '<h1 style="margin-top:12px">') : body.replace('</ul></div>', '</ul></div>' + mine);
  } else body = QUIZ.view(s, q, esc(d.name), !i && !S.p && !d.back);
  return `<div class="quiz"><div class="stack" style="gap:14px"><div class="row between">${i || S.p ? `<button class="round" data-act="qback" aria-label="${last && S.p ? 'Annuler' : 'Retour'}">${pic('retour')}</button>` : '<span class="brand">Assup</span>'}<span class="s"><b>${last ? S.p ? 'Mon profil' : 'C’est prêt' : d.back ? 'Modifier' : `Question ${i + 1} sur ${f.length - 1}`}</b></span></div>${d.back || last && S.p ? '' : `<div class="bar" aria-hidden="true">${f.slice(0, -1).map((_, n) => `<i class="${n < i ? 'on' : n === i ? 'now' : ''}"></i>`).join('')}</div>`}</div>
  <div class="qbody">${body}</div><div class="foot"><button class="go${m ? ' wait' : ''}" data-act="qnext">${m || (last ? S.p ? 'Garder ce programme' : 'C’est parti' : d.back ? 'Valider' : 'Continuer')}</button></div></div>`;
}
/* Pendant la saisie de l’âge, seul le bouton change : le clavier reste ouvert */
function quizFoot() { const b = $('.quiz .go'), m = quizMiss(); b.classList.toggle('wait', !!m); b.textContent = m || (S.draft.back ? 'Valider' : 'Continuer'); }
/* Nouveau profil : les séances déjà faites cette semaine restent comptées */
function apply(p) {
  const ok = S.ok; S.p = p; S.order = PLAN.make(p); S.ok = [...new Set(ok.map(base))].filter(s => S.order.includes(s));
  if (S.ok.length === S.order.length) { S.ok = []; S.w = S.w % 12 + 1; }
  for (const sid in S.subs) for (const f in S.subs[sid]) if (!PLAN.SESSIONS[sid].items.some(i => i.ex === f)) delete S.subs[sid][f];
  for (const sid in S.doses) for (const f in S.doses[sid]) if (!PLAN.build(sid, 1).some(i => i.key === f)) delete S.doses[sid][f];
  S.at = null; sel = null; viewWeek = 0; S.mix.f = []; S.mix.min = 0; S.mix.lvl = ''; if (S.circ) S.circ = S.circ.map(c => ({ ...c, moves: c.moves.filter(PLAN.okay) })).filter(c => c.moves.length > 1); Fig.guide = p.guide; offline();
}
/* Garde les images du guide choisi pour s’entraîner sans connexion */
async function offline() {
  if (!S.p || !('caches' in window) || !/^https?:$/.test(location.protocol)) return;
  try { const c = await caches.open('amis-6'); for (const u of Fig.files()) if (!await c.match(u)) await c.add(u); } catch { /* on réessaiera à la prochaine ouverture */ }
}
const healthURL = m => `shortcuts://run-shortcut?name=Sport&input=text&text=${m}`;
function vSettings() {
  return `<div class="wrap"><section class="stack"><button class="round" data-act="back" aria-label="Retour">${pic('retour')}</button><h1>Réglages</h1></section>
  <section class="stack"><h2>Mon profil</h2><p>${profileLine()}</p><button data-act="profil">Modifier mes réponses</button></section>
  <section class="stack"><h2>Mon rythme</h2><p class="s">Séances par semaine</p><div class="nums">${[2, 3, 4, 5, 6].map(n => `<button data-act="quick" data-k="n" data-v="${n}" aria-pressed="${S.p.n === n}">${n}</button>`).join('')}</div><p class="s">Durée d’une séance, en minutes</p><div class="nums">${QUIZ.DUREE.map(n => `<button data-act="quick" data-k="duree" data-v="${n}" aria-pressed="${S.p.duree === n}">${n}</button>`).join('')}</div><p class="s">Ordre des séances</p>
  <div class="stack">${S.order.map((id, i) => { const s = PLAN.SESSIONS[id]; return `<div class="weekrow"><span class="d">${ico(s)}</span><span><b>${s.n}</b><span class="s">${place(s)}</span></span><span class="row" style="flex-wrap:nowrap;gap:4px"><button class="mv" data-act="move" data-i="${i}" data-n="-1" aria-label="Monter ${s.n}" ${i ? '' : 'disabled'}>↑</button><button class="mv" data-act="move" data-i="${i}" data-n="1" aria-label="Descendre ${s.n}" ${i < S.order.length - 1 ? '' : 'disabled'}>↓</button></span></div>`; }).join('')}</div>
  <label class="f">Prénom<input id="setname" maxlength="24" autocomplete="given-name" value="${esc(S.name)}"></label>
  <label class="row" style="min-height:44px"><input type="checkbox" id="sound" ${S.sound ? 'checked' : ''}>Bips du minuteur</label></section>
  <section class="stack"><h2>Partager l’app</h2><p>Chaque personne répond au questionnaire et reçoit son propre programme. Tes données ne sont pas partagées.</p><button data-act="sharelink">Envoyer le lien</button></section>
  <section class="stack"><h2>Santé sur iPhone</h2><p>Un site ne peut pas écrire directement dans Santé. L’app Raccourcis d’Apple fait le lien. À préparer une seule fois :</p>
  <ol><li>Ouvre <b>Raccourcis</b>, crée un raccourci et nomme-le exactement <b>Sport</b>.</li><li>Ajoute l’action <b>Enregistrer un entraînement</b> et choisis le type, par exemple musculation.</li><li>Dans <b>Durée</b>, mets la variable <b>Entrée du raccourci</b>, en minutes.</li><li>Lance le test ci-dessous, accepte l’accès à Santé, puis vérifie la durée dans Santé.</li></ol>
  <a class="btn" href="${healthURL(1)}">Tester avec 1 minute</a><label class="row" style="min-height:44px"><input type="checkbox" id="health" ${S.health ? 'checked' : ''}>Proposer l’envoi à la fin de chaque séance</label></section>
  <section class="stack"><h2>Sauvegarde</h2><p>Tes données restent dans ce navigateur. Copie-les de temps en temps, ou pour changer de téléphone.</p><button data-act="export">Copier mes données</button><label class="f">Coller une sauvegarde<textarea id="import" rows="3"></textarea></label><div class="row"><button data-act="import">Restaurer</button><button class="plain" data-act="reset">Tout effacer</button></div></section>
  <footer class="sign"><small>© 2026 smkandji</small></footer></div>`;
}

/* ——— Récap et progression ——— */
/* Compare les séries faites avec la fois d’avant : charge si l’exercice est chargé, sinon total des répétitions ou du temps */
function progress(id, sets, upto = S.logs.length) {
  const kind = v => v.some(s => s.kg) ? 'kg' : v.some(s => s.s) ? 's' : 'r', k = kind(sets), sum = (v, f) => v.reduce((a, s) => a + s[f], 0);
  const val = v => k === 'kg' ? Math.max(...v.map(s => s.kg)) : sum(v, k), say = n => k === 's' ? clock(Math.round(n)) : k === 'kg' ? `${fmt(n)} kg` : plural(n, 'répétition');
  const past = S.logs.slice(0, upto).filter(l => l.ex[id] && l.ex[id].length && kind(l.ex[id]) === k).map(l => ({ d: l.d, v: val(l.ex[id]), r: sum(l.ex[id], 'r') }));
  const v = val(sets), last = past.at(-1), dif = last ? Math.round((v - last.v) * 10) / 10 : 0, more = last && k === 'kg' ? sum(sets, 'r') - last.r : 0, best = last && v > Math.max(...past.map(p => p.v));
  const same = new Set(sets.map(s => k === 's' ? s.s : s.r)).size === 1, n = sets.length, two = EX[id].u, one = k === 's' ? clock(sets[0].s) : sets[0].r;
  const sub = k === 's' ? (same && n > 1 ? `${n} × ${one}${two ? ', deux côtés' : ''}` : two ? 'au total, deux côtés' : 'au total') : `${same ? `${n} × ${one}` : sets.map(s => s.r).join(', ')} répétitions${two ? ' par côté' : ''}`;
  const day = last && (last.d === today() ? 'ta séance précédente' : 'le ' + fr(last.d)), chip = !last ? '1re fois' : dif > 0 ? '+' + say(dif) : dif < 0 ? '−' + say(-dif) : more > 0 ? `+${plural(more, 'rép')}.` : 'Stable';
  const gain = !last ? 'Première fois, c’est ton point de départ' : dif > 0 ? `+${say(dif)} depuis ${day}` : dif < 0 ? `${say(-dif)} de moins que ${day}` : more > 0 ? `+${plural(more, 'répétition')} au même poids` : `Comme ${day}, tu tiens le niveau`;
  return { v, big: k === 'r' ? String(v) : say(v), unit: k === 'r' ? 'répétitions au total' : '', sub, chip: chip.replace(/répétitions?/, 'rép.'), gain, best, up: dif > 0 || !dif && more > 0, bars: [...past.slice(-5).map(p => p.v), v], k };
}
const setsOf = (l, id) => l === 'run' ? S.run?.log[id] : S.logs[l]?.ex[id];
const shareBtn = (l, x, t = '') => `<button class="${t ? '' : 'round'}" data-act="share" data-l="${l}" ${x ? `data-x="${x}"` : ''} aria-label="Partager en story${x ? ' : ' + EX[x].n : ''}">${pic('partage')}${t}</button>`;
function recapCard(id) {
  const p = progress(id, setsOf('run', id)), hi = Math.max(...p.bars), lo = Math.min(...p.bars);
  return `<div class="recap"><p class="s">Exercice terminé</p><h2>${EX[id].n}</h2><div class="row between" style="flex-wrap:nowrap;align-items:end"><div><div class="big">${p.big}</div><p class="s">${p.k === 'r' ? 'répétitions, ' + p.sub.replace(/ répétitions/, '') : p.sub}</p></div>${p.bars.length > 1 ? `<div class="bars" role="img" aria-label="Tes ${p.bars.length} dernières fois">${p.bars.map(v => `<i style="height:${hi === lo ? 70 : 30 + (v - lo) / (hi - lo) * 70}%"></i>`).join('')}</div>` : ''}</div><div class="row between" style="flex-wrap:nowrap"><p class="lead">${p.gain}.${p.best ? ' C’est ton record.' : ''}</p>${shareBtn('run', id)}</div></div>`;
}
/* Exercices d’une séance qui comptent dans le récap : l’échauffement n’y est pas */
function doneList(i) {
  const l = S.logs[i];
  return workDone(l).map(id => ({ id, p: progress(id, l.ex[id], i) }));
}
function recapBody(i) {
  const l = S.logs[i], D = doneList(i), n = D.reduce((a, d) => a + l.ex[d.id].length, 0), up = D.filter(d => d.p.up).length, cell = (v, t, c) => `<div class="${c}"><dd>${v}</dd><dt>${t}</dt></div>`;
  return `${ringCard({ ...dayParts(l.d), ...parts(l) })}<dl class="stats tri">${cell(l.mins, l.mins > 1 ? 'minutes' : 'minute', 'seance')}${cell(D.length, D.length > 1 ? 'exercices' : 'exercice', '')}${cell(n, n > 1 ? 'séries' : 'série', 'sem')}</dl>${up ? `<p class="lead">${plural(up, 'exercice')} en progrès.</p>` : ''}<div class="gains">${D.map(({ id, p }) => `<button data-act="share" data-l="${i}" data-x="${id}" aria-label="${EX[id].n}, ${p.big}, ${p.gain}. Partager en story"><span><b>${EX[id].n}</b><span class="s">${p.big}${p.k === 'r' ? ' rép.' : ''}, ${p.sub.replace(/ répétitions/, '')}</span></span><span class="tag ${p.up ? 'up' : ''}">${p.chip}</span>${pic('partage')}</button>`).join('')}</div>`;
}
function vRecap(i) {
  const l = S.logs[i], s = PLAN.SESSIONS[l.s];
  return `<div class="wrap"><section class="stack"><button class="round" data-act="back" aria-label="Retour">${pic('retour')}</button><h1>${s.n}</h1><p class="s"><span class="cap">${fr(l.d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${place(s).toLowerCase()}</span></p>${recapBody(i)}<button class="go" data-act="share" data-l="${i}">Partager la séance</button><p class="s">Touche un exercice pour en faire une story à part.</p></section></div>`;
}
/* ——— Story ——— */
/* Dans Claude, l’enregistrement passe par sa propre fenêtre ; sur le site, par un téléchargement classique */
const viaLink = { save: ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } };
const save9 = window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(viaLink);
const box = document.createElement('dialog'); box.id = 'story'; box.setAttribute('aria-label', 'Image à partager'); document.body.append(box);
let shot = null, held = false;
box.addEventListener('close', () => { if (shot) URL.revokeObjectURL(shot.url); shot = null; box.innerHTML = ''; if (held && S.run) { held = false; unpause(); draw(); } });
box.addEventListener('click', e => { if (e.target === box) box.close(); });
async function share(l, x) {
  if (l === 'defi') { const c = S.ch.find(c => c.id === x), s = chStat(c); return shoot({ title: 'Défi ' + EX[c.ex].n.toLowerCase(), img: Fig.src(EX[c.ex], EX[c.ex].fixe || 2), big: `Jour ${s.day}`, sub: `sur ${c.days}, ${secs(c.ex) ? clock(c.goal) : c.goal} par jour`, gain: s.over ? 'Défi réussi' : s.run > 1 ? `${s.run} jours d’affilée` : `${secs(c.ex) ? hours(Math.max(1, Math.round(s.total / 60))) : s.total} au total`, up: true, bars: s.days.length > 1 ? s.days.slice(-6).map(d => c.log[d] || 0) : [] , date: fr(s.t, { day: 'numeric', month: 'long' }) }, s.t); }
  const r = S.run, live = l === 'run', at = live ? S.logs.length : +l, log = live ? { d: today(), w: r.week } : S.logs[at];
  /* Le minuteur attend pendant le partage */
  if (r && live && r.ph !== 'work' && !r.left) { ACT.pause(); held = true; }
  const day = fr(log.d, { day: 'numeric', month: 'long' }); let d;
  if (x) {
    const p = progress(x, setsOf(l, x), at);
    d = { title: EX[x].n, img: Fig.src(EX[x], EX[x].fixe || 2), big: p.big, sub: p.k === 'r' ? 'répétitions, ' + p.sub.replace(/ répétitions/, '') : p.sub, gain: p.best ? p.gain.split(' depuis')[0] + ', nouveau record' : p.gain, up: p.up, bars: p.bars };
  } else {
    const D = doneList(at), n = D.reduce((a, q) => a + log.ex[q.id].length, 0), top = [...D].sort((a, b) => b.p.up - a.p.up || (b.p.k === 'kg') - (a.p.k === 'kg')).slice(0, 4), lead = D.find(q => q.p.k === 'kg') || D[0];
    d = { rings: fill({ ...dayParts(log.d), ...parts(log) }), title: PLAN.SESSIONS[log.s].n, img: Fig.src(EX[lead.id], EX[lead.id].fixe || 2), stats: [[String(log.mins), log.mins > 1 ? 'minutes' : 'minute'], [String(D.length), D.length > 1 ? 'exercices' : 'exercice'], [String(n), n > 1 ? 'séries' : 'série']], rows: top.map(q => ({ name: EX[q.id].n, chip: q.p.up ? q.p.chip : q.p.big + (q.p.k === 'r' ? ' rép.' : ''), up: q.p.up })) };
  }
  d.date = day; return shoot(d, log.d);
}
async function shoot(d, when) {
  box.innerHTML = '<p class="s">Je prépare ton image…</p>'; if (!box.open) box.showModal();
  let blob; try { blob = await Story.make(d); } catch { box.close(); return toast('L’image n’a pas pu être créée. Réessaie.'); }
  if (!box.open) return;
  const name = `assup-${norm(d.title).replace(/[^a-z0-9]+/g, '-')}-${when}.png`, file = new File([blob], name, { type: 'image/png' }), dl = await save9;
  let can = false; try { can = !!navigator.canShare?.({ files: [file] }); } catch { /* partage absent */ }
  shot = { file, url: URL.createObjectURL(blob) };
  box.innerHTML = `<img src="${shot.url}" width="1080" height="1920" alt="Story : ${d.title}"><div class="stack">${can ? '<button class="go" data-act="sendstory">Partager</button>' : ''}${dl ? `<button class="${can ? '' : 'go'}" data-act="savestory">Enregistrer l’image</button>` : ''}<p class="s">Tu peux aussi garder le doigt appuyé sur l’image pour l’enregistrer.</p><button class="plain" data-act="closestory">Fermer</button></div>`;
}

/* ——— Séance guidée ——— */
let ctx = null, lock = null, leaving = false, beepAt = 0, runEnd = null, endMsg = '';
/* Mouvement du tour k : un bloc de Tabata en alterne deux */
const exAt = (i, k) => i.moves ? i.moves[k % i.moves.length] : i.ex;
const units = i => i.sec && i.side ? i.sets * 2 : i.sets;
const items = () => PLAN.build(S.run.s, S.run.week);
function beep(f = 880, len = .12) {
  if (!S.sound) return;
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.25, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + len); o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + len); } catch { /* son indisponible */ }
}
async function awake() { try { if (S.run && !lock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => lock = null; } } catch { /* non pris en charge */ } }

function start(id, w) {
  S.msg++; $('#toast').textContent = ''; S.run = { s: id, week: w, d: today(), t0: Date.now(), i: 0, k: 0, ph: 'work', end: 0, left: 0, log: {} };
  leaving = false; runEnd = null; save(); beep(660, .05); awake(); go('entrainement');
}
function count(ph, sec) { Object.assign(S.run, { ph, end: Date.now() + sec * 1000, left: 0, total: sec }); beepAt = 0; }
function next(skip) {
  const r = S.run, L = items(), it = L[r.i];
  r.done = skip ? '' : exAt(it, r.k); r.k++;
  if (skip && !it.round || r.k >= units(it)) { r.i++; r.k = 0; }
  if (r.i >= L.length) return finish();
  if (!r.k) r.kg = null;
  const same = r.k > 0, nx = L[r.i];
  if (skip) r.ph = 'work';
  else if (same && it.round) count('rest', r.k % it.round ? it.rest : it.pause);
  else if (same) count('rest', it.sec && it.side && r.k % 2 ? 8 : Math.max(8, it.rest));
  else count('rest', it.moves && L[r.i].moves ? 60 : it.kind === 'prep' ? 12 : Math.max(20, Math.min(60, it.rest)));
  if (skip && !waits(nx, r)) count('rest', 10);
  if (r.ph === 'rest' && !skip) { beep(520, .18); setTimeout(() => beep(390, .3), 220); }
  save(); draw();
}
function record(set) { const r = S.run, id = exAt(items()[r.i], r.k); (r.log[id] = r.log[id] || []).push(set); }
function finish() {
  const r = S.run;
  const log = { d: today(), s: r.s, w: r.week, mins: Math.max(1, Math.min(240, Math.round((Date.now() - r.t0) / 60000))), feel: '', ex: r.log };
  endMsg = credit(log); runEnd = log; S.run = null; sel = null; viewWeek = 0; save(); beep(1040, .4); lock?.release?.(); draw();
}
function vPlayer() {
  if (runEnd) {
    const i = S.logs.indexOf(runEnd), any = doneList(i).length;
    return `<div class="player end"><div class="figbox" data-fig="repos"></div><div class="sheet stack"><h1>Séance terminée</h1><p>${endMsg}</p>${any ? recapBody(i) : ''}<h3>Comment c’était ?</h3><div class="three">${Object.entries(FEEL).map(([k, v]) => `<button data-act="feel" data-f="${k}" aria-pressed="${runEnd.feel === k}">${v}</button>`).join('')}</div><p class="s">Ta réponse règle les charges de la prochaine fois.</p>${S.health ? `<a class="btn" href="${healthURL(runEnd.mins)}">Envoyer vers Santé</a>` : ''}${any ? `<button class="go" data-act="share" data-l="${i}">Partager la séance</button>` : ''}<button data-act="close">Fermer</button></div></div>`;
  }
  const r = S.run, L = items(), it = L[r.i], me = exAt(it, r.k), x = EX[me], n = units(it), tab = !!it.moves, rest = r.ph === 'rest', timed = !!it.sec;
  if (leaving) return `<div class="player" style="grid-template-rows:1fr"><div class="stack" style="align-content:center"><h1>Tu t’arrêtes là ?</h1><p>Tu peux fermer l’app et reprendre plus tard au même endroit.</p><button class="go" data-act="stay">Continuer la séance</button><button data-act="later">Reprendre plus tard</button><button data-act="endnow">Enregistrer et terminer</button><button data-act="drop">Abandonner sans enregistrer</button></div></div>`;
  const setNo = timed && it.side ? Math.floor(r.k / 2) + 1 : r.k + 1, side = timed && it.side ? (r.k % 2 ? 'côté droit' : 'côté gauche') : '';
  const lap = it.round ? Math.floor(r.k / it.round) + 1 : 0, turnEnd = lap && r.k && !(r.k % it.round);
  const txt = lap ? `Tour ${lap} sur ${it.tours}, exercice ${r.k % it.round + 1} sur ${it.round}` : tab ? `Tour ${r.k + 1} sur ${n}` : [it.sets > 1 ? `Série ${setNo} sur ${it.sets}` : '', side].filter(Boolean).join(', ') || x.m, sub = txt.charAt(0).toUpperCase() + txt.slice(1);
  const showKg = !tab && weighs(it.ex, r.s), prev = (r.log[it.ex] || []).at(-1), ad = showKg ? advise(it.ex, r.week, PLAN.SESSIONS[r.s].free?.tired) : null;
  const kg = r.kg ?? (prev ? prev.kg : ad ? ad.kg : 0), reps = it.reps && `${it.reps} répétitions${it.side ? ' par côté' : ''}`;
  const left = r.left || Math.max(0, Math.ceil((r.end - Date.now()) / 1000));
  const kgLabel = e => /haltères/i.test(EX[e].eq) ? 'kg par haltère' : 'kg', chip = (t, c) => `<span class="state ${c}">${t}</span>`;
  const big = `<div class="big" id="count" role="timer">${tick(left)}</div>`, title = `<h1>${x.n}</h1>`;
  const pause = `<button data-act="pause">${r.left ? 'Relancer' : 'Pause'}</button>`, row = (a, b) => `<div class="row between" style="flex-wrap:nowrap">${a}<div class="side">${b}</div></div>`;
  let body, fig = me;
  const laps = tab ? `<div class="laps" aria-hidden="true">${Array.from({ length: it.round || n }, (_, i) => { const k = it.round ? r.k % it.round : r.k; return `<i class="${i < k ? 'on' : i === k ? 'now' : ''}"></i>`; }).join('')}</div>` : '';
  if (lap && r.ph === 'work') body = `<div>${chip('En place ?', '')}<span class="s lead">${r.k ? txt : `${it.tours} tours de ${it.round} exercices`}</span><h1>${r.k ? x.n : 'Ton circuit'}</h1></div>${r.k ? '' : `<p class="s">${it.moves.map(m => EX[m].n).join(', ')}.</p>${gear(it.moves).length ? `<p><b>À portée de main :</b> ${gear(it.moves).join(', ').toLowerCase()}.</p>` : ''}`}<p>${it.sec} s d’effort, ${it.rest} s de repos. Tout s’enchaîne tout seul.</p><button class="go" data-act="gotimer">${r.k ? 'Reprendre ici' : 'Démarrer le circuit'}</button>`;
  else if (turnEnd && rest && !r.ready) { fig = 'repos'; body = `<div>${chip(r.left ? 'En pause' : 'Pause', 'off')}<span class="s lead">Tour ${lap - 1} sur ${it.tours} terminé</span></div>${row(big, '<button data-act="more">+ 15 s</button>' + pause)}<div class="next"><span class="pose">${Fig.still(x)}</span><p><span class="s">Ensuite, tour ${lap}</span><br><b>${x.n}</b></p></div><button class="go" data-act="skiprest">Reprendre maintenant</button>`; }
  else if (tab && r.ph === 'work') body = `<div>${chip('En place ?', '')}<span class="s lead">Bloc ${it.bloc} sur ${L.filter(i => i.moves).length}</span><h1>${it.moves.map((m, i) => i ? EX[m].n.toLowerCase() : EX[m].n).join(' et ')}</h1></div><p><b>${n} tours : ${it.sec} s d’effort, ${it.rest} s de repos.</b> ${it.moves.length > 1 ? 'Tu alternes les deux mouvements.' : ''} Une fois lancé, tout s’enchaîne tout seul.</p><button class="go" data-act="gotimer">Démarrer le bloc</button>`;
  else if (tab && (!rest || r.k && !r.ready)) body = `<div>${rest ? chip(r.left ? 'En pause' : 'Souffle', 'off') : chip(r.left ? 'En pause' : 'À fond', r.left ? 'off' : 'on')}<span class="s lead">${rest ? (lap ? `Ensuite, exercice ${r.k % it.round + 1} sur ${it.round}` : `Ensuite, tour ${r.k + 1} sur ${n}`) : txt}</span>${title}</div>${row(big, pause)}${laps}<button class="go" data-act="${rest ? 'skiprest' : 'endtimer'}">${rest ? 'Reprendre maintenant' : lap ? 'Exercice terminé' : 'Tour terminé'}</button>`;
  else
  if (r.ph === 'work') body = `<div>${chip('En place ?', '')}<span class="s lead">${sub}</span>${title}</div>${ad ? `<p class="s">${ad.txt}</p>` : ''}${timed ? `<div class="big">${clock(it.sec)}</div>` : `<p><b>${reps}</b> en ${clock(PLAN.time(it))} environ.</p>${showKg ? `<div class="steps">${stepper('kg', kgLabel(it.ex), kg, x.w)}</div>` : ''}`}<button class="go" data-act="gotimer">Démarrer</button>`;
  else if (rest && r.ready) body = `<div>${chip('Prépare-toi', '')}<span class="s lead">${sub}</span>${title}</div>${row(big, pause)}<button class="go" data-act="skiprest">Lancer maintenant</button>`;
  else if (rest) {
    fig = 'repos';
    const d = r.done, l = d && (r.log[d] || []).at(-1), wait = waits(it, r);
    body = `<div>${chip(r.left ? 'Repos en pause' : 'Repos', 'off')}<p class="s lead">Ne fais rien, récupère. ${wait ? 'Tu lanceras l’exercice suivant toi-même.' : 'La suite démarre toute seule.'}</p></div>${row(big, '<button data-act="more">+ 15 s</button>' + pause)}<div class="next"><span class="pose">${Fig.still(x)}</span><p><span class="s">Ensuite</span><br><b>${tab ? names(it) : x.n}</b><br><span class="s">${lap ? `${it.tours} tours de ${it.round} exercices` : tab ? `Bloc Tabata, ${n} tours` : [it.sets > 1 || side ? txt : '', timed ? clock(it.sec) : reps].filter(Boolean).join(' · ')}</span></p></div>${l && l.r ? `<details class="fix"><summary>Corriger la série faite : ${doneTxt(l)}</summary><div class="steps" style="padding-block:8px">${weighs(d, r.s) ? stepper('kg', kgLabel(d), l.kg, EX[d].w) : ''}${stepper('reps', 'répétitions faites', l.r, 1)}</div></details>` : ''}<button class="go" data-act="skiprest">${wait ? 'C’est bon' : 'Reprendre maintenant'}</button>`;
  } else body = `<div>${chip(r.left ? 'En pause' : 'À toi', r.left ? 'off' : 'on')}<span class="s lead">${sub}${reps && it.side ? `, <b id="side">${half(r, left) ? 'côté droit' : 'côté gauche'}</b>` : ''}</span>${title}</div>${row(`<div>${big}<p><b>${reps || 'Continue jusqu’à la fin'}</b>${!timed && showKg && r.kg ? ` à ${fmt(r.kg)} kg` : ''}</p></div>`, (timed ? '' : '<button data-act="more">+ 15 s</button>') + pause)}<button class="go" data-act="endtimer">Série terminée</button>`;
  const was = rest && !r.ready && !r.k && r.done && L[r.i - 1]?.kind !== 'prep' && r.log[r.done]?.length ? r.done : '', bloc = was && L[r.i - 1].moves ? L[r.i - 1] : null;
  return `<div class="player ${rest ? '' : it.fin ? 'isfin' : it.kind === 'prep' ? '' : 'iswork'}"><div class="stack" style="gap:10px"><div class="row between"><button data-act="quit">Quitter</button><span class="s"><b>${it.fin ? `Finisher, ${r.i + 1 - L.findIndex(i => i.fin)} sur ${L.filter(i => i.fin).length}` : lap ? `Tour ${turnEnd && rest ? lap - 1 : lap} sur ${it.tours}` : `Exercice ${r.i + 1} sur ${L.filter(i => !i.fin).length}`}</b></span></div><div class="bar" aria-hidden="true">${L.map((x, i) => `<i class="${x.fin ? 'fin ' : ''}${i < r.i ? 'on' : i === r.i ? 'now' : ''}${x.fin && !L[i - 1].fin ? ' cut' : ''}"></i>`).join('')}</div>${!r.i && !r.k && r.ph === 'work' && !Object.keys(r.log).length ? `<p class="mot">${helloText()}</p>` : ''}</div>
  ${bloc ? `<div class="recap"><p class="s">${bloc.round ? 'Circuit' : `Bloc ${bloc.bloc}`} terminé</p><h2>${bloc.round ? `${bloc.round} exercices enchaînés` : names(bloc)}</h2><div class="big">${bloc.tours || bloc.sets} tours</div><p class="lead">${clock(bloc.sets * bloc.sec)} d’effort. Récupère bien avant la suite.</p></div>` : was ? recapCard(was) : `<button class="figbox" data-fig="${fig}" ${r.left ? 'data-freeze' : ''} aria-label="Mettre l’animation en pause ou la relancer"></button>`}
  <div class="sheet stack">${body}${rest && !r.ready ? '' : `<details><summary >Consignes</summary><div style="padding-block:8px">${howTo(x)}</div></details>`}<div class="three"><button data-act="prev" ${r.i + r.k ? '' : 'disabled style="opacity:.4"'}>Précédent</button>${it.moves ? `<a class="btn" href="#exo-${me}">Voir le geste</a>` : `<a class="btn" href="#changer-${r.s}-${it.key}">Ajuster</a>`}<button data-act="skip">Passer</button></div></div></div>`;
}
const doneTxt = l => `${l.r} répétitions${l.kg ? ` à ${fmt(l.kg)} kg` : ''}`;
/* À la salle, un nouvel exercice attend que tu sois installé ; sinon tout s’enchaîne */
const waits = (it, r) => it.moves ? !r.k && it.bloc === 1 : !r.k && (MACHINES.includes(it.ex) || !it.sec && PLAN.SESSIONS[r.s].at === 'salle');
/* Exercices « par côté » : on change à mi-temps */
const half = (r, left) => left <= r.total / 2;
const stepper = (id, label, v, st) => `<div class="step"><button data-act="step" data-t="${id}" data-n="${-st}" aria-label="Moins">−</button><label>${label}<input id="in-${id}" inputmode="decimal" value="${v ? fmt(v) : ''}" placeholder="0"></label><button data-act="step" data-t="${id}" data-n="${st}" aria-label="Plus">+</button></div>`;

setInterval(() => {
  const r = S.run; if (!r || leaving || r.ph === 'work' || r.left || location.hash !== '#entrainement') return;
  const left = Math.ceil((r.end - Date.now()) / 1000);
  if (left > 0) { const c = $('#count'); if (c && c.textContent !== tick(left)) c.textContent = tick(left); if (left <= 3 && beepAt !== left) { beepAt = left; beep(620); }
    const sd = $('#side'); if (sd && half(r, left) && sd.textContent !== 'côté droit') { sd.textContent = 'côté droit'; beep(780, .3); toast('Change de côté.'); }
    return; }
  try { navigator.vibrate?.(300); } catch { /* sans vibreur */ }
  endPhase();
}, 200);
function endPhase() {
  const r = S.run, it = items()[r.i];
  if (r.ph === 'rest') {
    const go = r.ready || !waits(it, r); r.ready = 0; r.left = 0;
    if (go) { if (r.kg == null && !it.sec) r.kg = (r.log[it.ex] || []).at(-1)?.kg || 0; count('timer', PLAN.time(it)); beep(1040, .4); } else { r.ph = 'work'; beep(1040, .35); }
    save(); draw();
  } else {
    if (it.sec) record({ kg: 0, r: 0, t: 0, s: Math.max(1, Math.round(r.total - Math.max(0, r.left || (r.end - Date.now()) / 1000))) });
    else record({ kg: r.kg || 0, r: it.reps, t: it.reps, s: 0 });
    r.left = 0; next();
  }
}
/* Corrige la série qu’on vient de faire, pendant le repos */
function fixSet() {
  const r = S.run; if (!r) return;
  if (r.ph === 'work') { if ($('#in-kg')) r.kg = num($('#in-kg').value, 1000); return save(); }
  const l = (r.log[r.done] || []).at(-1); if (!l || !$('#in-reps')) return;
  l.r = num($('#in-reps').value, 1000);
  if ($('#in-kg')) { l.kg = num($('#in-kg').value, 1000); if (r.k) r.kg = l.kg; }
  $('.fix summary').textContent = `Corriger la série faite : ${doneTxt(l)}`; save();
  const c = $('.recap'); if (c) c.outerHTML = recapCard(r.done);
}

/* ——— Actions ——— */
/* Garde ce qui est en train d’être écrit dans le questionnaire */
const keep = () => { const d = S.draft, a = $('#q-age'), n = $('#q-name'); if (a) d.q.age = Math.round(num(a.value, 99)) || undefined; if (n) d.name = n.value.trim().slice(0, 24); };
const refocus = e => app.querySelector(`[data-k="${e.k}"][data-v="${e.v}"]`)?.focus({ preventScroll: true });
let armed = 0;
/* Message affiché dans la fenêtre de partage, qui passe devant le reste */
const note9 = t => { const p = box.querySelector('p.s'); if (p) p.textContent = t; };
const ACT = {
  pick: e => { sel = e.s; draw(); scrollTo(0, 0); },
  day: e => { calMode = 'mois'; calAt = calDay = e.d; adding = false; go('calendrier'); },
  pickday: e => { calDay = calDay === e.d ? '' : e.d; adding = false; redraw(); },
  calmode: e => { calMode = e.m; if (e.m === 'mois' && (calAt || '').length === 4) calAt = calAt === today().slice(0, 4) ? today() : calAt + '-12'; redraw(); },
  cal: e => { calAt = shift((calAt || today()).slice(0, calMode === 'annee' ? 4 : 7), +e.n); calDay = ''; adding = false; redraw(); },
  month: e => { calMode = 'mois'; calAt = e.m; calDay = ''; draw(); scrollTo(0, 0); },
  addlog: () => { adding = !adding; redraw(); },
  setweek: e => { const old = [S.w, S.ok]; S.w = +e.w; S.ok = []; sel = null; viewWeek = 0; save(); draw(); scrollTo(0, 0); toast(`Tu es en semaine ${S.w}.`, () => { [S.w, S.ok] = old; save(); draw(); }); },
  move: e => { const i = +e.i, j = i + Number(e.n); [S.order[i], S.order[j]] = [S.order[j], S.order[i]]; save(); redraw(); },
  place: e => { S.at = { d: today(), p: e.p };  save(); redraw(); },
  start: e => start(e.s, +e.w),
  type: e => { propose(e.t); go('libre'); },
  adapt: e => vAdapt(e.v || ''),
  adaptok: () => { if (!S.mix.f.length) return toast('Choisis au moins un thème.'); sheet.close(); draw(); scrollTo(0, 0); },
  mixmin: e => { S.mix.min = +e.v; save(); vAdapt('temps'); redraw(); },
  mixplace: () => { S.at = { d: today(), p: here() === 'salle' ? 'maison' : 'salle' }; save(); sheet.close(); redraw(); },
  mixtired: () => { S.mix.tired = !S.mix.tired; S.mix.day = today(); save(); sheet.close(); redraw(); },
  mixpain: e => { const m = S.mix, on = m.pain.includes(e.k); m.pain = on ? m.pain.filter(p => p !== e.k) : [...m.pain, e.k]; m.day = today(); if (!m.own && m.type) propose(m.type); else save(); vAdapt('mal'); redraw(); },
  untag: e => { const m = S.mix; if (e.k === 'tired') m.tired = false; else m.pain = m.pain.filter(p => p !== e.k); if (!m.own && m.type) propose(m.type); else save(); redraw(); },
  mixother: () => { const m = S.mix; if (m.own || !m.type) { m.v = (m.v + 1) % 12; save(); } else propose(m.type, m.alt + 1); sheet.close(); draw(); scrollTo(0, 0); },
  mixf: e => { const m = S.mix; if (!m.own) { m.own = true; m.f = []; } const on = m.f.includes(e.f); if (!on && m.f.length > 3) return toast('Quatre thèmes au plus. Enlève-en un d’abord.'); m.f = on ? m.f.filter(f => f !== e.f) : [...m.f, e.f]; m.v = 0; save(); vAdapt('moi'); },
  mixc: e => { Object.assign(S.mix, { f: e.c.split(','), own: true, v: 0 }); save(); ACT.adaptok(); },
  mixset: e => { S.mix[e.k] = e.k === 'lvl' ? e.v : +e.v; save(); chips(); },
  circnew: () => { const c = { id: 'k' + Date.now().toString(36), n: 'Circuit ' + (circs().length + 1), moves: ['squat', 'jack', 'pompesg', 'pont', 'planche', 'deadbug'].filter(fits).slice(0, 3), sec: 25, rest: 15, tours: 4, pause: 60, warm: true }; S.circ.push(c); save(); go('circuit-' + c.id); },
  circset: e => { const c = circ(e.c), [st, a, b] = { sec: [5, 10, 90], rest: [5, 5, 60], tours: [1, 1, 10], pause: [15, 15, 180] }[e.k]; c[e.k] = Math.min(b, Math.max(a, c[e.k] + st * e.n)); save(); redraw(); },
  circlvl: e => { const c = circ(e.c); [, c.sec, c.rest, c.tours, c.pause] = CLV[e.k]; save(); redraw(); },
  circpick: e => { circ(e.c).moves[+e.i] = e.x; save(); ACT.back(); },
  circmove: e => { const m = circ(e.c).moves, i = +e.i, j = i + Number(e.n); [m[i], m[j]] = [m[j], m[i]]; save(); ACT.back(); },
  circout: e => { circ(e.c).moves.splice(+e.i, 1); save(); ACT.back(); },
  circdel: e => { const i = S.circ.findIndex(c => c.id === e.c), [c] = S.circ.splice(i, 1); save(); ACT.back(); toast('Circuit supprimé.', () => { S.circ.splice(i, 0, c); save(); redraw(); }); },
  chpick: e => { const [ex, goal, days] = defis().find(d => d[0] === e.x); chd = { ex, goal, days, past: 0 }; redraw(); },
  chset: e => { const d = chd, st = e.k === 'past' ? 1 : secs(d.ex) ? 15 : 5; d[e.k] = Math.max(e.k === 'past' ? 0 : st, Math.min(e.k === 'past' ? d.days - 1 : 500, d[e.k] + st * e.n)); redraw(); },
  chdays: e => { chd.days = +e.n; chd.past = Math.min(chd.past, chd.days - 1); redraw(); },
  chnew: () => { const d = chd, from = plus(today(), -d.past), c = { id: 'c' + Date.now().toString(36), ex: d.ex, goal: d.goal, days: d.days, from, time: '18:00', log: Object.fromEntries(Array.from({ length: d.past }, (_, i) => [plus(from, i), d.goal])) }; S.ch.push(c); chd = null; save(); location.replace('#defi-' + c.id); },
  chadd: e => { const c = S.ch.find(c => c.id === e.c), t = today(), was = c.log[t] || 0; c.log[t] = was + +e.n; save(); const s = chStat(c); redraw(); if (s.okT) beep(1040, .3); toast(s.over ? `Défi réussi : ${c.days} jours. Bravo.` : s.okT ? `Jour ${s.day} validé.` : `Encore ${secs(c.ex) ? clock(c.goal - s.now) : c.goal - s.now}.`, () => { if (was) c.log[t] = was; else delete c.log[t]; save(); redraw(); }); },
  chzero: e => { const c = S.ch.find(c => c.id === e.c), t = today(), was = c.log[t]; delete c.log[t]; save(); redraw(); toast('Aujourd’hui est remis à zéro.', () => { c.log[t] = was; save(); redraw(); }); },
  chpast: e => { const c = S.ch.find(c => c.id === e.c), was = c.log[e.d]; c.log[e.d] = c.goal; save(); redraw(); toast('Jour ajouté.', () => { if (was) c.log[e.d] = was; else delete c.log[e.d]; save(); redraw(); }); },
  chdel: e => { const i = S.ch.findIndex(c => c.id === e.c), [c] = S.ch.splice(i, 1); save(); go('aujourdhui'); toast('Défi supprimé.', () => { S.ch.splice(i, 0, c); save(); redraw(); }); },
  chics: e => sendIcs(S.ch.find(c => c.id === e.c)),
  mark: e => { const old = [S.w, S.ok.slice()], l = { d: today(), s: e.s, w: +e.w, mins: PLAN.minutes(e.s, +e.w), feel: '', ex: {} }, msg = credit(l); sel = null; save(); go('aujourdhui'); toast(msg, () => { [S.w, S.ok] = old; S.logs = S.logs.filter(x => x !== l); save(); draw(); }); },
  week: e => { viewWeek = +e.w; const y = scrollY; draw(); scrollTo(0, y); },
  filter: e => { filter = e.f; chips(); },
  zone: e => { zone = e.z; chips(); },
  dose: e => {
    const it = doseItem(e.s, e.f), up = e.n > 0, v = it.sec || it.reps;
    if (e.k === 'sets') return setDose(e.s, e.f, Math.min(10, Math.max(doseMin(e.s, it), it.sets + Number(e.n))), v);
    const st = !it.sec ? 1 : (up ? v < 60 : v <= 60) ? 5 : (up ? v < 180 : v <= 180) ? 15 : 60;
    setDose(e.s, e.f, it.sets, Math.min(it.sec ? 3600 : 50, Math.max(it.sec ? 10 : 1, up ? (Math.floor(v / st) + 1) * st : (Math.ceil(v / st) - 1) * st)));
  },
  doseto: e => setDose(e.s, e.f, 1, +e.v),
  dosereset: e => { const p = doseItem(e.s, e.f).plan; if (p && p.sets < doseMin(e.s, doseItem(e.s, e.f))) return toast('Tu as déjà fait plus de séries que prévu.'); setDose(e.s, e.f); toast('Programme d’origine remis.'); },
  sub: e => {
    const old = S.subs, m = { ...(old[e.s] || {}) }, r = S.run, was = (old[e.s] || {})[e.f] || e.f;
    if (e.x === e.f) delete m[e.f]; else m[e.f] = e.x;
    if (was !== e.x) {
      S.subs = { ...old, [e.s]: m };
      /* En séance, l’exercice en cours repart au début s’il vient de changer */
      if (r && r.s === e.s) { const it = items()[r.i]; if ((it.from || it.ex) === e.f && r.k) { r.k = it.sec ? 0 : Math.min(r.k, units(it) - 1); } if ((it.from || it.ex) === e.f) { r.ph = 'work'; r.left = 0; r.ready = 0; r.kg = null; } }
      save(); toast(e.x === e.f ? 'Exercice d’origine remis.' : `${EX[e.x].n} remplace ${EX[e.f].n}.`, r ? null : () => { S.subs = old; save(); redraw(); });
    }
    ACT.back();
  },
  tuneopen: () => { tuning = !tuning; redraw(); },
  back: () => history.length > 1 ? history.back() : go('aujourdhui'),
  q: e => { const v = e.v === 'true' ? true : e.v === 'false' ? false : /^\d+$/.test(e.v) ? +e.v : e.v, q = S.draft.q; keep(); q[e.k] = v; if (e.k === 'n' && q.salle >= v) q.salle = v - 1; save(); redraw(); refocus(e); },
  qm: e => { const q = S.draft.q, l = q[e.k] || []; keep(); q[e.k] = !e.v ? [] : l.includes(e.v) ? l.filter(x => x !== e.v) : [...l, e.v]; save(); redraw(); refocus(e); },
  qnext: () => {
    keep(); const d = S.draft;
    if (quizMiss()) { const n = $('#q-age') || $('.quiz [role$=group]'); if (n.id) n.focus(); n.classList.remove('nudge'); void n.offsetWidth; return n.classList.add('nudge'); }
    if (d.s !== 'plan') { const f = QUIZ.flow(d.q); d.s = d.back ? QUIZ.gap(d.q) : f[f.indexOf(d.s) + 1]; if (d.s === 'plan') d.back = false; save(); draw(); return scrollTo(0, 0); }
    const first = !S.p; S.name = d.name; S.draft = null; apply(QUIZ.sane(d.q)); save(); if (first) go('aujourdhui'); else { go('programme'); toast('Programme mis à jour.'); } scrollTo(0, 0);
  },
  qgo: e => { S.draft.s = e.s; S.draft.back = true; save(); draw(); scrollTo(0, 0); },
  qback: () => {
    keep(); const d = S.draft, f = QUIZ.flow(d.q), i = f.indexOf(d.s);
    if (d.back) { d.s = QUIZ.gap(d.q); d.back = d.s !== 'plan'; } else if (d.s === 'plan' && S.p || !i) { S.draft = null; PLAN.make(S.p); } else d.s = f[i - 1];
    save(); draw(); scrollTo(0, 0);
  },
  profil: () => { if (S.run) return toast('Termine d’abord ta séance en cours.'); S.draft = { s: 'plan', q: JSON.parse(JSON.stringify(S.p)), name: S.name }; save(); draw(); scrollTo(0, 0); },
  quick: e => { if (S.run) return toast('Termine d’abord ta séance en cours.'); const p = { ...S.p, [e.k]: +e.v }; if (p.salle >= p.n) p.salle = p.n - 1; apply(p); save(); redraw(); toast('Programme mis à jour.'); },
  sharelink: async () => { const url = location.href.replace(/(index\.html)?#.*$/, ''), data = { title: 'Assup', text: 'Assup, un programme de sport fait pour toi. Gratuit et sans compte :', url }; try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(url); toast('Lien copié.'); } } catch (x) { if (x.name !== 'AbortError') toast(url); } },
  undoval: e => { const o = S.goals[e.g], v = o.vals.pop(); save(); redraw(); toast('Mesure supprimée.', () => { o.vals.push(v); save(); redraw(); }); },
  dellog: e => { const ok = S.ok, [l] = S.logs.splice(+e.i, 1); if (l.w === S.w && !S.logs.some(x => x.w === S.w && base(x.s) === base(l.s))) S.ok = ok.filter(s => s !== base(l.s)); save(); redraw(); toast('Séance supprimée.', () => { S.logs.splice(+e.i, 0, l); S.ok = ok; save(); redraw(); }); },
  export: async () => { const t = JSON.stringify({ ...S, run: null, draft: undefined }); try { await navigator.clipboard.writeText(t); toast('Données copiées. Colle-les dans une note.'); } catch { const a = $('#import'); a.value = t; a.select(); toast('Copie le texte sélectionné.'); } },
  import: () => { try { const o = JSON.parse($('#import').value); if (!o || !Array.isArray(o.logs)) throw 0; const old = S; S = clean({ ...o, run: null }); boot(); save(); draw(); toast('Sauvegarde restaurée.', () => { S = old; boot(); save(); draw(); }); } catch { toast('Ce texte n’est pas une sauvegarde de l’app. Colle-le en entier.'); } },
  reset: () => { if (Date.now() - armed > 5000) { armed = Date.now(); return toast('Appuie encore une fois pour tout effacer.'); } const old = S; S = clean({}); boot(); save(); go('aujourdhui'); toast('Tout est effacé.', () => { S = old; boot(); save(); draw(); }); },
  quit: () => { const r = S.run; if (r.ph !== 'work' && !r.left) { r.left = Math.max(1, Math.ceil((r.end - Date.now()) / 1000)); r.auto = 1; } leaving = true; save(); draw(); },
  stay: () => { leaving = false; unpause(); draw(); },
  later: () => { leaving = false; lock?.release?.(); go('aujourdhui'); },
  drop: () => { leaving = false; S.run = null; save(); lock?.release?.(); go('aujourdhui'); },
  endnow: () => { leaving = false; if (Object.keys(S.run.log).length) finish(); else { toast('Aucune série faite, rien à enregistrer.'); ACT.drop(); } },
  gotimer: () => { fixSet(); if ($('#in-kg')) S.run.kg = num($('#in-kg').value, 1000); S.run.ready = 1; count('rest', 3); awake(); beep(620); save(); draw(); },
  skiprest: () => endPhase(),
  endtimer: () => endPhase(),
  more: () => { const r = S.run; if (r.left) r.left += 15; else r.end += 15000; r.total += 15; beepAt = 0; save(); draw(); },
  pause: () => { const r = S.run; if (r.left) unpause(); else r.left = Math.max(1, Math.ceil((r.end - Date.now()) / 1000)); save(); draw(); },
  step: e => { const i = $('#in-' + e.t); i.value = fmt(Math.max(0, num(i.value) + Number(e.n))); if (i.closest('.player')) fixSet(); },
  skip: () => next(true),
  prev: () => { const r = S.run, L = items(); if (r.k) r.k--; else if (r.i) { r.i--; r.k = units(L[r.i]) - 1; } else return; const id = exAt(L[r.i], r.k); if (L[r.i].moves) { r.log[id]?.pop(); if (r.log[id] && !r.log[id].length) delete r.log[id]; } else if (r.log[id] && r.log[id].length > r.k) { r.log[id].length = r.k; if (!r.k) delete r.log[id]; } r.ph = 'work'; r.left = 0; r.ready = 0; r.kg = null; r.done = ''; save(); draw(); },
  share: e => share(e.l, e.x),
  closestory: () => box.close(),
  sendstory: async () => { try { await navigator.share({ files: [shot.file] }); } catch (e) { if (e.name !== 'AbortError') ACT.savestory(); } },
  savestory: async () => { const dl = await save9; if (!dl || !shot) return note9('Garde le doigt appuyé sur l’image pour l’enregistrer.'); try { await dl.save({ filename: shot.file.name, data: shot.file }); note9('Image enregistrée.'); } catch (e) { if (e.code !== 'declined') note9('Garde le doigt appuyé sur l’image pour l’enregistrer.'); } },
  feel: e => { runEnd.feel = e.f; save(); redraw(); },
  close: () => { runEnd = null; sel = null; go('aujourdhui'); }
};
/* Séance oubliée : elle fait avancer le programme si elle date de moins de 7 jours, sinon elle va seulement dans l’historique */
function addPast(d) {
  const s = $('#add-s').value, mins = num($('#add-m').value, 600), old = [S.w, S.ok.slice()], l = { d, s, w: S.w, mins: Math.round(mins), feel: '', ex: {} };
  if (!mins) return toast('Entre une durée en minutes.');
  let msg = 'Séance ajoutée au calendrier.';
  if (d > plus(today(), -7)) msg = credit(l); else S.logs.push(l);
  S.logs.sort(byDay); adding = false; sel = null; save(); redraw();
  toast(msg, () => { [S.w, S.ok] = old; S.logs = S.logs.filter(x => x !== l); save(); redraw(); });
}
function unpause() { const r = S.run; if (r.left) { r.end = Date.now() + r.left * 1000; r.left = 0; beepAt = 0; } save(); }

document.addEventListener('click', e => {
  const f = e.target.closest('[data-fig]'); if (f) return Fig.toggle(f);
  const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act](b.dataset);
});
document.addEventListener('submit', e => {
  e.preventDefault(); const g = e.target.dataset.goal, d0 = e.target.dataset.add;
  if (d0) return addPast(d0);
  if (!g) return;
  const v = num($('#g-' + g).value, 2000); if (!v) return toast('Entre un nombre plus grand que zéro.');
  const vals = S.goals[g].vals, d = today(), same = vals.findIndex(x => x.d === d); if (same >= 0) vals.splice(same, 1); vals.push({ d, v }); save(); redraw(); toast('Mesure ajoutée.');
});
document.addEventListener('input', e => { if (e.target.closest('.quiz')) { keep(); save(); quizFoot(); } if (e.target.closest('.player')) fixSet(); if (e.target.id === 'search') { query = e.target.value; $('#lib').innerHTML = libHTML(); } });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'add-s') { $('#add-m').value = PLAN.minutes(t.value, S.w); return; }
  if (t.dataset.circ) { const c = circ(t.dataset.circ), k = t.dataset.k; c[k] = k === 'n' ? t.value.trim().slice(0, 30) || c.n : t.checked; save(); if (k !== 'n') redraw(); return; }
  if (t.id === 'at') return ACT.place({ p: t.value });
  if (t.id === 'chtime') { if (t.value) { S.ch.find(c => c.id === t.dataset.c).time = t.value; save(); redraw(); } return; }
  if (t.id === 'setname') { S.name = t.value.trim().slice(0, 24); save(); }
  else if (t.id === 'health') { S.health = t.checked; save(); }
  else if (t.id === 'sound') { S.sound = t.checked; save(); }
  else if (t.dataset.target) { S.goals[t.dataset.target].target = num(t.value, 2000); save(); redraw(); }
});
/* Retour dans l’app après une heure : on repart d’Aujourd’hui */
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else {
  if (hiddenAt && Date.now() - hiddenAt > 36e5 && !S.run && !runEnd) { sel = null; if (location.hash === '#aujourdhui') draw(); else go('aujourdhui'); return; }
  if (location.hash === '#entrainement') awake(); else if (shown !== today()) draw(); } });

/* ——— Navigation ——— */
let shown = '';
const go = h => { if (location.hash === '#' + h) draw(); else location.hash = h; };
/* Les rangées de filtres gardent leur défilement */
function chips() { const x = [...document.querySelectorAll('.chips')].map(c => c.scrollLeft); redraw(); document.querySelectorAll('.chips').forEach((c, i) => c.scrollLeft = x[i]); }
function redraw() { const y = scrollY; document.body.classList.add('calm'); draw(); scrollTo(0, y); }
function draw() {
  shown = today();
  const h = location.hash.slice(1), [a, b] = h.split('-');
  let tab = 'aujourdhui', html;
  if (S.draft) { html = vQuiz(); tab = ''; }
  else if (h === 'entrainement' && (S.run || runEnd)) { html = vPlayer(); tab = ''; }
  else if (h === 'entrainer' || h === 'libre') { html = h === 'libre' && S.mix.f.length ? vMix() : vTrain(); tab = 'entrainer'; }
  else if (h === 'circuits') { html = vCircs(); tab = 'entrainer'; }
  else if (a === 'circuit' && circ(b)) { html = vCirc(b); tab = 'entrainer'; }
  else if (a === 'choix' && circ(b) && +h.split('-')[2] >= 0 && +h.split('-')[2] <= Math.min(9, circ(b).moves.length)) { html = vPick(b, +h.split('-')[2]); tab = 'entrainer'; }
  else if (h === 'defi') { html = vDefiNew(); tab = 'entrainer'; }
  else if (h === 'defis') { html = vDefis(); tab = 'entrainer'; }
  else if (a === 'defi' && S.ch.some(c => c.id === b)) { html = vDefi(b); tab = 'entrainer'; }
  else if (h === 'programme') { html = vProgram(); tab = 'entrainer'; }
  else if (a === 'seance' && PLAN.SESSIONS[b]) { html = vSession(b); tab = 'entrainer'; }
  else if (h === 'exercices') { html = vLibrary(); tab = 'entrainer'; }
  else if (a === 'exo' && EX[b]) { html = vExercise(b); tab = 'entrainer'; }
  else if (h === 'progres') { html = vProgress(); tab = 'progres'; }
  else if (h === 'calendrier') { html = vCalendar(); tab = 'progres'; }
  else if (h === 'charges') { html = vLoads(); tab = 'progres'; }
  else if (a === 'recap' && S.logs[b] && doneList(+b).length) { html = vRecap(+b); tab = 'progres'; }
  else if (h === 'objectifs') { html = vGoals(); tab = 'progres'; }
  else if (h === 'reglages') { html = vSettings(); tab = ''; }
  else if (a === 'changer' && PLAN.SESSIONS[b] && doseItem(b, h.split('-')[2]) && !doseItem(b, h.split('-')[2]).moves) { html = vChange(b, h.split('-')[2]); tab = S.run ? '' : 'entrainer'; }
  else html = vToday();
  app.innerHTML = html;
  document.body.classList.toggle('playing', (h === 'entrainement' && !!(S.run || runEnd)) || !!app.querySelector('.quiz'));
  if (S.p) $('nav a[href="#progres"]').classList.toggle('due', testDue());
  document.querySelectorAll('nav a').forEach(n => n.getAttribute('href') === '#' + tab ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'));
  app.querySelectorAll('[data-fig]').forEach(n => { Fig.play(n, n.dataset.fig === 'repos' ? REPOS : EX[n.dataset.fig]); if ('freeze' in n.dataset) Fig.freeze(n); });
}
addEventListener('hashchange', () => {
  const h = location.hash, run = S.run;
  /* Le minuteur attend pendant qu’on ajuste l’exercice */
  if (run && /^#(changer|exo)/.test(h) && run.ph !== 'work' && !run.left) { run.left = Math.max(1, Math.ceil((run.end - Date.now()) / 1000)); run.hold = 1; save(); }
  else if (run && run.hold && h === '#entrainement') { run.hold = 0; unpause(); }
  if (h === '#aujourdhui') viewWeek = 0; else if (h === '#programme') sel = null;
  if (h !== '#calendrier') { calMode = 'mois'; calAt = calDay = ''; adding = false; }
  if (h !== '#entrainement') { leaving = false; runEnd = null; }
  if (sheet.open) sheet.close(); document.body.classList.remove('calm'); draw(); scrollTo(0, 0); app.focus({ preventScroll: true });
});
/* Une séance retrouvée au chargement attend en pause */
if (S.run && S.run.ph !== 'work' && !S.run.left) S.run.left = Math.max(1, Math.min(S.run.total || 10, Math.ceil((S.run.end - Date.now()) / 1000)));
draw();
offline();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch { /* cadre sans service worker */ }
}
