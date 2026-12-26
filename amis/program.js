/* Programme sur mesure : le profil du questionnaire donne les séances, sur 12 semaines (3 blocs de 4, la 4e plus légère).
   Chaque séance existe en version salle (F1) et en version maison (F1h), pour garder l’historique si le profil change. */
const PLAN = (() => {
  const PHASES = [
    { n: 'Reprise', s: 'Semaines 1 à 4', t: 'Apprendre les gestes et habituer les articulations.', rir: 3 },
    { n: 'Construction', s: 'Semaines 5 à 8', t: 'Un peu plus de séries : c’est ici que le corps change.', rir: 2 },
    { n: 'Intensité', s: 'Semaines 9 à 12', t: 'Plus d’effort sur chaque série, avec des gestes toujours propres.', rir: 2 }
  ];
  const DEF = { guide: 'f', age: 30, niveau: 'debutant', pompes: 0, but: 'forme', lieu: 'maison', n: 3, salle: 2, eq: [], duree: 30, gene: [], avis: false };

  /* ——— Ce que chaque exercice demande ——— */
  const GYM = ['velo', 'rameur', 'presse', 'couche', 'incline', 'tirage', 'rowing', 'legcurl', 'hipthrust', 'facepull', 'triceps'];
  /* À la maison : au moins un de ces matériels (kb kettlebell, halt haltères, corde, band élastique, et les appareils) */
  const NEED = { velo: ['velo'], tapis: ['tapis'], rameur: ['rameur'], goblet: ['kb', 'halt'], fente: ['kb', 'halt'], rowhalt: ['halt'], rdl: ['halt'], epaules: ['halt'], lateral: ['halt'], curl: ['halt'], fermier: ['halt'], corde: ['corde'], swing: ['kb'], rdlkb: ['kb'], rowkb: ['kb'], presskb: ['kb'], bandrow: ['band'], apart: ['band'], bandlat: ['band'], bandcurl: ['band'], bandtri: ['band'], passage: ['band'] };
  /* Exercices écartés selon la zone sensible, ou pour éviter les impacts */
  const AVOID = {
    genou: ['corde', 'squatbas', 'squat', 'goblet', 'fente', 'fentelibre', 'climber', 'genoux', 'ouverture', 'hanche', 'enfant', 'cheville', 'presse', 'pompesg'],
    epaule: ['epaules', 'presskb', 'lateral', 'bandlat', 'bandtri', 'incline', 'pompes', 'dips', 'chien', 'passage', 'lateralp', 'climber', 'thorax', 'superman', 'swing', 'corde'],
    dos: ['rdl', 'rdlkb', 'swing', 'rowkb', 'rameur', 'corde', 'superman', 'chien', 'fermier', 'climber', 'presse'],
    poignet: ['pompes', 'pompesg', 'climber', 'chien', 'dips', 'birddog', 'chat', 'thorax', 'ouverture', 'couche', 'incline', 'presskb', 'swing'],
    /* Avis médical attendu, grossesse comprise : rien à plat ventre */
    avis: ['superman'],
    impact: ['corde', 'climber', 'swing']
  };
  let P = { ...DEF };
  const soft = () => P.avis || P.age >= 65 || (P.age >= 55 && P.niveau === 'debutant');
  const banned = () => new Set([...P.gene, ...(soft() ? ['impact'] : []), ...(P.avis ? ['avis'] : [])].flatMap(g => AVOID[g] || []));
  /* Un exercice est-il faisable à cet endroit avec ce profil ? */
  const can = (id, at) => !banned().has(id) && (at === 'salle' ? !['bandrow', 'bandlat', 'bandcurl', 'bandtri', 'passage', 'apart', 'corde', 'dips'].includes(id) : NEED[id] ? NEED[id].some(e => P.eq.includes(e)) : !GYM.includes(id));

  /* ——— Choix par famille de gestes, du préféré au dernier recours ——— */
  const PICK = {
    squat: { salle: ['goblet', 'presse', 'squat'], maison: ['goblet', 'squat'] },
    charniere: { salle: ['rdl', 'hipthrust', 'legcurl', 'pont'], maison: ['rdlkb', 'rdl', 'swing', 'pont'] },
    fessiers: { salle: ['hipthrust', 'legcurl', 'pont'], maison: ['pont', 'rdlkb', 'rdl'] },
    jambe: { salle: ['fente', 'fentelibre', 'presse', 'legcurl'], maison: ['fente', 'fentelibre', 'pont'] },
    pousser: { salle: ['couche', 'incline', 'pompes', 'pompesg'], maison: ['pompes', 'pompesg'] },
    tirer: { salle: ['rowing', 'tirage', 'rowhalt'], maison: ['bandrow', 'rowkb', 'rowhalt', 'superman', 'birddog'] },
    epaules: { salle: ['epaules', 'lateral', 'facepull'], maison: ['epaules', 'presskb', 'bandlat', 'lateral', 'apart'] },
    posture: { salle: ['facepull', 'lateral'], maison: ['apart', 'superman', 'birddog'] },
    biceps: { salle: ['curl'], maison: ['bandcurl', 'curl'] },
    triceps: { salle: ['triceps'], maison: ['bandtri', 'dips'] },
    gainage: { salle: ['planche', 'deadbug', 'lateralp'], maison: ['planche', 'deadbug', 'lateralp'] },
    flancs: { salle: ['lateralp', 'deadbug', 'birddog'], maison: ['lateralp', 'deadbug', 'birddog'] },
    porter: { salle: ['fermier', 'planche', 'deadbug'], maison: ['fermier', 'deadbug', 'planche'] },
    souffle: { salle: ['rameur', 'velo'], maison: ['velo', 'tapis', 'rameur', 'corde', 'genoux', 'climber'] },
    souffle2: { salle: ['velo', 'rameur'], maison: ['rameur', 'tapis', 'velo', 'climber', 'genoux', 'corde'] },
    chauffe: { salle: ['velo', 'rameur'], maison: ['velo', 'tapis', 'rameur', 'corde', 'genoux', 'marche'] },
    m1: { salle: ['ouverture', 'chat', 'cheville', 'hanche'] }, m2: { salle: ['chat', 'cheville', 'squatbas', 'hanche'] },
    calme: { salle: ['enfant', 'chien', 'hanche'] }
  };
  for (const k of ['m1', 'm2', 'calme']) PICK[k].maison = PICK[k].salle;
  const MOB = { M1: ['chat', 'thorax', 'ouverture', 'hanche', 'squatbas', 'chien', 'passage', 'birddog', 'deadbug', 'pont', 'enfant'], M2: ['hanche', 'cheville', 'squatbas', 'pont', 'ouverture', 'chien', 'apart', 'thorax', 'lateralp', 'deadbug', 'enfant'] };
  /* Séances types : les gestes par ordre d’importance, la durée choisie fixe où l’on s’arrête */
  const TYPES = {
    F1: { n: 'Jambes et poussée', p: 'force', m: 'm2', l: ['squat', 'pousser', 'tirer', 'fessiers', 'gainage', 'epaules', 'triceps', 'souffle'] },
    F2: { n: 'Dos et épaules', p: 'force', m: 'm1', l: ['charniere', 'tirer', 'epaules', 'jambe', 'flancs', 'biceps', 'posture', 'souffle'] },
    F3: { n: 'Corps entier', p: 'force', m: 'm2', l: ['squat', 'tirer', 'pousser', 'charniere', 'porter', 'souffle', 'triceps', 'biceps'] },
    F4: { n: 'Jambes et fessiers', p: 'force', m: 'm2', l: ['fessiers', 'jambe', 'squat', 'charniere', 'flancs', 'gainage', 'souffle'] },
    E1: { n: 'Souffle et gainage', p: 'endurance', m: 'm1', l: ['souffle', 'gainage', 'souffle2', 'flancs', 'jambe', 'posture'] },
    E2: { n: 'Circuit', p: 'endurance', m: 'm2', l: ['souffle', 'squat', 'pousser', 'charniere', 'tirer', 'souffle2', 'gainage'] },
    M1: { n: 'Mobilité complète', p: 'mobilite' }, M2: { n: 'Hanches et dos souples', p: 'mobilite' }
  };
  const SEMAINE = {
    forme: [['F1', 'E2'], ['F1', 'E1', 'F2'], ['F1', 'E1', 'F2', 'M1'], ['F1', 'E1', 'F2', 'M1', 'F3'], ['F1', 'E1', 'F2', 'M1', 'F3', 'E2']],
    muscle: [['F1', 'F2'], ['F1', 'F2', 'F3'], ['F1', 'F2', 'M1', 'F3'], ['F1', 'F2', 'M1', 'F4', 'F3'], ['F1', 'F2', 'E1', 'F4', 'M1', 'F3']],
    souffle: [['E2', 'F1'], ['E1', 'F1', 'E2'], ['E1', 'F1', 'E2', 'F2'], ['E1', 'F1', 'E2', 'M1', 'F2'], ['E1', 'F1', 'E2', 'M1', 'F2', 'F3']],
    mobilite: [['M1', 'F1'], ['M1', 'F1', 'M2'], ['M1', 'F1', 'M2', 'E1'], ['M1', 'F1', 'M2', 'F2', 'E1'], ['M1', 'F1', 'M2', 'F2', 'E1', 'F3']]
  };

  /* ——— Séries, répétitions ou secondes, et repos ——— */
  const RULES = {
    main: { sets: [[2, 3, 3, 2], [3, 4, 4, 2], [4, 4, 4, 2]], reps: [12, 10, 8], rest: [75, 90, 105] },
    acc: { sets: [[2, 2, 3, 2], [3, 3, 3, 2], [3, 3, 3, 2]], reps: [15, 12, 12], rest: [60, 60, 60] },
    home: { sets: [[2, 3, 3, 2], [3, 3, 3, 2], [3, 3, 3, 2]], reps: [[8, 10, 12, 8], [10, 12, 12, 8], [12, 15, 15, 10]], rest: [40, 35, 30] },
    swing: { sets: [[3, 4, 4, 3], [4, 5, 5, 3], [5, 5, 5, 3]], reps: [12, 15, 20], rest: [45, 40, 35] },
    core: { sets: [[2, 2, 3, 2], [3, 3, 3, 2], [3, 3, 3, 2]], sec: [[20, 25, 30, 20], [30, 35, 40, 25], [40, 45, 50, 30]], rest: [30, 30, 30] },
    inter: { sets: [[4, 5, 6, 4], [5, 6, 6, 4], [6, 6, 6, 4]], sec: [[20, 20, 25, 20], [30, 30, 30, 20], [35, 40, 40, 30]], rest: [40, 35, 30] },
    walk: { sets: [[2, 2, 3, 2], [3, 3, 3, 2], [3, 3, 3, 2]], sec: [[30, 30, 30, 30], [30, 35, 40, 30], [40, 40, 45, 30]], rest: [60, 60, 60] },
    mobr: { sets: [[1, 2, 2, 1], [2, 2, 2, 1], [2, 2, 2, 2]], reps: [10, 12, 12], rest: [15, 15, 15] },
    mob: { sets: [[1, 2, 2, 1], [2, 2, 2, 1], [2, 2, 2, 2]], sec: [[40, 40, 45, 40], [45, 45, 45, 40], [45, 50, 60, 45]], rest: [10, 10, 10] }
  };
  const at = (v, f, d) => Array.isArray(v[f]) ? v[f][d] : v[f];
  function dosage(rule, week) {
    const f = Math.floor((week - 1) / 4), d = (week - 1) % 4, r = RULES[rule], easy = d === 3, o = { sets: r.sets[f][d], rest: r.rest[f] }, sf = soft();
    if (r.sec) o.sec = at(r.sec, f, d); else o.reps = at(r.reps, f, d);
    if (rule.startsWith('mob')) return o;
    /* Niveau */
    if (P.niveau === 'debutant') o.sets = Math.min(o.sets, rule === 'inter' ? 5 : 3); else if (P.niveau === 'regulier' && !easy) o.sets = Math.min(o.sets + 1, 6);
    if (P.niveau === 'debutant' && o.sec) o.sec = Math.max(15, o.sec - 5); else if (P.niveau === 'regulier' && o.sec) o.sec += 10;
    /* Objectif */
    if (P.but === 'souffle' && !o.sec) { o.reps += 3; o.rest = Math.max(20, o.rest - 15); }
    if (P.but === 'mobilite' && rule !== 'inter') o.sets = Math.min(o.sets, 3);
    /* Âge et prudence : plus de récupération, jamais de séries courtes et lourdes */
    if (P.age >= 50) o.rest += 15; if (P.age >= 65) o.rest += 15;
    if ((P.age < 18 || P.age >= 60 || sf) && o.reps) o.reps = Math.max(o.reps, 10);
    if (sf) o.sets = Math.min(o.sets, 3);
    return o;
  }

  const SESSIONS = {}, WAIT = 15;
  /* Temps donné pour une série, en secondes : 3 s par répétition (le swing est plus vif), plus 4 s pour se placer ; le double si chaque côté travaille */
  const time = i => i.sec || Math.ceil((i.reps * (i.ex === 'swing' ? 2 : 3) + 4) / 5) * 5 * (i.side ? 2 : 1);
  const lasts = (items, where) => items.reduce((s, i) => s + (where === 'salle' ? 40 : 15) + i.sets * (i.sec ? i.sec * (i.side ? 2 : 1) : time(i)) + (i.sets - 1) * i.rest, 0) / 60;
  const ruleOf = (ex, slot, where) => {
    if (['souffle', 'souffle2'].includes(slot)) return EX[ex].k === 'r' ? 'home' : 'inter';
    if (ex === 'fermier') return 'walk'; if (ex === 'swing') return 'swing';
    if (EX[ex].k === 't') return 'core';
    return where !== 'salle' ? 'home' : EX[ex].w && ['squat', 'charniere', 'pousser', 'tirer', 'epaules'].includes(slot) ? 'main' : 'acc';
  };
  /* plus : séries ajoutées ou retirées pour tenir la durée choisie */
  const more = (o, plus) => plus ? { ...o, sets: Math.max(Math.min(2, o.sets), o.sets + plus) } : o;
  const resolve = (i, week) => i.rule ? { ex: i.ex, side: !!EX[i.ex].u, kind: i.rule, ...more(dosage(i.rule, week), i.plus) } : { rest: WAIT, sets: 1, ...i, side: !!EX[i.ex].u, kind: 'prep' };
  /* Semaine la plus longue du cycle : c’est elle qui doit tenir dans la durée choisie */
  const longest = (items, where) => Math.max(...[3, 7, 11].map(w => lasts(items.map(i => resolve(i, w)), where)));

  function compose(id, where, turn) {
    const T = TYPES[id], used = new Set(), items = [], D = P.duree;
    const pick = slot => {
      let l = PICK[slot][where].filter(e => can(e, where) && !used.has(e));
      /* Moins de cinq pompes : sur les genoux d’abord */
      if (slot === 'pousser' && P.pompes < 5) l = l.filter(e => e !== 'pompes' || !l.includes('pompesg'));
      return l.length ? l[['tirer', 'pousser', 'souffle', 'gainage'].includes(slot) ? turn % Math.min(2, l.length) : 0] : null;
    };
    const add = (ex, o) => { used.add(ex); items.push({ ex, ...o }); };
    if (!T.l) {
      const l = MOB[id].filter(e => can(e, where)), end = l.includes('enfant') ? { ex: 'enfant', sec: D < 20 ? 45 : 90 } : null;
      for (const ex of l) { if (ex === 'enfant') continue; const n = [...items, { ex, rule: EX[ex].k.includes('t') ? 'mob' : 'mobr' }]; if (items.length >= 3 && longest(end ? [...n, end] : n, where) > D + 1) break; items.push(n.at(-1)); }
      return fit(items, end ? [end] : [], where);
    }
    /* Échauffement, d’autant plus long que la séance l’est, et après 50 ans */
    const hot = pick('chauffe'), warm = Math.max(60, (where === 'salle' ? 300 : 120) * Math.min(1, D / (where === 'salle' ? 45 : 30))) + (P.age >= 50 && D >= 30 ? 60 : 0);
    if (hot) { if (EX[hot].k === 'r') add(hot, { reps: 12 }); else add(hot, { sec: Math.round(warm / 30) * 30 }); if (T.l.some(s => s.startsWith('souffle'))) used.delete(hot); }
    for (const m of [T.m, ...(P.age >= 50 && D >= 30 ? [T.m === 'm1' ? 'm2' : 'm1'] : [])]) { const ex = D >= 20 && pick(m); if (ex) add(ex, EX[ex].k === 'r' ? { reps: 10 } : { sec: EX[ex].u ? 30 : 40 }); }
    let end = null; if (D >= 20) { const ex = pick('calme'); if (ex) { used.add(ex); end = { ex, sec: EX[ex].u ? 40 : 60 }; } }
    const full = l => end ? [...l, end] : l, base = items.length;
    for (const slot of T.l) {
      const ex = pick(slot); if (!ex) continue;
      const it = { ex, rule: ruleOf(ex, slot, where) };
      if (items.length - base >= 2 && longest(full([...items, it]), where) > D + 2) continue;
      add(ex, it);
    }
    return fit(items, end ? [end] : [], where);
  }
  /* Ajuste au temps choisi : une série de moins, une ou deux de plus, puis un peu de marche ou de vélo */
  function fit(items, end, where) {
    const D = P.duree, L = items.filter(i => i.rule), t = () => longest([...items, ...end], where), top = P.niveau === 'debutant' || soft() ? 1 : 2;
    for (let k = 0; k < 2 * L.length && t() > D + 2; k++) { const i = L[L.length - 1 - k % L.length]; i.plus = (i.plus || 0) - 1; }
    while (t() > D + 3 && L.length > 3) { const i = L.pop(); items.splice(items.indexOf(i), 1); }
    for (let k = 0; k < top * L.length && t() < D * .85; k++) { const i = L[k % L.length]; i.plus = (i.plus || 0) + 1; if (t() > D + 2) { i.plus--; } }
    const miss = Math.floor(D - t()), walk = where === 'salle' ? 'velo' : ['velo', 'tapis', 'marche'].find(e => can(e, where));
    if (miss >= 5) items.push({ ex: walk, sec: Math.min(P.but === 'muscle' ? 10 : 20, miss) * 60 });
    return [...items, ...end];
  }

  let order = [];
  function make(p) {
    P = { ...DEF, ...p };
    const list = SEMAINE[P.but][P.n - 2];
    /* Les séances de force vont d’abord à la salle */
    const rank = ['F1', 'F2', 'F3', 'F4', 'E2', 'E1', 'M1', 'M2'], g = P.lieu === 'salle' ? P.n : P.lieu === 'maison' ? 0 : Math.min(P.n - 1, P.salle);
    const inGym = new Set([...list].sort((a, b) => rank.indexOf(a) - rank.indexOf(b)).slice(0, g));
    Object.keys(TYPES).forEach(id => {
      const turn = { F1: 0, F2: 1, F3: 1, F4: 0, E1: 0, E2: 1 }[id] || 0, T = TYPES[id];
      SESSIONS[id] = { n: T.n, p: T.p, at: 'salle', alt: id + 'h', items: compose(id, 'salle', turn) };
      SESSIONS[id + 'h'] = { n: T.n, p: T.p, at: 'maison', alt: id, items: compose(id, 'maison', turn) };
    });
    order = list.map(id => inGym.has(id) ? id : id + 'h');
    return order.slice();
  }

  /* Exercices remplacés par l’utilisateur : { séance: { exercice d’origine: remplaçant } }, fourni par app.js */
  let subs = () => ({}), doses = () => ({});
  const use = (f, g) => { subs = f; doses = g; };
  /* Séries, répétitions ou durée choisies par l’utilisateur : { séance: { exercice d’origine: { sets, sec | reps } } }. « plan » garde ce qui était prévu. */
  const tune = (id, key, o) => {
    const c = (doses()[id] || {})[key]; if (!c || !(o.sec ? c.sec : c.reps)) return o;
    return { ...o, sets: c.sets, ...(o.sec ? { sec: c.sec } : { reps: c.reps }), rest: Math.max(o.rest, c.sets > 1 && o.kind !== 'prep' ? 15 : 0), plan: { sets: o.sets, sec: o.sec, reps: o.reps } };
  };
  const change = (id, o) => { const n = (subs()[id] || {})[o.ex]; return n && can(n, SESSIONS[id].at) ? { ...o, ex: n, from: o.ex, side: !!EX[n].u } : o; };
  /* key : l’exercice d’origine, suivi de .2 s’il revient une deuxième fois dans la séance */
  function build(id, week) {
    const n = {};
    return SESSIONS[id].items.map(i => { n[i.ex] = (n[i.ex] || 0) + 1; const key = i.ex + (n[i.ex] > 1 ? '.' + n[i.ex] : ''); return { ...tune(id, key, change(id, resolve(i, week))), key }; });
  }
  const minutes = (id, week) => Math.round(lasts(build(id, week), SESSIONS[id].at));
  /* Répétitions à garder en réserve */
  const reserve = week => PHASES[Math.floor((week - 1) / 4)].rir + (week % 4 === 0 ? 1 : 0) + (soft() || P.age < 18 ? 1 : 0) - (P.niveau === 'regulier' && week > 8 ? 1 : 0);
  make(DEF);
  return { PHASES, SESSIONS, DEF, GYM, NEED, make, can, build, minutes, time, use, reserve, soft, order: () => order.slice() };
})();
if (typeof module !== 'undefined') module.exports = PLAN;
