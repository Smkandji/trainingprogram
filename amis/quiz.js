/* Questionnaire de départ : les réponses forment le profil lu par program.js.
   Aucune question sur le genre : on choisit seulement le guide qui montre les gestes. */
const QUIZ = (() => {
  const NIVEAU = { debutant: ['Je débute ou je reprends', 'Moins d’une séance par semaine en ce moment'], intermediaire: ['Je bouge un peu', 'Une ou deux séances par semaine'], regulier: ['Je m’entraîne souvent', 'Trois séances par semaine ou plus'] };
  const BUT = { forme: ['Retrouver la forme', 'Un équilibre entre force, souffle et mobilité'], muscle: ['Prendre du muscle', 'Plus de force, des séries plus lourdes'], souffle: ['Gagner en souffle', 'Plus de cardio, des repos plus courts'], mobilite: ['Gagner en souplesse', 'Plus de mobilité, un corps moins raide'] };
  const LIEU = { maison: ['À la maison', ''], salle: ['À la salle de sport', ''], deux: ['Les deux', ''] };
  const EQ = { velo: 'Vélo d’appartement', tapis: 'Tapis de course', rameur: 'Rameur', kb: 'Kettlebell', halt: 'Haltères', band: 'Élastiques ou cordes de résistance', corde: 'Corde à sauter' };
  const GENE = { genou: 'Genoux', epaule: 'Épaules', dos: 'Bas du dos', poignet: 'Poignets' };
  const DUREE = [15, 20, 30, 45, 60];
  const list = o => o.length < 2 ? o.join('') : o.slice(0, -1).join(', ') + ' et ' + o.at(-1);
  const LIST = o => Object.entries(o);
  /* Une question par écran. t : titre, h : aide, k : champ, o : réponses, multi : plusieurs réponses, no : réponse « aucune », m : texte du bouton tant qu’il manque la réponse, r : libellé du récapitulatif */
  const Q = {
    guide: { t: 'Qui te montre les gestes ?', h: 'Le programme est le même avec les deux.', o: () => [['f', 'Elle'], ['m', 'Lui']], r: 'Guide' },
    age: { t: 'Quel âge as-tu ?', h: 'Il sert à régler l’échauffement et les repos.', input: true, r: 'Âge' },
    niveau: { t: 'Fais-tu du sport en ce moment ?', o: () => LIST(NIVEAU).map(([k, v]) => [k, ...v]), r: 'Activité' },
    pompes: { t: 'Combien de pompes d’affilée ?', h: 'À peu près. Si tu ne sais pas, choisis la première réponse.', o: () => [[0, 'Moins de 5'], [5, 'De 5 à 15'], [16, 'Plus de 15']], r: 'Pompes' },
    but: { t: 'Quel est ton objectif ?', h: 'Choisis le plus important. Le reste sera travaillé aussi.', o: () => LIST(BUT).map(([k, v]) => [k, ...v]), r: 'Objectif' },
    lieu: { t: 'Où vas-tu t’entraîner ?', o: () => LIST(LIEU).map(([k, v]) => [k, ...v]), r: 'Lieu' },
    n: { t: 'Combien de séances par semaine ?', h: q => q.niveau === 'debutant' ? 'Pour démarrer, 2 ou 3 suffisent. Tu pourras en ajouter.' : 'Choisis ce que tu peux vraiment tenir.', o: () => [2, 3, 4, 5, 6].map(n => [n, `${n} séances`]), r: 'Par semaine' },
    salle: { t: 'Combien de ces séances à la salle ?', h: q => `Sur tes ${q.n} séances. Les autres se feront à la maison. Tu pourras changer le jour même.`, o: q => Array.from({ length: q.n - 1 }, (_, i) => [i + 1, `${i + 1} séance${i ? 's' : ''}`]), r: 'À la salle' },
    duree: { t: 'Combien de temps par séance ?', o: () => DUREE.map(n => [n, `${n} minutes`]), r: 'Durée' },
    eq: { t: 'Qu’as-tu chez toi ?', h: q => q.lieu === 'salle' ? 'Pour les jours où tu ne peux pas aller à la salle.' : 'Tes séances à la maison utiliseront ce matériel.', multi: true, o: () => LIST(EQ), no: 'Je n’ai rien de tout ça', r: 'Matériel' },
    gene: { t: 'As-tu une zone fragile ?', h: 'On évitera les exercices qui la sollicitent le plus.', multi: true, o: () => LIST(GENE), no: 'Non, aucune', r: 'À ménager' },
    avis: { t: 'Es-tu dans l’une de ces situations ?', h: 'Problème de cœur, douleur à l’effort, traitement ou opération récente, grossesse ou accouchement récent.', o: () => [[true, 'Oui, au moins une'], [false, 'Non, aucune']], r: 'Santé' }
  };
  const flow = q => [...Object.keys(Q).filter(s => s !== 'salle' || q.lieu === 'deux'), 'plan'];
  const box = (s, v, on, t, sub, act) => `<button type="button" class="choice" role="${act === 'qm' ? 'checkbox' : 'radio'}" data-act="${act}" data-k="${s}" data-v="${v}" aria-checked="${on}"><i class="tick${act === 'qm' ? ' sq' : ''}"></i><span><b>${t}</b>${sub ? `<span>${sub}</span>` : ''}</span></button>`;
  /* first : petite introduction, seulement sur la toute première question */
  function view(s, q, name, first) {
    const x = Q[s], cur = q[s], h = typeof x.h === 'function' ? x.h(q) : x.h;
    const head = `${first ? '<p><b>Bienvenue !</b> Quelques questions, une par écran, et tu as un programme fait pour toi.</p>' : ''}<h1 id="q-t">${x.t}</h1>${h ? `<p>${h}</p>` : ''}`;
    if (x.input) return `${head}<label class="f big-f"><span>Ton âge <em>obligatoire</em></span><input id="q-age" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="Ex. : 35" value="${q.age || ''}"></label><label class="f big-f"><span>Ton prénom <em>si tu veux</em></span><input id="q-name" maxlength="24" autocomplete="given-name" placeholder="Pour te dire bonjour" value="${name}"></label>`;
    const how = `<p class="how">${x.multi ? 'Tu peux cocher plusieurs réponses' : 'Choisis une seule réponse'}</p>`;
    const opts = x.o(q);
    if (s === 'guide') return `${head}${how}<div class="two" role="radiogroup" aria-labelledby="q-t">${opts.map(([g, n]) => `<button type="button" class="guide" role="radio" data-act="q" data-k="guide" data-v="${g}" aria-checked="${cur === g}"><img src="${g === 'f' ? 'img-f/marche-1.webp' : '../img/marche-1.webp'}" width="640" height="552" alt=""><span><i class="tick"></i><b>${n}</b></span></button>`).join('')}</div>`;
    return `${head}${how}<div class="stack" role="${x.multi ? 'group' : 'radiogroup'}" aria-labelledby="q-t">${opts.map(([v, t, sub]) => box(s, v, x.multi ? (cur || []).includes(v) : cur === v, t, sub, x.multi ? 'qm' : 'q')).join('')}${x.multi ? `<p class="or">ou</p>${box(s, '', !!cur && !cur.length, x.no, '', 'qm')}` : ''}</div>
      ${s === 'avis' && cur ? '<div class="card"><h2>Vois un médecin d’abord</h2><p style="margin-top:6px">Attends son accord avant ta première séance. Ton programme sera doux et sans sauts, mais il ne remplace pas son avis.</p></div>' : ''}${s === 'avis' ? '<p class="s">Tes réponses restent sur ton téléphone. Personne d’autre ne les voit.</p>' : ''}`;
  }
  /* Ce qui manque avant de passer à la suite : c’est aussi le texte du bouton */
  function miss(s, q) {
    const x = Q[s], v = q[s]; if (!x) return '';
    if (x.input) return !v ? 'Écris ton âge' : v < 16 ? 'Réservé aux 16 ans et plus' : '';
    if (x.multi) return v ? '' : 'Coche ta réponse';
    return v === undefined || s === 'salle' && !(v < q.n) ? 'Choisis une réponse' : '';
  }
  const gap = q => flow(q).find(s => miss(s, q)) || 'plan';
  /* Récapitulatif : chaque ligne ramène à sa question */
  const recap = q => flow(q).filter(s => Q[s]).map(s => {
    const x = Q[s], v = q[s], f = k => (x.o(q).find(o => o[0] === k) || [])[1];
    return [s, x.r, x.input ? `${v} ans` : x.multi ? v.length ? list(v.map((k, i) => i ? f(k).toLowerCase() : f(k))) : s === 'eq' ? 'Aucun' : 'Rien' : s === 'avis' ? v ? 'Avis médical à demander' : 'Rien à signaler' : f(v)];
  });
  /* Pourquoi ce programme : une phrase par choix qui a compté */
  function why(q) {
    const o = [{ forme: 'Force, souffle et mobilité se partagent ta semaine.', muscle: 'La force passe en premier, avec des séries plus lourdes et de vrais repos.', souffle: 'Le cardio passe en premier, avec plus de répétitions et moins de repos.', mobilite: 'La mobilité passe en premier, avec un peu de force pour la soutenir.' }[q.but]];
    o.push({ debutant: 'On commence avec peu de séries, le temps d’apprendre les gestes.', intermediaire: 'Le nombre de séries monte petit à petit sur 12 semaines.', regulier: 'Tu fais une série de plus par exercice, vu ton entraînement.' }[q.niveau]);
    o.push(`Les premières séances sont plus courtes. Elles montent vers ${q.duree} minutes au fil des semaines.`);
    if (q.lieu !== 'salle') o.push(q.eq.length ? `À la maison, tu utilises : ${list(q.eq.map(e => EQ[e].toLowerCase()))}.` : 'À la maison, tout se fait sans matériel.');
    o.push('Chaque jour, tu peux choisir la salle ou la maison, et ajuster les séries, les répétitions ou la durée.');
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
  const full = q => gap(q) === 'plan';
  return { flow, view, gap, recap, NIVEAU, BUT, LIEU, EQ, GENE, DUREE, miss, why, sane, full, list };
})();
