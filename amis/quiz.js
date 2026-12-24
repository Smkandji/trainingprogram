/* Questionnaire de départ : les réponses forment le profil lu par program.js.
   Aucune question sur le genre : on choisit seulement le guide qui montre les gestes. */
const QUIZ = (() => {
  const NIVEAU = { debutant: ['Je débute ou je reprends', 'Moins d’une séance par semaine en ce moment'], intermediaire: ['Je bouge un peu', 'Une ou deux séances par semaine'], regulier: ['Je m’entraîne souvent', 'Trois séances par semaine ou plus'] };
  const BUT = { forme: ['Retrouver la forme', 'Un équilibre entre force, souffle et mobilité'], muscle: ['Prendre du muscle', 'Plus de force, des séries plus lourdes'], souffle: ['Gagner en souffle', 'Plus de cardio, des repos plus courts'], mobilite: ['Gagner en souplesse', 'Plus de mobilité, un corps moins raide'] };
  const LIEU = { maison: ['À la maison', ''], salle: ['À la salle de sport', ''], deux: ['Les deux', ''] };
  const EQ = { kb: 'Kettlebell', halt: 'Haltères', corde: 'Corde à sauter', band: 'Élastiques' };
  const GENE = { genou: 'Genoux', epaule: 'Épaules', dos: 'Bas du dos', poignet: 'Poignets' };
  const DUREE = [15, 20, 30, 45, 60];
  const STEPS = ['guide', 'niveau', 'but', 'rythme', 'materiel', 'corps', 'plan'];
  const one = (k, v, cur, t, s = '') => `<button type="button" class="choice" data-act="q" data-k="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}"><span><b>${t}</b>${s ? `<span>${s}</span>` : ''}</span></button>`;
  const many = (k, v, cur, t) => `<button type="button" class="choice" data-act="qm" data-k="${k}" data-v="${v}" aria-pressed="${cur.includes(v)}"><span><b>${t}</b></span></button>`;
  const small = (k, list, cur, u = '') => `<div class="nums">${list.map(v => `<button type="button" data-act="q" data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${v}${u}</button>`).join('')}</div>`;
  const none = (k, cur, t) => `<button type="button" class="choice" data-act="qm" data-k="${k}" data-v="" aria-pressed="${cur && !cur.length}"><span><b>${t}</b></span></button>`;
  const ask = (t, body, hint = '') => `<fieldset><legend>${t}</legend>${hint ? `<p class="s">${hint}</p>` : ''}<div class="stack">${body}</div></fieldset>`;
  const list = o => o.length < 2 ? o.join('') : o.slice(0, -1).join(', ') + ' et ' + o.at(-1);

  const VIEW = {
    guide: (q, name) => `<h1>Bienvenue</h1><p>Quelques questions, deux minutes, et tu as un programme fait pour toi.</p>
      ${ask('Choisis ton guide', `<div class="two">${[['f', 'Elle'], ['m', 'Lui']].map(([g, n]) => `<button type="button" class="guide" data-act="q" data-k="guide" data-v="${g}" aria-pressed="${q.guide === g}"><img src="${g === 'f' ? 'img-f/marche-1.webp' : '../img/marche-1.webp'}" width="640" height="552" alt=""><b>${n}</b></button>`).join('')}</div>`, 'C’est la personne qui te montre les gestes. Le programme est le même.')}
      <label class="f">Ton prénom, si tu veux<input id="q-name" maxlength="24" autocomplete="given-name" value="${name}"></label>`,
    niveau: q => `<h1>Où en es-tu ?</h1>
      <label class="f">Ton âge<input id="q-age" inputmode="numeric" maxlength="2" autocomplete="off" value="${q.age || ''}"></label>
      ${ask('Ton activité en ce moment', Object.entries(NIVEAU).map(([k, v]) => one('niveau', k, q.niveau, ...v)).join(''))}
      ${ask('Combien de pompes d’affilée ?', `<div class="three">${[[0, 'Moins de 5'], [5, '5 à 15'], [16, 'Plus de 15']].map(([v, t]) => `<button type="button" data-act="q" data-k="pompes" data-v="${v}" aria-pressed="${q.pompes === v}">${t}</button>`).join('')}</div>`, 'À peu près. Si tu ne sais pas, choisis la première réponse.')}`,
    but: q => `<h1>Ton objectif</h1><p>Choisis le plus important. Le reste sera travaillé aussi.</p><div class="stack">${Object.entries(BUT).map(([k, v]) => one('but', k, q.but, ...v)).join('')}</div>`,
    rythme: q => `<h1>Ton rythme</h1>
      ${ask('Où vas-tu t’entraîner ?', `<div class="stack">${Object.entries(LIEU).map(([k, v]) => one('lieu', k, q.lieu, ...v)).join('')}</div>`)}
      ${ask('Séances par semaine', small('n', [2, 3, 4, 5, 6], q.n), q.niveau === 'debutant' ? 'Pour démarrer, 2 ou 3 suffisent. Tu pourras en ajouter.' : 'Choisis ce que tu peux vraiment tenir.')}
      ${q.lieu === 'deux' && q.n ? ask('Dont combien à la salle ?', small('salle', Array.from({ length: q.n - 1 }, (_, i) => i + 1), q.salle)) : ''}
      ${ask('Durée d’une séance, en minutes', small('duree', DUREE, q.duree))}`,
    materiel: q => `<h1>Ton matériel</h1><p>${q.lieu === 'salle' ? 'Pour les jours où tu ne peux pas aller à la salle. ' : ''}Coche ce que tu as à la maison.</p><div class="stack">${Object.entries(EQ).map(([k, v]) => many('eq', k, q.eq || [], v)).join('')}${none('eq', q.eq, 'Rien du tout')}</div>`,
    corps: q => `<h1>Ton corps</h1>
      ${ask('Une zone à ménager ?', `<div class="two">${Object.entries(GENE).map(([k, v]) => many('gene', k, q.gene || [], v)).join('')}</div>${none('gene', q.gene, 'Aucune')}`, 'On écarte les exercices qui la sollicitent le plus.')}
      ${ask('Es-tu dans l’une de ces situations ?', `<div class="two">${one('avis', true, q.avis, 'Oui')}${one('avis', false, q.avis, 'Non')}</div>`, 'Problème de cœur, douleur à l’effort, traitement ou opération récente, grossesse ou accouchement récent.')}
      ${q.avis ? '<div class="card"><h2>Vois un médecin d’abord</h2><p style="margin-top:6px">Attends son accord avant ta première séance. Ton programme sera doux et sans sauts, mais il ne remplace pas son avis.</p></div>' : ''}
      <p class="s">Tes réponses restent sur ton téléphone. Personne d’autre ne les voit.</p>`
  };
  /* Ce qui manque avant de passer à la suite */
  const miss = (s, q) => ({
    guide: () => !q.guide && 'Choisis ton guide.',
    niveau: () => !q.age ? 'Entre ton âge.' : q.age < 16 ? 'Cette app est faite pour les 16 ans et plus.' : !q.niveau ? 'Choisis ton activité en ce moment.' : q.pompes === undefined && 'Choisis ton nombre de pompes.',
    but: () => !q.but && 'Choisis un objectif.',
    rythme: () => !q.lieu ? 'Choisis où tu vas t’entraîner.' : !q.n ? 'Choisis ton nombre de séances.' : q.lieu === 'deux' && !(q.salle < q.n) ? 'Choisis ton nombre de séances à la salle.' : !q.duree && 'Choisis une durée.',
    materiel: () => !q.eq && 'Coche ton matériel, ou « Rien du tout ».',
    corps: () => !q.gene ? 'Choisis une zone, ou « Aucune ».' : q.avis === undefined && 'Réponds par oui ou non à la dernière question.'
  }[s] || (() => ''))() || '';
  /* Pourquoi ce programme : une phrase par choix qui a compté */
  function why(q) {
    const o = [{ forme: 'Force, souffle et mobilité se partagent ta semaine.', muscle: 'La force passe en premier, avec des séries plus lourdes et de vrais repos.', souffle: 'Le cardio passe en premier, avec plus de répétitions et moins de repos.', mobilite: 'La mobilité passe en premier, avec un peu de force pour la soutenir.' }[q.but]];
    o.push({ debutant: 'On commence avec peu de séries, le temps d’apprendre les gestes.', intermediaire: 'Le nombre de séries monte petit à petit sur 12 semaines.', regulier: 'Tu fais une série de plus par exercice, vu ton entraînement.' }[q.niveau]);
    o.push(`Les premières séances sont plus courtes. Elles montent vers ${q.duree} minutes au fil des semaines.`);
    if (q.lieu !== 'salle') o.push(q.eq.length ? `À la maison, tu utilises : ${list(q.eq.map(e => EQ[e].toLowerCase()))}.` : 'À la maison, tout se fait sans matériel.');
    if (q.gene.length) o.push(`On évite les exercices les plus exigeants pour ${list(q.gene.map(g => ({ genou: 'tes genoux', epaule: 'tes épaules', dos: 'ton dos', poignet: 'tes poignets' }[g])))}. Si tu as mal, arrête.`);
    if (q.age >= 50) o.push('Les repos sont plus longs et l’échauffement plus complet.');
    if (PLAN.soft()) o.push('Pas de sauts, et une marge d’effort plus grande.');
    return o;
  }
  const FIELDS = { guide: v => ['f', 'm'].includes(v), niveau: v => v in NIVEAU, but: v => v in BUT, lieu: v => v in LIEU, n: v => [2, 3, 4, 5, 6].includes(v), salle: v => [1, 2, 3, 4, 5].includes(v), duree: v => DUREE.includes(v), pompes: v => [0, 5, 16].includes(v), age: v => Number.isInteger(v) && v > 0 && v < 100, avis: v => typeof v === 'boolean' };
  /* Ne garde que les réponses valables */
  function sane(o) {
    const q = {}; if (!o || typeof o !== 'object') return q;
    for (const k in FIELDS) if (FIELDS[k](o[k])) q[k] = o[k];
    if (Array.isArray(o.eq)) q.eq = o.eq.filter(e => e in EQ); if (Array.isArray(o.gene)) q.gene = o.gene.filter(g => g in GENE);
    return q;
  }
  const full = q => STEPS.every(s => !miss(s, q));
  return { STEPS, VIEW, NIVEAU, BUT, LIEU, EQ, GENE, DUREE, miss, why, sane, full, list };
})();
