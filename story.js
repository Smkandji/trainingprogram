/* Image verticale 1080×1920 à partager en story. Le haut (250 px) et le bas (340 px) restent libres : Instagram et WhatsApp y posent leurs boutons. */
const Story = (() => {
  const W = 1080, H = 1920, M = 84, C = { bg: '#141414', ink: '#fff', soft: '#a3a3ab', line: '#37373d', go: '#d7ff3e', on: '#0b0b0c' };
  const font = (px, w = 850, wide = 1) => `${w} ${wide ? 'expanded ' : ''}${px}px Archivo, system-ui, sans-serif`;
  const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  /* Coupe un texte en lignes et réduit le corps jusqu’à tenir dans la place donnée */
  function fit(c, text, width, max, px, min) {
    for (; ; px -= 4) {
      c.font = font(px); const lines = []; let l = '';
      for (const w of text.split(' ')) { const t = l ? l + ' ' + w : w; if (l && c.measureText(t).width > width) { lines.push(l); l = w; } else l = t; }
      lines.push(l);
      if (px <= min || lines.length <= max && lines.every(x => c.measureText(x).width <= width)) return { lines, px };
    }
  }
  function one(c, text, width, px, w = 850, wide = 1) { do { c.font = font(px, w, wide); px -= 2; } while (px > 20 && c.measureText(text).width > width); }
  const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); };
  const put = (c, t, x, y, col = C.ink, al = 'left') => { c.fillStyle = col; c.textAlign = al; c.fillText(t, x, y); };

  function paint(c, d, pic) {
    c.fillStyle = C.bg; c.fillRect(0, 0, W, H);
    const pw = d.rows ? 640 : 800, ph = pw * 552 / 640, py = d.rows ? 312 : 300;
    if (pic) c.drawImage(pic, d.rows ? M - 90 : (W - pw) / 2, py, pw, ph);
    if (d.rings) d.rings.forEach((v, i) => {
      const r = 156 - i * 44, x = W - M - 176, y = py + ph / 2 + 24, k = ['#d7ff3e', '#ff8a3d', '#a18bff'][i];
      c.lineWidth = 37; c.lineCap = 'round'; c.strokeStyle = k; c.globalAlpha = .24; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.globalAlpha = 1;
      if (v > 0) { c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, v)); c.stroke(); }
    });
    c.textBaseline = 'alphabetic';
    c.font = font(46); put(c, 'REPRISE', M, 312);
    c.font = font(34, 550, 0); put(c, d.date, W - M, 312, C.soft, 'right');
    let y = py + ph + (d.rows ? 58 : 80);
    const t = fit(c, d.title.toUpperCase(), W - 2 * M, 2, d.rows ? 78 : 84, 48);
    c.font = font(t.px); for (const l of t.lines) { put(c, l, M, y); y += t.px * 1.06; }
    if (d.rows) {
      y += 34; const w = (W - 2 * M) / d.stats.length;
      d.stats.forEach(([v, n], i) => { one(c, v, w - 24, 84); put(c, v, M + i * w, y + 40, ['#d7ff3e', '#ff8a3d', '#a18bff'][i]); c.font = font(32, 500, 0); put(c, n, M + i * w, y + 86, C.soft); });
      y += 134;
      for (const r of d.rows) {
        c.fillStyle = C.line; c.fillRect(M, y, W - 2 * M, 2);
        c.font = font(34, 850); const cw = c.measureText(r.chip).width; put(c, r.chip, W - M, y + 62, r.up ? C.go : C.soft, 'right');
        one(c, r.name, W - 2 * M - cw - 40, 38, 600, 0); put(c, r.name, M, y + 62);
        y += 92;
      }
      return;
    }
    /* Exercice : grand chiffre à gauche, dernières séances à droite */
    const bars = d.bars.length > 1, room = bars ? 520 : W - 2 * M;
    one(c, d.big, room, 190); put(c, d.big, M, y + 122);
    c.font = font(34, 500, 0); one(c, d.sub, room, 36, 500, 0); put(c, d.sub, M, y + 192, C.soft);
    if (bars) {
      const n = d.bars.length, g = 14, x0 = 660, w = (W - M - x0 - g * (n - 1)) / n, hi = Math.max(...d.bars), lo = Math.min(...d.bars), base = y + 192;
      d.bars.forEach((v, i) => { const h = hi === lo ? 150 : 60 + (v - lo) / (hi - lo) * 130; box(c, x0 + i * (w + g), base - h, w, h, 10, i === n - 1 ? C.go : '#4a4a52'); });
    }
    one(c, d.gain, W - 2 * M - 72, 38, 750); const gw = c.measureText(d.gain).width + 72;
    box(c, M, y + 232, gw, 80, 40, d.up ? C.go : '#fff'); put(c, d.gain, M + 36, y + 285, C.on);
  }
  async function make(d) {
    try { await Promise.all([document.fonts.load(font(80)), document.fonts.load(font(34, 500, 0))]); } catch { /* police du système */ }
    const pic = await load(d.img), run = p => { const k = document.createElement('canvas'); k.width = W; k.height = H; paint(k.getContext('2d'), d, p); return new Promise((ok, no) => { try { k.toBlob(b => b ? ok(b) : no(), 'image/png'); } catch (e) { no(e); } }); };
    try { return await run(pic); } catch { return run(null); }
  }
  return { make };
})();
