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
    genou: ['corde', 'squatbas', 'squat', 'goblet', 'fente', 'fentelibre', 'climber', 'genoux', 'ouverture', 'hanche', 'enfant', 'cheville', 'presse', 'pompesg', 'burpee', 'jack'],
    epaule: ['epaules', 'presskb', 'lateral', 'bandlat', 'bandtri', 'incline', 'pompes', 'dips', 'chien', 'passage', 'lateralp', 'climber', 'thorax', 'superman', 'swing', 'corde', 'burpee', 'jack'],
    dos: ['rdl', 'rdlkb', 'swing', 'rowkb', 'rameur', 'corde', 'superman', 'chien', 'fermier', 'climber', 'presse', 'burpee', 'jack'],
    poignet: ['pompes', 'pompesg', 'climber', 'chien', 'dips', 'birddog', 'chat', 'thorax', 'ouverture', 'couche', 'incline', 'presskb', 'swing', 'burpee'],
    /* Avis médical attendu, grossesse comprise : rien à plat ventre */
    avis: ['superman'],
    impact: ['corde', 'climber', 'swing', 'burpee', 'jack']
  };
  /* Douleur du jour, en plus des zones fragiles du profil. Liste volontairement large. */
  const PAIN = {
    epaule: { n: 'Épaule', g: ['epaules', 'pectoraux', 'triceps', 'dos'], x: ['planche', 'lateralp', 'climber', 'burpee', 'chien', 'passage', 'jack', 'thorax', 'birddog', 'superman', 'swing', 'corde', 'fermier', 'rameur', 'tapis', 'curl', 'bandcurl', 'chat'] },
    coude: { n: 'Coude', g: ['biceps', 'triceps', 'pectoraux', 'epaules'], x: ['planche', 'lateralp', 'climber', 'burpee', 'chien', 'swing', 'corde', 'fermier', 'rameur', 'tapis', 'rdl', 'rdlkb', 'goblet', 'thorax'] },
    poignet: { n: 'Poignet', g: ['pectoraux', 'biceps', 'triceps'], x: ['climber', 'burpee', 'chien', 'birddog', 'chat', 'thorax', 'swing', 'corde', 'fermier', 'rameur', 'tapis', 'planche', 'lateralp', 'ouverture', 'epaules', 'presskb', 'lateral', 'goblet', 'rdl', 'rdlkb', 'fente'] },
    dos: { n: 'Dos', g: ['dos', 'ischios'], x: ['goblet', 'swing', 'burpee', 'corde', 'jack', 'genoux', 'climber', 'fermier', 'hipthrust', 'presse', 'epaules', 'presskb', 'squat', 'fente', 'fentelibre', 'pompes', 'pompesg', 'planche', 'lateralp', 'thorax', 'rameur', 'tapis'] },
    hanche: { n: 'Hanche', g: ['cuisses', 'fessiers', 'ischios', 'hanches'], x: ['corde', 'genoux', 'climber', 'burpee', 'jack', 'velo', 'rameur', 'tapis', 'squatbas', 'enfant', 'fermier', 'marche', 'deadbug', 'birddog'] },
    genou: { n: 'Genou', g: ['cuisses'], x: ['corde', 'genoux', 'burpee', 'jack', 'swing', 'velo', 'rameur', 'tapis', 'climber', 'squatbas', 'enfant', 'legcurl', 'hipthrust', 'pont', 'birddog', 'chat', 'thorax', 'hanche', 'ouverture', 'pompesg', 'fermier', 'cheville', 'marche'] },
    cheville: { n: 'Cheville', g: ['cuisses', 'mollets'], x: ['corde', 'jack', 'genoux', 'burpee', 'climber', 'swing', 'squatbas', 'cheville', 'chien', 'fermier', 'rameur', 'tapis', 'velo', 'marche', 'enfant'] }
  };
  const sore = (l, ex) => l.some(p => PAIN[p].x.includes(ex) || PAIN[p].g.some(g => EX[ex].g.includes(g)));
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
  const pace = i => i.round ? 60 + i.sets * i.sec + (i.sets - i.tours) * i.rest + (i.tours - 1) * i.pause : 60 + i.sets * i.sec + (i.sets - 1) * i.rest;
  const lasts = (items, where) => items.reduce((s, i) => s + (i.moves ? pace(i) : (where === 'salle' ? 40 : 15) + i.sets * (i.sec ? i.sec * (i.side ? 2 : 1) : time(i)) + (i.sets - 1) * i.rest), 0) / 60;
  const ruleOf = (ex, slot, where) => {
    if (['souffle', 'souffle2'].includes(slot)) return EX[ex].k === 'r' ? 'home' : 'inter';
    if (ex === 'fermier') return 'walk'; if (ex === 'swing') return 'swing';
    if (EX[ex].k === 't') return 'core';
    return where !== 'salle' ? 'home' : EX[ex].w && ['squat', 'charniere', 'pousser', 'tirer', 'epaules'].includes(slot) ? 'main' : 'acc';
  };
  /* plus : séries ajoutées ou retirées pour tenir la durée choisie */
  const more = (o, plus) => plus ? { ...o, sets: Math.max(Math.min(2, o.sets), o.sets + plus) } : o;
  const block = i => i.circ ? { ...i.circ, ex: i.moves[0], moves: i.moves, bloc: 1, round: i.moves.length, sets: i.circ.tours * i.moves.length, kind: 'tabata', side: false } : { ...TABATA[i.lvl], ex: i.moves[0], moves: i.moves, bloc: i.bloc, lvl: i.lvl, kind: 'tabata', side: false };
  const resolve = (i, week) => i.moves ? block(i) : i.rule ? { ex: i.ex, side: !!EX[i.ex].u, kind: i.rule, ...more(dosage(i.rule, week), i.plus) } : { rest: WAIT, sets: 1, ...i, side: !!EX[i.ex].u, kind: 'prep' };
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

  /* ——— Séances conseillées ou choisies, à côté du programme ———
     Elles passent par les mêmes règles que lui : âge, niveau, matériel, zones fragiles.
     L’identifiant contient la liste des exercices : l’historique reste juste même si le profil change. */
  const TABATA = {
    facile: { n: 'Facile', sec: 15, rest: 20, sets: 6 }, moyen: { n: 'Moyen', sec: 20, rest: 15, sets: 8 }, difficile: { n: 'Difficile', sec: 20, rest: 10, sets: 8 }
  };
  const FOCUS = { force: 'Force', pectoraux: 'Poitrine', dos: 'Dos', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', jambes: 'Jambes', fessiers: 'Fessiers', cardio: 'Cardio', tabata: 'Tabata', abdos: 'Abdos', mobilite: 'Mobilité' };
  const SLOTS = {
    force: ['squat', 'tirer', 'pousser', 'charniere', 'epaules', 'jambe', 'gainage'], jambes: ['squat', 'jambe', 'charniere', 'jambe'], fessiers: ['fessiers', 'charniere', 'fessiers'], dos: ['tirer', 'tirer', 'posture', 'tirer'], epaules: ['epaules', 'epaules', 'posture'],
    pectoraux: ['pousser', 'pousser', 'pousser'], biceps: ['biceps', 'tirer', 'biceps'], triceps: ['triceps', 'triceps', 'pousser'], cardio: ['souffle', 'souffle2', 'souffle', 'souffle2'], abdos: ['gainage', 'flancs', 'gainage', 'flancs'], mobilite: ['mob', 'mob', 'mob', 'mob', 'mob', 'mob', 'mob', 'mob']
  };
  const MOBS = ['chat', 'hanche', 'thorax', 'squatbas', 'chien', 'ouverture', 'cheville', 'passage', 'pont', 'birddog'];
  const DUOS = [['squat', 'pompesg'], ['genoux', 'pont'], ['squat', 'climber'], ['pompes', 'genoux'], ['jack', 'squat'], ['superman', 'deadbug'], ['swing', 'genoux'], ['burpee', 'climber'], ['jack', 'pont'], ['fentelibre', 'planche'], ['pont', 'deadbug'], ['birddog', 'pont']];
  const HARD = ['burpee', 'climber', 'swing', 'pompes'];
  const freeName = f => { const n = f.map((k, i) => i ? FOCUS[k].toLowerCase().replace('tabata', 'Tabata') : FOCUS[k]); return n.length > 1 ? n.slice(0, -1).join(', ') + ' et ' + n.at(-1) : n[0]; };
  /* Temps minimum pour que chaque thème ait sa place */
  const least = n => n > 3 ? 45 : n > 2 ? 30 : 15;
  /* Un exercice s’écrit : nom~règle~séries en plus, nom~s~secondes, nom~x~répétitions, tab~niveau~mouvements ou circ~effort~repos~tours~pause~mouvements */
  const word = i => i.circ ? ['circ', i.circ.sec, i.circ.rest, i.circ.tours, i.circ.pause, ...i.moves].join('~') : i.moves ? ['tab', i.lvl, ...i.moves].join('~') : i.rule ? [i.ex, i.rule, ...(i.plus ? [i.plus < 0 ? 'm' + -i.plus : i.plus] : [])].join('~') : i.sec ? [i.ex, 's', i.sec].join('~') : [i.ex, 'x', i.reps].join('~');
  function unword(t, tab) {
    const a = t.split('~'), all = l => l.length && l.length < 11 && l.every(e => Object.hasOwn(EX, e)), n = v => /^\d{1,4}$/.test(v) ? +v : NaN;
    if (a[0] === 'circ') { const [sec, rest, tours, pause] = a.slice(1, 5).map(n), moves = a.slice(5); return all(moves) && sec > 0 && rest >= 0 && tours > 0 && tours < 21 && pause >= 0 ? { ex: moves[0], moves, circ: { sec, rest, tours, pause } } : null; }
    if (a[0] === 'tab') { const moves = a.slice(2); return Object.hasOwn(TABATA, a[1]) && all(moves) ? { ex: moves[0], moves, lvl: a[1], bloc: tab + 1 } : null; }
    if (!Object.hasOwn(EX, a[0])) return null;
    if (a[1] === 's' && n(a[2]) > 0) return { ex: a[0], sec: n(a[2]) }; if (a[1] === 'x' && n(a[2]) > 0) return { ex: a[0], reps: n(a[2]) };
    return Object.hasOwn(RULES, a[1]) ? { ex: a[0], rule: a[1], ...(/^m?\d$/.test(a[2] || '') ? { plus: a[2][0] === 'm' ? -a[2][1] : +a[2] } : {}) } : null;
  }
  /* Recrée une séance à partir de son identifiant */
  function revive(id) {
    if (typeof id !== 'string') return false; if (Object.hasOwn(SESSIONS, id)) return true;
    const [k, at, f, soft9, ...w] = id.split('.'), F = (f || '').split('+'); if (k !== 'L' || !['salle', 'maison'].includes(at) || !['n', 'leger'].includes(soft9) || !w.length || F.some(x => !Object.hasOwn(FOCUS, x))) return false;
    const items = []; for (const t of w) { const i = unword(t, items.filter(x => x.moves).length); if (!i) return false; items.push(i); }
    SESSIONS[id] = { n: items.some(i => i.circ) ? 'Circuit Tabata' : F.length === 1 && F[0] === 'force' ? 'Corps entier' : freeName(F), p: 'force', at, items, free: { at, f: F, tired: soft9 === 'leger' } };
    return id;
  }
  const idOf = (at, f, tired, items) => ['L', at, Object.keys(FOCUS).filter(x => f.includes(x)).join('+'), tired ? 'leger' : 'n', ...items.map(word)].join('.');
  /* Compose une séance pour ces thèmes. Rend son identifiant, ou rien s’il n’y a pas assez d’exercices possibles. */
  function propose({ f, at, min, lvl = 'facile', v = 0, tired = false, pain = [], own = false }) {
    const old = P; P = { ...P, duree: min };
    try {
      const ok = e => can(e, at) && !sore(pain, e), used = new Set(), items = [], themes = f.filter(x => x !== 'tabata'), calm = themes.length === f.length && themes.every(x => x === 'mobilite');
      const pick = (slot, turn = 0) => { let l = (slot === 'mob' ? MOBS : PICK[slot][at]).filter(e => ok(e) && !used.has(e)); if (slot === 'pousser' && P.pompes < 5) l = l.filter(e => e !== 'pompes' || !l.includes('pompesg')); return l.length ? l[turn % l.length] : null; };
      if (!calm) {
        const hot = pick('chauffe'); if (hot) { items.push(EX[hot].k === 'r' ? { ex: hot, reps: 12 } : { ex: hot, sec: Math.round(Math.max(60, (at === 'salle' ? 300 : 120) * Math.min(1, min / (at === 'salle' ? 45 : 30))) / 30) * 30 }); if (!f.includes('cardio')) used.add(hot); }
        const m = min >= 20 && pick('m2'); if (m) { used.add(m); items.push({ ex: m, ...(EX[m].k === 'r' ? { reps: 10 } : { sec: EX[m].u ? 30 : 40 }) }); }
      }
      const c = min >= 20 || calm ? pick('calme') : null, end = c ? [{ ex: c, sec: EX[c].u ? 40 : 60 }] : []; if (c) used.add(c);
      const base = items.length, room = i => longest([...items, i, ...end], at) <= min + 2;
      if (f.includes('tabata')) {
        const hard = lvl === 'facile' ? DUOS.filter(d => !d.some(e => HARD.includes(e))) : lvl === 'difficile' ? [...DUOS].sort((a, b) => b.filter(e => HARD.includes(e)).length - a.filter(e => HARD.includes(e)).length) : DUOS, l = hard.filter(d => d.every(e => ok(e)));
        let k = 0; for (let n = 0; n < l.length && k < (themes.length ? 1 : lvl === 'facile' ? 3 : 4); n++) { const d = l[(n + v) % l.length], i = { ex: d[0], moves: d, lvl, bloc: k + 1 }; if (d.some(e => used.has(e)) || k && !room(i)) continue; d.forEach(e => used.add(e)); items.push(i); k++; }
        if (!k) return '';
      }
      const got = items.length, max = tired ? 4 : 8;
      const add = slot => { const ex = pick(slot, v); if (!ex) return; const i = { ex, rule: slot === 'mob' ? EX[ex].k.includes('t') ? 'mob' : 'mobr' : ruleOf(ex, slot, at) }; if (items.length - got >= Math.max(2, themes.length) && !room(i)) return; if (items.length - got >= max) return; used.add(ex); items.push(i); };
      for (let n = 0; n < 8; n++) for (const t of themes) if (SLOTS[t][n]) add(SLOTS[t][n]);
      /* Peu d’exercices possibles : du gainage et un peu de souffle complètent la séance proposée */
      if (!own && themes.length && !calm) for (const s of ['gainage', 'flancs', ...(f.includes('cardio') ? [] : ['souffle'])]) add(s);
      const work = items.slice(base).flatMap(i => i.moves || i.ex), has = t => work.some(e => (['biceps', 'triceps', 'fessiers'].includes(t) ? EX[e].g : [EX[e].g[0]]).some(g => ZONE[t].includes(g)));
      if (work.length < 2 || themes.some(t => ZONE[t] && !has(t))) return '';
      /* Le poids du corps ne rallonge pas une séance : pas de marche ajoutée ici, l’app affiche la vraie durée */
      const L = items.filter(i => i.rule), t = () => longest([...items, ...end], at), top = P.niveau === 'debutant' || soft() ? 1 : 2;
      for (let k = 0; k < 2 * L.length && t() > min + 2; k++) { const i = L[L.length - 1 - k % L.length]; i.plus = (i.plus || 0) - 1; }
      while (t() > min + 3 && L.length > 2) { const i = L.pop(); items.splice(items.indexOf(i), 1); }
      if (!tired) for (let k = 0; k < top * L.length && t() < min * .85; k++) { const i = L[k % L.length]; i.plus = (i.plus || 0) + 1; if (t() > min + 2) i.plus--; }
      if (tired) for (const i of L) i.plus = (i.plus || 0) - 1;
      const id = idOf(at, f, tired, [...items, ...end]);
      return revive(id) ? id : '';
    } finally { P = old; }
  }
  const ZONE = { jambes: ['cuisses', 'ischios'], fessiers: ['fessiers'], dos: ['dos'], epaules: ['epaules'], pectoraux: ['pectoraux'], biceps: ['biceps'], triceps: ['triceps'], abdos: ['abdos'], cardio: ['souffle'] };
  function circuit(c, at) {
    const hot = ['genoux', 'marche'].find(e => !c.moves.includes(e) && !banned().has(e)), items = [...(c.warm && hot ? [{ ex: hot, sec: 120 }] : []), { ex: c.moves[0], moves: c.moves, circ: { sec: c.sec, rest: c.rest, tours: c.tours, pause: c.pause } }], id = idOf(at, ['tabata'], false, items);
    return revive(id) ? id : '';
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
    return SESSIONS[id].items.map(i => { n[i.ex] = (n[i.ex] || 0) + 1; const key = i.ex + (n[i.ex] > 1 ? '.' + n[i.ex] : ''); if (i.moves) return { ...block(i), key }; return { ...tune(id, key, change(id, resolve(i, week))), key }; });
  }
  const minutes = (id, week) => Math.round(lasts(build(id, week), SESSIONS[id].at));
  /* Répétitions à garder en réserve */
  const reserve = week => PHASES[Math.floor((week - 1) / 4)].rir + (week % 4 === 0 ? 1 : 0) + (soft() || P.age < 18 ? 1 : 0) - (P.niveau === 'regulier' && week > 8 ? 1 : 0);
  make(DEF);
  return { PHASES, SESSIONS, DEF, GYM, NEED, make, can, build, minutes, time, use, reserve, soft, TABATA, FOCUS, PAIN, propose, circuit, revive, least, okay: e => !banned().has(e), order: () => order.slice() };
})();
if (typeof module !== 'undefined') module.exports = PLAN;
