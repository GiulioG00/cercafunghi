// Modello: funzioni pure, usate dall'app e dai test.
const M = (() => {
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const ramp = (x, a, b) => cl((x - a) / (b - a));
  const trap = (x, a, b, c, d) => Math.min(ramp(x, a, b), 1 - ramp(x, c, d));
  const gau = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
  // Parametri ricavati da 1.857 ritrovamenti datati (GBIF, 2005-2026, Nord Italia e Francia sud-est)
  // confrontati con il meteo degli stessi posti in altri giorni. Metodo in README.md.
  // sea: frequenza stagionale dal 15 maggio, un valore ogni 10 giorni.
  const KIND = {
    autunno: { el: [250, 1000, 1800, 2100], t: 13.2, st: 4.6, lag: 20, sl: 7, beta: .78, sea: [.01, .02, .02, .03, .06, .1, .18, .3, .45, .63, .81, .95, 1, .94, .78, .59, .41, .28, .2, .16] },
    estate: { el: [-50, 350, 850, 1800], t: 19.2, st: 3.6, lag: 16, sl: 5, beta: 1.48, sea: [.26, .27, .3, .33, .36, .34, .31, .26, .23, .23, .27, .36, .52, .75, .96, 1, .85, .62, .43, .32] },
    ovuli: { el: [-50, 350, 700, 1100], t: 17, st: 3.5, lag: 22, sl: 5, beta: 1.62, sea: [.01, .01, .01, .02, .05, .1, .2, .35, .54, .74, .9, 1, .99, .87, .67, .45, .28, .17, .1, .08] }
  };
  const SPECIES = { porcini: ["autunno", "estate"], ovuli: ["ovuli"] };
  // Marne delle Langhe, a destra del Tanaro (contorno approssimativo)
  const LANGHE = [[44.72, 8.06], [44.74, 8.20], [44.62, 8.30], [44.50, 8.22], [44.42, 8.10], [44.41, 7.95], [44.52, 7.90], [44.64, 7.93]];
  const inLanghe = (la, lo) => { let r = false; for (let i = 0, j = LANGHE.length - 1; i < LANGHE.length; j = i++) { const [a, b] = LANGHE[i], [c, d] = LANGHE[j]; if ((a > la) !== (c > la) && lo < (d - b) * (la - a) / (c - a) + b) r = !r } return r };
  // c: {e quota m, t alberi, ca castagno, fa faggio, ab abeti, qu querce, le leccio e sughera, pi pini (0..1), ph, marl}
  const wood = (k, c) => k === "autunno" ? .5 + .5 * cl((c.ca + c.fa + 1.5 * c.ab + c.qu + .3 * c.pi) / .7)
    : k === "estate" ? .5 + .5 * cl((c.ca + .5 * c.fa + c.qu + .6 * c.le) / .5)
    : (.45 + .55 * cl((c.ca + c.le + .5 * c.qu) / .4)) * (1 - .6 * cl((c.ab + .6 * c.fa) / .7));
  const soil = (k, c) => k === "autunno" ? 1 - .5 * cl((c.ph - 6.4) / .8) : c.marl ? .6 : 1;
  const habitat = (k, c) => cl((c.t - .1) / .5) * trap(c.e, ...KIND[k].el) * wood(k, c) * soil(k, c);
  const season = (k, d) => {
    const n = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5), x = (n - 135) / 10, a = KIND[k].sea;
    if (x <= 0) return a[0] * cl(1 + x / 2); if (x >= 19) return a[19] * cl(1 - (x - 19) / 3);
    const i = x | 0; return a[i] + (a[i + 1] - a[i]) * (x - i);
  };
  // Riassunto meteo di un punto al giorno i: temperature riportate al livello del mare (6,5 °C/km).
  // La pioggia conta di piu a 2-3 settimane di distanza; equivalente su 26 giorni, in mm.
  const LAPSE = 6.5, DAYS = 38, WET = 1.4; // WET: la fonte meteo dell'app da circa il 70% della pioggia ERA5 usata per la taratura
  const kern = {}; for (const k in KIND) { const a = Array.from({ length: DAYS + 1 }, (_, L) => gau(L, KIND[k].lag, KIND[k].sl)), s = a.reduce((x, y) => x + y); kern[k] = a.map(x => x / s) }
  const summary = (w, i, elev) => {
    const add = elev * LAPSE / 1000; let s = 0, c = 0, mn = 99, r = 0;
    for (let j = i - 19; j <= i; j++) if (w.t[j] != null) { s += w.t[j]; c++ }
    for (let j = i - 4; j <= i; j++) if (w.n[j] != null) mn = Math.min(mn, w.n[j]);
    for (let j = i - 29; j <= i - 10; j++) r += w.p[j] || 0;
    const o = { r20: r, t20: s / c + add, min5: mn + add };
    for (const k in KIND) { let q = 0; for (let L = 0; L <= DAYS; L++) q += (w.p[i - L] || 0) * kern[k][L]; o["w_" + k] = q * 26 }
    return o;
  };
  const meteo = (k, s, e, d, wet = WET) => {
    const p = KIND[k], dt = e * LAPSE / 1000, t = s.t20 - dt, mn = s.min5 - dt;
    const rain = Math.min(1, ((1 + s["w_" + k] * wet / 20) / 9.5) ** p.beta), temp = gau(t, p.t, p.st), frost = 1 - .7 * (1 - ramp(mn, -3, 1)), sea = season(k, d);
    return { rain, temp, frost, sea, t, v: rain * temp * frost * sea };
  };
  return { DAYS, KIND, SPECIES, habitat, summary, meteo, season, inLanghe };
})();
if (typeof module !== "undefined") module.exports = M;
