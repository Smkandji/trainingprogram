/* Programme de 12 semaines : 3 blocs de 4 semaines, la 4e de chaque bloc est plus légère. */
const PLAN = (() => {
  const PHASES = [
    { n: 'Reprise', s: 'Semaines 1 à 4', t: 'Réapprendre les gestes et habituer les articulations.', rir: 3 },
    { n: 'Construction', s: 'Semaines 5 à 8', t: 'Plus de séries : c’est ici que le muscle se construit.', rir: 2 },
    { n: 'Intensité', s: 'Semaines 9 à 12', t: 'Plus lourd, moins de répétitions, plus de souffle.', rir: 1 }
  ];
  /* Chaque règle donne séries, répétitions ou secondes, et repos selon la semaine. */
  const RULES = {
    main: { sets: [[2, 3, 3, 2], [3, 4, 4, 2], [4, 4, 4, 2]], reps: [12, 10, 8], rest: [75, 90, 105] },
    acc: { sets: [[2, 2, 3, 2], [3, 3, 3, 2], [3, 3, 3, 2]], reps: [15, 12, 12], rest: [60, 60, 60] },
    home: { sets: [[3, 3, 3, 3], [3, 3, 3, 3], [3, 3, 3, 3]], reps: [[8, 10, 12, 8], [10, 12, 12, 8], [12, 15, 15, 10]], rest: [40, 35, 30] },
    swing: { sets: [[3, 4, 4, 3], [4, 5, 5, 3], [5, 5, 5, 3]], reps: [12, 15, 20], rest: [45, 40, 35] },
    core: { sets: [[2, 2, 3, 2], [3, 3, 3, 2], [3, 3, 3, 2]], sec: [[20, 25, 30, 20], [30, 35, 40, 25], [40, 45, 50, 30]], rest: [30, 30, 30] },
    rope: { sets: [[10, 12, 12, 10], [12, 12, 12, 10], [12, 12, 12, 10]], sec: [[20, 20, 25, 20], [30, 35, 40, 25], [40, 40, 45, 30]], rest: [30, 25, 20] },
    inter: { sets: [[4, 5, 6, 4], [5, 6, 6, 4], [6, 6, 6, 4]], sec: [[30, 30, 30, 30], [30, 30, 30, 30], [40, 40, 40, 30]], rest: [60, 50, 40] },
    walk: { sets: [[2, 2, 3, 2], [3, 3, 3, 2], [3, 3, 3, 2]], sec: [[30, 30, 30, 30], [30, 35, 40, 30], [40, 40, 45, 30]], rest: [60, 60, 60] }
  };
  const G = (ex, rule, side) => ({ ex, rule, side });
  const T = (ex, sec, side, sets = 1) => ({ ex, sec, side, sets, rest: 5 });
  const R = (ex, reps, side, sets = 1) => ({ ex, reps, side, sets, rest: 15 });

  const SESSIONS = {
    A: { n: 'Jambes et poussée', at: 'salle', p: 'force', alt: 'HA', items: [T('velo', 300), R('cheville', 8, 1), G('goblet', 'main'), G('couche', 'main'), G('rowing', 'main'), G('legcurl', 'acc'), G('lateral', 'acc'), G('planche', 'core')] },
    B: { n: 'Dos et épaules', at: 'salle', p: 'force', alt: 'HB', items: [T('rameur', 300), R('ouverture', 5, 1), G('rdl', 'main'), G('tirage', 'main'), G('epaules', 'main'), G('fente', 'acc', 1), G('facepull', 'acc'), G('curl', 'acc')] },
    C: { n: 'Corps entier et souffle', at: 'salle', p: 'force', alt: 'HC', items: [T('velo', 300), R('chat', 8), G('presse', 'main'), G('incline', 'main'), G('rowhalt', 'acc', 1), G('hipthrust', 'acc'), G('triceps', 'acc'), G('fermier', 'walk'), G('rameur', 'inter')] },
    M1: { n: 'Corde et gainage', at: 'maison', p: 'endurance', items: [T('cheville', 30, 1), R('passage', 10), G('corde', 'rope'), G('climber', 'core'), G('lateralp', 'core', 1), T('squatbas', 60), T('birddog', 45, 0, 2), T('chien', 60), T('enfant', 90)] },
    M2: { n: 'Mobilité complète', at: 'maison', p: 'mobilite', items: [T('chat', 60, 0, 2), T('thorax', 45, 1, 2), T('ouverture', 45, 1, 2), T('hanche', 45, 1, 2), T('squatbas', 45, 0, 2), T('chien', 60, 0, 2), R('apart', 15, 0, 2), R('passage', 10, 0, 2), T('deadbug', 45, 0, 2), T('enfant', 90)] },
    M3: { n: 'Kettlebell', at: 'maison', p: 'endurance', items: [T('corde', 120), T('squatbas', 40), G('swing', 'swing'), G('goblet', 'home'), G('pompes', 'home'), G('rowkb', 'home', 1), G('pont', 'home'), T('hanche', 45, 1), T('enfant', 60)] },
    HA: { n: 'Jambes et poussée', at: 'maison', p: 'force', sub: 1, items: [T('corde', 120), T('cheville', 30, 1), G('goblet', 'home'), G('pompes', 'home'), G('bandrow', 'home'), G('rdlkb', 'home'), G('bandlat', 'home'), G('planche', 'core'), T('hanche', 40, 1)] },
    HB: { n: 'Dos et épaules', at: 'maison', p: 'force', sub: 1, items: [T('corde', 120), T('ouverture', 30, 1), G('rdlkb', 'home'), G('rowkb', 'home', 1), G('presskb', 'home', 1), G('apart', 'home'), G('bandcurl', 'home'), T('deadbug', 40, 0, 2)] },
    HC: { n: 'Corps entier et souffle', at: 'maison', p: 'force', sub: 1, items: [T('corde', 120), T('chat', 45), G('swing', 'swing'), G('goblet', 'home'), G('pompes', 'home'), G('bandrow', 'home'), G('bandtri', 'home'), G('pont', 'home'), T('chien', 60)] }
  };
  const WEEKS = { 6: ['A', 'M1', 'B', 'M2', 'C', 'M3'], 5: ['A', 'M1', 'B', 'M2', 'C'] };

  /* Exercices remplacés par l’utilisateur : { séance: { exercice d’origine: remplaçant } }, fourni par app.js */
  let subs = () => ({});
  const use = f => { subs = f; };
  const change = (id, o) => { const n = (subs()[id] || {})[o.ex]; return n ? { ...o, ex: n, from: o.ex, side: !!EX[n].u } : o; };
  /* Séance détaillée pour une semaine donnée (1 à 12) */
  function build(id, week) {
    const f = Math.floor((week - 1) / 4), d = (week - 1) % 4;
    return SESSIONS[id].items.map(i => {
      if (!i.rule) return change(id, { ...i, side: !!i.side, kind: 'prep' });
      const r = RULES[i.rule];
      const o = { ex: i.ex, side: !!i.side, kind: i.rule, sets: r.sets[f][d], rest: r.rest[f] };
      if (r.sec) o.sec = r.sec[f][d]; else o.reps = Array.isArray(r.reps[f]) ? r.reps[f][d] : r.reps[f];
      return change(id, o);
    });
  }
  /* Temps donné pour une série, en secondes : 3 s par répétition (le swing est plus vif), plus 4 s pour se placer ; le double si chaque côté travaille */
  const time = i => i.sec || Math.ceil((i.reps * (i.ex === 'swing' ? 2 : 3) + 4) / 5) * 5 * (i.side ? 2 : 1);
  /* Durée estimée en minutes : temps des séries, 40 s d’installation par exercice en salle, 15 s à la maison */
  function minutes(id, week) {
    const setup = SESSIONS[id].at === 'salle' ? 40 : 15;
    return Math.round(build(id, week).reduce((s, i) => s + setup + i.sets * (i.sec ? i.sec * (i.side ? 2 : 1) : time(i)) + (i.sets - 1) * i.rest, 0) / 60);
  }
  return { PHASES, SESSIONS, WEEKS, build, minutes, time, use };
})();
if (typeof module !== 'undefined') module.exports = PLAN;
