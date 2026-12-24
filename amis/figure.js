/* Assup, conçu par smkandji. © 2026 smkandji. Tous droits réservés. */
/* Illustrations animées.
   x.anim : planche <dossier du guide>/<id>-anim.webp de N×N vignettes 480×414 (voir ANIM), jouée en douceur en aller-retour, ou en boucle si x.boucle.
   Sinon : fondu entre <dossier du guide>/<id>-1.webp et <dossier du guide>/<id>-2.webp.
   x.d : durée d’un aller-retour (ou d’un tour) en secondes, x.fixe : une seule position. */
const ANIM = { cols: 5, n: 20, w: 480, h: 414 };
/* Le guide qui récupère, montré pendant les repos */
const REPOS = { id: 'repos', n: 'Repos : souffler et boire un peu', anim: 1, d: 7 };
const Fig = (() => {
  /* Les deux guides : img-f (elle), ../img (lui, images de la version d’origine) et img-h (lui, exercices ajoutés ici) */
  let guide = 'f';
  const src = (x, i) => `${guide === 'f' ? 'img-f' : x.neuf ? 'img-h' : '../img'}/${x.art || x.id}-${i}.webp`;
  const files = () => [...new Set([REPOS, ...Object.values(EX)].flatMap(x => x.fixe ? [src(x, x.fixe)] : x === REPOS ? [src(x, 1), src(x, 'anim')] : [src(x, 1), src(x, 2), src(x, 'anim')]))];
  const img = (x, i, label) => `<img src="${src(x, i)}" width="640" height="552" alt="${label ? x.n : ''}" decoding="async">`;
  const still = x => img(x, x.fixe || 2).replace('<img', '<img loading="lazy"');
  const live = new Map();
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Position de 0 (départ) à 1 (arrivée) au temps t, avec une courte tenue à chaque bout */
  function place(x, t) {
    const u = (t / ((x.d || 3) * 1000)) % 1;
    if (x.boucle) return u;
    const v = u < .5 ? u * 2 : 2 - u * 2, h = .07, w = Math.min(1, Math.max(0, (v - h) / (1 - 2 * h)));
    return (1 - Math.cos(Math.PI * w)) / 2;
  }
  function paint(el, s) {
    const p = place(s.x, s.at);
    if (s.sheet) {
      const i = s.x.boucle ? Math.floor(p * ANIM.n) % ANIM.n : Math.round(p * (ANIM.n - 1));
      if (i !== s.i) { s.i = i; s.ctx.drawImage(s.sheet, i % ANIM.cols * ANIM.w, Math.floor(i / ANIM.cols) * ANIM.h, ANIM.w, ANIM.h, 0, 0, ANIM.w, ANIM.h); el.dataset.i = i; }
    } else if (s.top) s.top.style.opacity = Math.min(1, Math.max(0, (p - .35) / .3));
    el.classList.toggle('b', p > .5);
  }
  function tick(now) {
    let on = false;
    for (const [el, s] of live) {
      if (!el.isConnected) { live.delete(el); continue; }
      if (s.stop) continue;
      on = true; s.at += Math.min(100, now - (s.last || now)); s.last = now; paint(el, s);
    }
    loop = on ? requestAnimationFrame(tick) : 0;
  }
  let loop = 0;
  const wake = () => { if (!loop) loop = requestAnimationFrame(tick); };
  function play(el, x) {
    live.delete(el); el.classList.remove('b', 'paused');
    if (x.fixe) { el.innerHTML = `<span class="pose">${img(x, x.fixe, 1)}</span>`; return; }
    const dots = x.boucle ? '' : '<span class="dots"><i></i><i></i></span>';
    const s = { x, at: 0, last: 0, i: -1, stop: calm() };
    if (x.anim) {
      el.innerHTML = `<span class="pose">${img(x, 1, 1)}<canvas width="${ANIM.w}" height="${ANIM.h}" aria-hidden="true"></canvas></span>${dots}`;
      const c = el.querySelector('canvas'), m = new Image(); s.ctx = c.getContext('2d');
      /* La première image reste affichée tant que la planche n’est pas prête */
      m.src = src(x, 'anim');
      m.decode().then(() => { s.sheet = m; s.at = 0; paint(el, s); const f = el.querySelector('img'); if (f) f.style.visibility = 'hidden'; }, () => {});
    } else {
      el.innerHTML = `<span class="pose">${img(x, 1, 1)}${img(x, 2)}</span>${dots}`;
      s.top = el.querySelectorAll('img')[1];
    }
    live.set(el, s); if (!s.stop) wake();
  }
  /* Fige l’animation, par exemple quand la séance est en pause */
  const freeze = el => { const s = live.get(el); if (s) { s.stop = true; el.classList.add('paused'); } };
  /* Toucher met en pause ; avec les animations réduites, toucher passe d’une position à l’autre. */
  function toggle(el) {
    const s = live.get(el); if (!s) return;
    if (calm()) { const T = (s.x.d || 3) * 500; s.at = s.at ? 0 : T; paint(el, s); return; }
    s.stop = !s.stop; s.last = 0; el.classList.toggle('paused', s.stop);
    if (!s.stop) wake();
  }
  return { play, toggle, freeze, still, files, get guide() { return guide; }, set guide(g) { guide = g; } };
})();
