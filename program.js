/* Programme de 12 semaines : 3 blocs de 4 semaines, la 4e de chaque bloc est plus légère.
   Chaque séance = échauffement, travail, finisher (abdos, gainage, mobilité), en version salle et en version maison. */
const PLAN = (() => {
  const PHASES = [
    { n: 'Reprise', s: 'Semaines 1 à 4', t: 'Réapprendre les gestes et habituer les articulations.', rir: 3 },
    { n: 'Construction', s: 'Semaines 5 à 8', t: 'Plus de séries : c’est ici que le muscle se construit.', rir: 2 },
    { n: 'Intensité', s: 'Semaines 9 à 12', t: 'Plus lourd, moins de répétitions, plus de souffle.', rir: 1 }
  ];
  /* Au moins 3 séries sur tout le travail et le gainage. Chaque règle donne séries, répétitions ou secondes, et repos selon la semaine. */
  const RULES = {
    main: { sets: [[3, 3, 3, 3], [3, 4, 4, 3], [4, 4, 4, 3]], reps: [12, 10, 8], rest: [75, 90, 105] },
    acc: { sets: [[3, 3, 3, 3], [3, 3, 3, 3], [3, 3, 3, 3]], reps: [15, 12, 12], rest: [60, 60, 60] },
    home: { sets: [[3, 3, 3, 3], [3, 3, 3, 3], [3, 3, 3, 3]], reps: [[8, 10, 12, 8], [10, 12, 12, 8], [12, 15, 15, 10]], rest: [40, 35, 30] },
    swing: { sets: [[3, 4, 4, 3], [4, 5, 5, 3], [5, 5, 5, 3]], reps: [12, 15, 20], rest: [45, 40, 35] },
    rope: { sets: [[10, 12, 12, 10], [12, 12, 12, 10], [12, 12, 12, 10]], sec: [[20, 20, 25, 20], [30, 35, 40, 25], [40, 40, 45, 30]], rest: [30, 25, 20] },
    inter: { sets: [[4, 5, 6, 4], [5, 6, 6, 4], [6, 6, 6, 4]], sec: [[30, 30, 30, 30], [30, 30, 30, 30], [40, 40, 40, 30]], rest: [60, 50, 40] },
    walk: { sets: [[3, 3, 3, 3], [3, 3, 3, 3], [3, 3, 3, 3]], sec: [[30, 30, 30, 30], [30, 35, 40, 30], [40, 40, 45, 30]], rest: [60, 60, 60] },
    /* Finisher : gainage et abdos en 3 séries courtes, puis mobilité tenue */
    fcore: { sets: [[3, 3, 3, 3], [3, 3, 3, 3], [3, 3, 3, 3]], sec: [[20, 25, 30, 20], [30, 30, 35, 25], [35, 40, 40, 30]], rest: [20, 15, 15] },
    fmob: { sets: [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]], sec: [[50, 50, 50, 50], [50, 50, 50, 50], [50, 50, 50, 50]], rest: [10, 10, 10] },
    /* Mobilité travaillée pour elle-même, dans les séances au choix */
    mob: { sets: [[2, 2, 2, 2], [2, 2, 2, 2], [2, 2, 2, 2]], sec: [[45, 45, 45, 45], [45, 45, 45, 45], [45, 45, 45, 45]], rest: [10, 10, 10] },
    /* Dehors, au poids du corps : peu de répétitions propres et un vrai repos. Calé sur 5 à 10 tractions au maximum. */
    barre: { sets: [[3, 3, 3, 3], [3, 3, 3, 3], [3, 3, 3, 3]], reps: [4, 5, 6], rest: [120, 120, 120] },
    appui: { sets: [[3, 3, 3, 3], [3, 3, 3, 3], [3, 3, 3, 3]], reps: [6, 8, 10], rest: [90, 90, 90] },
    tenir: { sets: [[3, 3, 3, 3], [3, 3, 3, 3], [3, 3, 3, 3]], sec: [[20, 20, 25, 20], [25, 30, 30, 20], [30, 35, 40, 25]], rest: [60, 60, 60] }
  };
  /* Tabata : tours courts et intenses. Plus le niveau monte, plus le repos raccourcit. max : nombre de blocs dans une séance. */
  const TABATA = {
    facile: { n: 'Facile', sec: 15, rest: 20, sets: 6, max: 3, t: 'Pour découvrir, ou les jours sans énergie.' },
    moyen: { n: 'Moyen', sec: 20, rest: 15, sets: 8, max: 4, t: 'Ça monte, mais tu gardes un geste propre.' },
    difficile: { n: 'Difficile', sec: 20, rest: 10, sets: 8, max: 4, t: 'Le vrai Tabata : à fond à chaque tour.' }
  };
  const G = (ex, rule, side) => ({ ex, rule, side });
  const T = (ex, sec, side, sets = 1) => ({ ex, sec, side, sets, rest: 5 });
  const R = (ex, reps, side, sets = 1) => ({ ex, reps, side, sets, rest: 15 });

  /* Sans matériel : le même finisher se fait à la salle ou à la maison */
  const FINISH = {
    A: [G('planche', 'fcore'), G('deadbug', 'fcore'), G('hanche', 'fmob', 1), G('cheville', 'fmob', 1), G('squatbas', 'fmob'), G('enfant', 'fmob')],
    M1: [G('lateralp', 'fcore', 1), G('birddog', 'fcore'), G('chat', 'fmob'), G('thorax', 'fmob', 1), G('squatbas', 'fmob'), G('enfant', 'fmob')],
    B: [G('climber', 'fcore'), G('planche', 'fcore'), G('ouverture', 'fmob', 1), G('chien', 'fmob'), G('thorax', 'fmob', 1), G('enfant', 'fmob')],
    M2: [G('deadbug', 'fcore'), G('birddog', 'fcore'), G('thorax', 'fmob', 1), G('hanche', 'fmob', 1), G('squatbas', 'fmob'), G('enfant', 'fmob')],
    C: [G('lateralp', 'fcore', 1), G('climber', 'fcore'), G('squatbas', 'fmob'), G('hanche', 'fmob', 1), G('chien', 'fmob'), G('enfant', 'fmob')],
    M3: [G('planche', 'fcore'), G('birddog', 'fcore'), G('ouverture', 'fmob', 1), G('chien', 'fmob'), G('hanche', 'fmob', 1), G('enfant', 'fmob')]
  };

  const SESSIONS = {
    A: { n: 'Jambes et poussée', at: 'salle', p: 'force', alt: 'HA', items: [T('velo', 300), G('goblet', 'main'), G('couche', 'main'), G('rowing', 'main'), G('legcurl', 'acc'), G('lateral', 'acc')] },
    B: { n: 'Dos et épaules', at: 'salle', p: 'force', alt: 'HB', items: [T('rameur', 300), G('rdl', 'main'), G('tirage', 'main'), G('epaules', 'main'), G('fente', 'acc', 1), G('facepull', 'acc'), G('curl', 'acc')] },
    C: { n: 'Corps entier et souffle', at: 'salle', p: 'force', alt: 'HC', items: [T('velo', 300), G('presse', 'main'), G('incline', 'main'), G('rowhalt', 'acc', 1), G('hipthrust', 'acc'), G('triceps', 'acc'), G('fermier', 'walk'), G('rameur', 'inter')] },
    M1: { n: 'Cardio et gainage', at: 'maison', p: 'endurance', alt: 'G1', items: [G('corde', 'rope'), G('apart', 'home')] },
    M2: { n: 'Bras et mobilité', at: 'maison', p: 'force', alt: 'G2', items: [T('corde', 90, 0, 2), G('bandcurl', 'home'), G('bandtri', 'home'), G('bandlat', 'home')] },
    M3: { n: 'Kettlebell', at: 'maison', p: 'endurance', alt: 'G3', items: [T('corde', 90, 0, 2), G('swing', 'swing'), G('goblet', 'home'), G('pompes', 'home'), G('rowkb', 'home', 1), G('pont', 'home')] },
    HA: { n: 'Jambes et poussée', at: 'maison', p: 'force', sub: 1, items: [T('corde', 90, 0, 2), G('goblet', 'home'), G('pompes', 'home'), G('bandrow', 'home'), G('rdlkb', 'home'), G('bandlat', 'home')] },
    HB: { n: 'Dos et épaules', at: 'maison', p: 'force', sub: 1, items: [T('corde', 90, 0, 2), G('rdlkb', 'home'), G('rowkb', 'home', 1), G('presskb', 'home', 1), G('apart', 'home'), G('bandcurl', 'home')] },
    HC: { n: 'Corps entier et souffle', at: 'maison', p: 'force', sub: 1, items: [T('corde', 90, 0, 2), G('swing', 'swing'), G('goblet', 'home'), G('pompes', 'home'), G('bandrow', 'home'), G('bandtri', 'home'), G('pont', 'home')] },
    G1: { n: 'Cardio et gainage', at: 'salle', p: 'endurance', sub: 1, items: [T('velo', 300), G('hipthrust', 'acc'), G('facepull', 'acc'), G('fermier', 'walk'), G('rameur', 'inter')] },
    G2: { n: 'Bras et mobilité', at: 'salle', p: 'force', sub: 1, items: [T('rameur', 300), G('curl', 'acc'), G('triceps', 'acc'), G('lateral', 'acc')] },
    G3: { n: 'Kettlebell', at: 'salle', p: 'endurance', sub: 1, items: [T('velo', 300), G('swing', 'swing'), G('goblet', 'acc'), G('pompes', 'home'), G('rowhalt', 'acc', 1)] }
  };
  for (const id in FINISH) for (const s of [id, SESSIONS[id].alt]) SESSIONS[s].items.push(...FINISH[id].map(i => ({ ...i, fin: 1 })));
  const WEEKS = { 6: ['A', 'M1', 'B', 'M2', 'C', 'M3'], 5: ['A', 'M1', 'B', 'M2', 'C'] };

  /* Exercices remplacés par l’utilisateur : { séance: { exercice d’origine: remplaçant } }, fourni par app.js */
  let subs = () => ({}), doses = () => ({});
  const use = (f, g) => { subs = f; doses = g; };
  /* Séries, répétitions ou durée choisies par l’utilisateur : { séance: { exercice d’origine: { sets, sec | reps } } }. « plan » garde ce qui était prévu. */
  const tune = (id, key, o) => {
    const c = (doses()[id] || {})[key]; if (!c || !(o.sec ? c.sec : c.reps)) return o;
    return { ...o, sets: c.sets, ...(o.sec ? { sec: c.sec } : { reps: c.reps }), rest: Math.max(o.rest, c.sets > 1 && o.kind !== 'prep' ? 15 : 0), plan: { sets: o.sets, sec: o.sec, reps: o.reps } };
  };
  const change = (id, o) => { if (o.moves) return o; const n = (subs()[id] || {})[o.ex]; return n ? { ...o, ex: n, from: o.ex, side: !!EX[n].u } : o; };
  /* Dosage d’un exercice pour une semaine donnée. n : nombre de séries fixé par la séance au choix */
  function resolve(i, week) {
    const f = Math.floor((week - 1) / 4), d = (week - 1) % 4;
    /* Circuit : on enchaîne tous les mouvements, on fait une pause, puis on recommence */
    if (i.circ) { const c = i.circ, n = i.moves.length; return { ex: i.ex, moves: i.moves, bloc: 1, side: false, kind: 'tabata', round: n, tours: c.tours, pause: c.pause, sets: c.tours * n, sec: c.sec, rest: c.rest }; }
    if (i.moves) { const t = TABATA[i.lvl]; return { ex: i.ex, moves: i.moves, bloc: i.bloc, lvl: i.lvl, side: false, kind: 'tabata', sets: t.sets, sec: t.sec, rest: t.rest }; }
    if (!i.rule) return { ...i, side: !!i.side, kind: 'prep' };
    const r = RULES[i.rule], o = { ex: i.ex, side: !!i.side, kind: i.rule, fin: i.fin, sets: i.n || r.sets[f][d], rest: r.rest[f] };
    if (r.sec) o.sec = r.sec[f][d]; else o.reps = Array.isArray(r.reps[f]) ? r.reps[f][d] : r.reps[f];
    return o;
  }
  /* Séance détaillée pour une semaine donnée (1 à 12) */
  const build = (id, week) => SESSIONS[id].items.map(i => { if (i.circ) return resolve(i, week); const o = tune(id, i.ex, change(id, resolve(i, week))); return o.moves ? { ...o, rest: TABATA[o.lvl].rest } : o; });
  /* Temps donné pour une série, en secondes : 3 s par répétition (le swing est plus vif), plus 4 s pour se placer ; le double si chaque côté travaille */
  const time = i => i.sec || Math.ceil((i.reps * (i.ex === 'swing' ? 2 : 3) + 4) / 5) * 5 * (i.side ? 2 : 1);
  /* Durée estimée en minutes : temps des séries, 40 s d’installation par exercice en salle, 15 s à la maison et dans le finisher */
  const span = (at, L) => L.reduce((s, i) => s + (i.moves ? 60 : i.fin ? 15 : at === 'salle' ? 40 : at === 'dehors' ? 30 : 15) + i.sets * (i.sec ? i.sec * (i.side ? 2 : 1) : time(i)) + (i.round ? (i.sets - i.tours) * i.rest + (i.tours - 1) * i.pause : (i.sets - 1) * i.rest), 0) / 60;
  const mins = (id, L) => Math.round(span(SESSIONS[id].at, L));
  const minutes = (id, week) => mins(id, build(id, week));
  const finisher = (id, week) => mins(id, build(id, week).filter(i => i.fin));

  /* ——— Séances au choix ———
     Tout tient dans l’identifiant : L.lieu.thèmes.minutes.finisher.niveau.variante, par exemple L.salle.pectoraux+biceps.45.1.moyen.0
     L’historique peut donc toujours reconstruire la séance. */
  const FOCUS = {
    force: 'Force', pectoraux: 'Poitrine', dos: 'Dos', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', jambes: 'Jambes', fessiers: 'Fessiers',
    cardio: 'Cardio', tabata: 'Tabata', abdos: 'Abdos', mobilite: 'Mobilité'
  };
  const POOL = {
    force: { salle: ['goblet', 'couche', 'rowing', 'rdl', 'epaules', 'tirage', 'hipthrust', 'presse'], maison: ['goblet', 'pompes', 'bandrow', 'rdlkb', 'presskb', 'pont', 'rowkb', 'fente'] },
    pectoraux: { salle: ['couche', 'incline', 'pompes', 'pompesg'], maison: ['pompes', 'pompesg', 'dips'] },
    dos: { salle: ['tirage', 'rowing', 'rowhalt', 'superman'], maison: ['rowkb', 'bandrow', 'superman', 'rdlkb'] },
    epaules: { salle: ['epaules', 'lateral', 'facepull', 'apart'], maison: ['presskb', 'bandlat', 'apart'] },
    biceps: { salle: ['curl', 'bandcurl', 'tirage', 'rowhalt'], maison: ['bandcurl', 'rowkb', 'bandrow'] },
    triceps: { salle: ['triceps', 'dips', 'bandtri', 'pompes'], maison: ['bandtri', 'dips', 'pompes'] },
    jambes: { salle: ['goblet', 'presse', 'legcurl', 'fente', 'rdl'], maison: ['goblet', 'fente', 'rdlkb', 'squat', 'fentelibre'] },
    fessiers: { salle: ['hipthrust', 'rdl', 'fente', 'pont'], maison: ['pont', 'swing', 'rdlkb', 'fente'] },
    cardio: { salle: ['rameur', 'corde', 'swing', 'genoux', 'fermier'], maison: ['corde', 'swing', 'climber', 'burpee', 'squat'] },
    abdos: { salle: ['planche', 'lateralp', 'deadbug', 'climber', 'birddog'] },
    mobilite: { salle: ['chat', 'thorax', 'ouverture', 'hanche', 'squatbas', 'chien', 'cheville'] }
  };
  /* Dehors : ce qui se fait au poids du corps, avec les barres et le banc quand il y en a */
  const OUT = {
    force: ['traction', 'dipsbarres', 'montee', 'tiragebarre', 'pompes', 'squat', 'superman', 'fentelibre'], pectoraux: ['dipsbarres', 'pompes', 'pompesbasses', 'pompeshautes'], dos: ['traction', 'tiragebarre', 'superman', 'suspension'],
    epaules: ['pompesbasses', 'dipsbarres'], biceps: ['traction', 'tiragebarre'], triceps: ['dipsbarres', 'pompes', 'pompeshautes'], jambes: ['montee', 'squat', 'fentelibre'], fessiers: ['montee', 'pont', 'fentelibre'],
    cardio: ['genoux', 'burpee', 'climber', 'squat'], abdos: POOL.abdos.salle, mobilite: POOL.mobilite.salle
  };
  for (const f in OUT) POOL[f].dehors = OUT[f];
  POOL.abdos.maison = POOL.abdos.salle; POOL.mobilite.maison = POOL.mobilite.salle;
  /* Un bloc de Tabata alterne deux mouvements */
  const DUOS = {
    facile: [['squat', 'pompesg'], ['genoux', 'pont'], ['superman', 'deadbug']],
    moyen: [['squat', 'climber'], ['pompes', 'genoux'], ['fentelibre', 'superman'], ['swing', 'pompesg']],
    difficile: [['burpee', 'climber'], ['swing', 'genoux'], ['pompes', 'squat'], ['goblet', 'fentelibre']]
  };
  const DUOS_OUT = { ...DUOS, moyen: [...DUOS.moyen.slice(0, 3), ['jack', 'pompesg']], difficile: [['burpee', 'climber'], ['pompes', 'squat'], ['genoux', 'fentelibre'], ['jack', 'superman']] };
  /* Équipement trouvé sur place */
  const KIT = { h: 'Barre haute', b: 'Barre basse', p: 'Barres parallèles', c: 'Banc ou muret' };
  const HEAVY = ['goblet', 'couche', 'incline', 'rowing', 'tirage', 'epaules', 'rdl', 'presse'], LOADED = ['curl', 'triceps', 'lateral', 'facepull', 'legcurl', 'hipthrust', 'rowhalt', 'fente'];
  const BASE = { main: 3, acc: 3, home: 3, swing: 4, rope: 10, inter: 5, walk: 3, fcore: 3, mob: 2, barre: 3, appui: 3, tenir: 3 };
  const ruleOf = (ex, f, at) => ex === 'traction' ? 'barre' : ['dipsbarres', 'genouxbarre'].includes(ex) ? 'appui' : ex === 'suspension' ? 'tenir' : f === 'mobilite' ? 'mob' : f === 'abdos' ? 'fcore' : ex === 'swing' ? 'swing' : ex === 'fermier' ? 'walk' : f === 'cardio' && EX[ex].k.includes('t') ? (ex === 'corde' ? 'rope' : 'inter') : at === 'salle' && HEAVY.includes(ex) ? 'main' : at === 'salle' && LOADED.includes(ex) ? 'acc' : 'home';
  const turn = (l, n) => l.map((_, i) => l[(i + n) % l.length]);
  const freeId = o => ['L', o.at === 'dehors' && o.kit ? 'dehors-' + o.kit : o.at, Object.keys(FOCUS).filter(f => o.f.includes(f)).join('+'), o.min, o.fin ? 1 : 0, o.lvl, o.v, ...(o.tired ? ['leger'] : []), ...(o.pain?.length ? ['sans+' + Object.keys(PAIN).filter(p => o.pain.includes(p)).join('+')] : [])].join('.');
  /* Zones douloureuses : muscles et exercices à écarter. Liste volontairement large. */
  const PAIN = {
    epaule: { n: 'Épaule', g: ['epaules', 'pectoraux', 'triceps', 'dos'], x: ['planche', 'lateralp', 'climber', 'burpee', 'chien', 'passage', 'jack', 'thorax', 'birddog', 'superman', 'swing', 'corde', 'fermier', 'rameur', 'curl', 'bandcurl', 'chat', 'genouxbarre'] },
    coude: { n: 'Coude', g: ['biceps', 'triceps', 'pectoraux', 'epaules'], x: ['planche', 'lateralp', 'climber', 'burpee', 'chien', 'swing', 'corde', 'fermier', 'rameur', 'rdl', 'rdlkb', 'goblet', 'thorax', 'genouxbarre', 'suspension'] },
    poignet: { n: 'Poignet', g: ['pectoraux', 'biceps', 'triceps'], x: ['climber', 'burpee', 'chien', 'birddog', 'chat', 'thorax', 'swing', 'corde', 'fermier', 'rameur', 'planche', 'lateralp', 'ouverture', 'epaules', 'presskb', 'lateral', 'goblet', 'rdl', 'rdlkb', 'fente', 'genouxbarre', 'suspension'] },
    dos: { n: 'Dos', g: ['dos', 'ischios'], x: ['goblet', 'swing', 'burpee', 'corde', 'jack', 'genoux', 'climber', 'fermier', 'hipthrust', 'presse', 'epaules', 'presskb', 'squat', 'fente', 'fentelibre', 'pompes', 'pompesg', 'planche', 'lateralp', 'thorax', 'rameur', 'montee', 'dipsbarres', 'pompeshautes', 'pompesbasses', 'genouxbarre'] },
    hanche: { n: 'Hanche', g: ['cuisses', 'fessiers', 'ischios', 'hanches'], x: ['corde', 'genoux', 'climber', 'burpee', 'jack', 'velo', 'rameur', 'squatbas', 'enfant', 'fermier', 'marche', 'deadbug', 'birddog'] },
    genou: { n: 'Genou', g: ['cuisses'], x: ['corde', 'genoux', 'burpee', 'jack', 'swing', 'velo', 'rameur', 'climber', 'squatbas', 'enfant', 'legcurl', 'hipthrust', 'pont', 'birddog', 'chat', 'thorax', 'hanche', 'ouverture', 'pompesg', 'fermier', 'cheville', 'marche'] },
    cheville: { n: 'Cheville', g: ['cuisses', 'mollets'], x: ['corde', 'jack', 'genoux', 'burpee', 'climber', 'swing', 'squatbas', 'cheville', 'chien', 'fermier', 'rameur', 'velo', 'marche', 'enfant'] }
  };
  const sore = (pain, ex) => pain.some(p => PAIN[p].x.includes(ex) || PAIN[p].g.some(g => EX[ex].g.includes(g)));
  function freeName(f) {
    const n = f.map((k, i) => i ? FOCUS[k].toLowerCase().replace('tabata', 'Tabata') : FOCUS[k]);
    return n.length > 1 ? n.slice(0, -1).join(', ') + ' et ' + n.at(-1) : n[0];
  }
  /* Temps minimum pour que chaque thème ait sa place */
  /* Circuit au choix : T.lieu.mouvements.effort.repos.tours.pause.échauffement.finisher */
  const circId = (c, at) => ['T', at, c.moves.join('+'), c.sec, c.rest, c.tours, c.pause, c.warm ? 1 : 0, c.fin ? 1 : 0].join('.');
  function reviveCirc(id) {
    const m = /^T\.(salle|maison|dehors)\.([a-z+]+)\.(\d{1,2})\.(\d{1,2})\.(\d{1,2})\.(\d{1,3})\.([01])\.([01])$/.exec(id); if (!m) return false;
    const moves = m[2].split('+'), n = m.slice(3, 7).map(Number); if (moves.length < 2 || moves.length > 10 || moves.some(e => !Object.hasOwn(EX, e)) || new Set(moves).size !== moves.length || n[0] < 5 || n[2] < 1) return false;
    const free = l => l.filter(e => !moves.includes(e)), F = (ex, rule, k) => ({ ex, rule, fin: 1, n: k, side: EX[ex].u ? 1 : 0 });
    const warm = m[7] === '1' ? [T(free(m[1] === 'dehors' ? ['genoux', 'jack', 'marche'] : ['genoux', 'corde', 'marche'])[0], 60, 0, 2)] : [], end = m[8] === '1' ? [...free(['planche', 'deadbug', 'birddog']).slice(0, 2).map(e => F(e, 'fcore', 3)), F('hanche', 'fmob', 1), F('thorax', 'fmob', 1), F('enfant', 'fmob', 1)] : [];
    SESSIONS[id] = { n: 'Circuit Tabata', at: m[1], p: 'endurance', free: { at: m[1], f: ['tabata'] }, items: [...warm, { ex: moves[0], moves, rule: 'tabata', bloc: 1, circ: { sec: n[0], rest: n[1], tours: n[2], pause: n[3] } }, ...end] };
    return true;
  }
  const least = n => n > 3 ? 45 : n > 2 ? 30 : 20;
  /* Recrée une séance au choix à partir de son identifiant ; faux si l’identifiant n’a pas de sens */
  function revive(id) {
    if (typeof id !== 'string') return false; if (Object.hasOwn(SESSIONS, id)) return true;
    if (id[0] === 'T') return reviveCirc(id);
    const m = /^L\.(salle|maison|dehors(?:-h?b?p?c?)?)\.([a-z+]+)\.(20|30|45|60)\.([01])\.(facile|moyen|difficile)\.(\d{1,2})(\.leger)?(?:\.sans\+([a-z+]+))?$/.exec(id); if (!m) return false;
    const [at, kit = ''] = m[1].split('-'), F = m[2].split('+'), min = +m[3], fin = m[4] === '1', lvl = m[5], v = +m[6];
    if (F.length > 4 || min < least(F.length) || F.some(f => !Object.hasOwn(FOCUS, f)) || new Set(F).size !== F.length) return false;
    const tired = !!m[7], pain = m[8] ? m[8].split('+') : []; if (pain.some(p => !Object.hasOwn(PAIN, p))) return false;
    const ok = ex => !sore(pain, ex) && (at !== 'dehors' || !EX[ex].out || kit.includes(EX[ex].out)), used = new Set(), len = (l, w = 6) => span(at, l.map(i => resolve(i, w)));
    const it = (ex, rule, o) => ({ ex, rule, side: EX[ex].u && !(rule === 'inter') ? 1 : 0, n: tired && BASE[rule] ? Math.max(2, Math.round(BASE[rule] * .7)) : BASE[rule], ...o });
    /* Échauffement : inutile avant de la mobilité seule */
    const calm = F.every(f => f === 'mobilite'), hot = [at === 'salle' ? 'velo' : F.includes('cardio') ? 'genoux' : 'corde', 'marche'].find(ok), warm = [];
    if (!calm && hot) { used.add(hot); warm.push(at === 'salle' ? T(hot, min === 20 ? 180 : 300) : T(hot, min === 20 ? 60 : 90, 0, 2)); }
    /* Dehors, on marche vers le parcours puis on réveille les épaules avant de se suspendre */
    if (!calm && at === 'dehors') { warm.length = 0; used.delete(hot); for (const [ex, sec, n] of [['marche', min === 20 ? 120 : 240, 1], ['jack', 30, min === 20 ? 1 : 2]]) if (ok(ex)) { used.add(ex); warm.push(T(ex, sec, 0, n)); } }
    /* Finisher : abdos et gainage pas déjà au menu, puis mobilité */
    const end = [], tab = [], work = [], core = turn(['planche', 'deadbug', 'lateralp', 'birddog', 'climber'].filter(ok), v), mob = turn(['hanche', 'thorax', 'chien', 'squatbas', 'cheville', 'ouverture', 'chat'].filter(e => ok(e) && (at !== 'dehors' || e !== 'cheville')), v);
    /* Tabata : seul, il remplit la séance ; en combo, un bloc */
    if (F.includes('tabata')) {
      const goal = F.length > 1 ? 1 : TABATA[lvl].max, room = min - (fin ? (min === 20 ? 6 : 11) : 0) + 2;
      for (const d of turn((at === 'dehors' ? DUOS_OUT : DUOS)[lvl], v)) { if (tab.length >= goal || tab.length && len([...warm, ...tab, { ex: d[0], moves: d, lvl }]) > room) break; if (d.some(x => used.has(x) || !ok(x))) continue; d.forEach(x => used.add(x)); tab.push({ ex: d[0], moves: d, lvl, rule: 'tabata', bloc: tab.length + 1 }); }
    }
    const themes = F.filter(f => f !== 'tabata'), keep = themes.includes('abdos') ? 2 : 0;
    if (fin) {
      const goal = min === 20 ? 5 : 10, top = min === 20 ? 7 : 13, free = core.filter(e => !used.has(e)).slice(keep ? 3 : 0), m2 = mob.slice(themes.includes('mobilite') ? 4 : 0), F1 = (ex, rule) => it(ex, rule, { fin: 1, n: rule === 'fcore' ? (tired ? 2 : 3) : 1 }), calmEnd = F1('enfant', 'fmob');
      for (const [ex, r] of [...free.slice(0, min === 20 ? 1 : 2).map(e => [e, 'fcore']), ...m2.map(e => [e, 'fmob'])]) { if (len([...end, calmEnd], 1) >= goal - .4) break; const x = F1(ex, r); if (len([...end, x, calmEnd], 1) <= top) { end.push(x); used.add(ex); } }
      if (ok('enfant')) { end.push(calmEnd); used.add('enfant'); }
    }
    /* Chaque thème à tour de rôle, tant qu’il reste du temps */
    const all = () => [...warm, ...work, ...tab, ...end], from = {};
    for (const f of themes) from[f] = f === 'abdos' || f === 'mobilite' ? POOL[f][at] : turn(POOL[f][at].filter(ok), v);
    if (from.abdos) from.abdos = at === 'dehors' && ok('genouxbarre') ? ['genouxbarre', ...core] : core; if (from.mobilite) from.mobilite = mob;
    for (let go = 1, round = 0; go; round++) {
      go = 0;
      for (const f of themes) {
        const ex = from[f].find(e => !used.has(e)); if (!ex || work.length >= (tired ? 5 : 9)) continue;
        const x = it(ex, ruleOf(ex, f, at), { f }); if (round && len([...all(), x]) > min + 2) continue;
        used.add(ex); work.push(x); go = 1;
      }
    }
    /* Il reste du temps : une série de plus par exercice */
    if (!tired) for (const x of work) if (x.rule !== 'rope' && len(all()) < min - 3) x.n++;
    const rank = f => ({ cardio: 1, abdos: 3, mobilite: 4 })[f] || 0;
    work.sort((a, b) => rank(a.f) - rank(b.f));
    const main = [...work.filter(x => rank(x.f) < 2), ...tab, ...work.filter(x => rank(x.f) > 2)].map(({ f, ...x }) => x);
    if (!main.length) return false;
    SESSIONS[id] = { n: F.length === 1 && F[0] === 'tabata' ? 'Tabata ' + TABATA[lvl].n.toLowerCase() : freeName(F), at, p: 'force', free: { at, kit, f: F, min, fin, lvl, v, tired, pain }, items: [...warm, ...main, ...end] };
    return true;
  }
  return { KIT, PHASES, SESSIONS, WEEKS, FOCUS, TABATA, PAIN, freeId, circId, revive, least, build, minutes, finisher, time, use };
})();
if (typeof module !== 'undefined') module.exports = PLAN;
