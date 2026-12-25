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
    fmob: { sets: [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]], sec: [[50, 50, 50, 50], [50, 50, 50, 50], [50, 50, 50, 50]], rest: [10, 10, 10] }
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
  const change = (id, o) => { const n = (subs()[id] || {})[o.ex]; return n ? { ...o, ex: n, from: o.ex, side: !!EX[n].u } : o; };
  /* Séance détaillée pour une semaine donnée (1 à 12) */
  function build(id, week) {
    const f = Math.floor((week - 1) / 4), d = (week - 1) % 4;
    return SESSIONS[id].items.map(i => {
      if (!i.rule) return tune(id, i.ex, change(id, { ...i, side: !!i.side, kind: 'prep' }));
      const r = RULES[i.rule];
      const o = { ex: i.ex, side: !!i.side, kind: i.rule, fin: i.fin, sets: r.sets[f][d], rest: r.rest[f] };
      if (r.sec) o.sec = r.sec[f][d]; else o.reps = Array.isArray(r.reps[f]) ? r.reps[f][d] : r.reps[f];
      return tune(id, i.ex, change(id, o));
    });
  }
  /* Temps donné pour une série, en secondes : 3 s par répétition (le swing est plus vif), plus 4 s pour se placer ; le double si chaque côté travaille */
  const time = i => i.sec || Math.ceil((i.reps * (i.ex === 'swing' ? 2 : 3) + 4) / 5) * 5 * (i.side ? 2 : 1);
  /* Durée estimée en minutes : temps des séries, 40 s d’installation par exercice en salle, 15 s à la maison et dans le finisher */
  const mins = (id, L) => Math.round(L.reduce((s, i) => s + (SESSIONS[id].at === 'salle' && !i.fin ? 40 : 15) + i.sets * (i.sec ? i.sec * (i.side ? 2 : 1) : time(i)) + (i.sets - 1) * i.rest, 0) / 60);
  const minutes = (id, week) => mins(id, build(id, week));
  const finisher = (id, week) => mins(id, build(id, week).filter(i => i.fin));
  return { PHASES, SESSIONS, WEEKS, build, minutes, finisher, time, use };
})();
if (typeof module !== 'undefined') module.exports = PLAN;
