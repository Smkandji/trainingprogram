/* Illustrations : deux positions par exercice, img/<id>-1.webp et img/<id>-2.webp.
   L’animation alterne les deux. x.d : durée d’un aller-retour en secondes, x.fixe : une seule position. */
const Fig = (() => {
  const src = (x, i) => `img/${x.id}-${i}.webp`;
  const img = (x, i, label) => `<img src="${src(x, i)}" width="640" height="552" alt="${label ? x.n : ''}" decoding="async">`;
  const still = x => img(x, x.fixe || 2).replace('<img', '<img loading="lazy"');
  const live = new Map();
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const swap = el => el.classList.toggle('b');
  function run(el, s) {
    clearInterval(s.t);
    s.t = setInterval(() => { if (!el.isConnected) { clearInterval(s.t); live.delete(el); } else swap(el); }, (s.x.d || 3) * 500);
  }
  function play(el, x) {
    if (x.fixe) { el.innerHTML = `<span class="pose">${img(x, x.fixe, 1)}</span>`; return; }
    el.innerHTML = `<span class="pose">${img(x, 1, 1)}${img(x, 2)}</span><span class="dots"><i></i><i></i></span>`;
    el.style.setProperty('--fondu', Math.min(.22, (x.d || 3) / 8) + 's');
    const s = { x, t: 0, stop: calm() }; live.set(el, s);
    if (!s.stop) run(el, s);
  }
  /* Toucher met en pause ; avec les animations réduites, toucher passe d’une position à l’autre. */
  function toggle(el) {
    const s = live.get(el); if (!s) return;
    if (calm()) return swap(el);
    s.stop = !s.stop; el.classList.toggle('paused', s.stop);
    if (s.stop) clearInterval(s.t); else { swap(el); run(el, s); }
  }
  return { play, toggle, still };
})();
