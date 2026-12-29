// Modello: funzioni pure, usate dall'app e dai test.
const M = (() => {
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const ramp = (x, a, b) => cl((x - a) / (b - a));
  const trap = (x, a, b, c, d) => Math.min(ramp(x, a, b), 1 - ramp(x, c, d));
  const gau = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
  // peso del mese (interpolato sul giorno dell'anno), gen..dic
  const SEAS = {
    autunno: [0, 0, 0, 0, .1, .3, .6, .9, 1, 1, .8, .1],
    estate: [0, 0, 0, 0, .4, .9, 1, 1, 1, .7, .2, 0],
    ovuli: [0, 0, 0, 0, 0, .3, .7, 1, 1, .8, .1, 0]
  };
  // Autunno (B. edulis): temperatura e pioggia da Brejon Lamartiniere & Hoffman. Gli altri valori sono stime.
  const KIND = {
    autunno: { el: [500, 900, 1700, 2000], ev: .9, south: 0, t: 13.5, st: 3, lag: 12, sl: 5 },
    estate: { el: [150, 350, 1000, 1400], ev: .45, south: .15, t: 18, st: 3.2, lag: 11, sl: 4 },
    ovuli: { el: [80, 200, 850, 1150], ev: .5, south: .4, t: 18.5, st: 3, lag: 11, sl: 4 }
  };
  const SPECIES = { porcini: ["autunno", "estate"], ovuli: ["ovuli"] };
  // Marne delle Langhe, a destra del Tanaro (contorno approssimativo)
  const LANGHE = [[44.72, 8.06], [44.74, 8.20], [44.62, 8.30], [44.50, 8.22], [44.42, 8.10], [44.41, 7.95], [44.52, 7.90], [44.64, 7.93]];
  const inLanghe = (la, lo) => { let r = false; for (let i = 0, j = LANGHE.length - 1; i < LANGHE.length; j = i++) { const [a, b] = LANGHE[i], [c, d] = LANGHE[j]; if ((a > la) !== (c > la) && lo < (d - b) * (la - a) / (c - a) + b) r = !r } return r };
  // e metri, tree/ever 0..1, south -1..1
  const habitat = (k, e, tree, ever, south, marl) => {
    const p = KIND[k];
    return ramp(tree, .2, .7) * trap(e, ...p.el) * (1 - ever * (1 - p.ev)) * (1 - p.south * (1 - cl(.5 + south * 1.5))) * (marl ? .45 : 1);
  };
  const season = (k, d) => { const m = d.getMonth(), x = (d.getDate() - 15) / 30, o = x < 0 ? (m + 11) % 12 : (m + 1) % 12, a = Math.abs(x); return SEAS[k][m] * (1 - a) + SEAS[k][o] * a };
  // Riassunto meteo di un punto al giorno i: temperature riportate al livello del mare (6,5 °C/km)
  const LAPSE = 6.5;
  const summary = (w, i, elev) => {
    const add = elev * LAPSE / 1000, sum = (a, n) => { let s = 0; for (let j = i - n + 1; j <= i; j++) s += a[j] || 0; return s };
    const mean = (a, n) => { let s = 0, c = 0; for (let j = i - n + 1; j <= i; j++) if (a[j] != null) { s += a[j]; c++ } return s / c };
    let mn = 99; for (let j = i - 4; j <= i; j++) if (w.n[j] != null) mn = Math.min(mn, w.n[j]);
    const o = { r26: sum(w.p, 26), t20: mean(w.t, 20) + add, min5: mn + add };
    for (const k in KIND) { let b = 0; for (let L = 4; L <= 24; L++) { const j = i - L, q = (w.p[j] || 0) + (w.p[j - 1] || 0) + (w.p[j + 1] || 0); b = Math.max(b, ramp(q, 10, 40) * gau(L, KIND[k].lag, KIND[k].sl)) } o["ev_" + k] = b }
    return o;
  };
  const meteo = (k, s, e, d) => {
    const p = KIND[k], dt = e * LAPSE / 1000, t = s.t20 - dt, mn = s.min5 - dt;
    const rain = .65 * ramp(s.r26, 20, 80) + .35 * s["ev_" + k], temp = gau(t, p.t, p.st), frost = 1 - .7 * (1 - ramp(mn, -3, 1)), sea = season(k, d);
    return { rain, temp, frost, sea, t, v: rain * temp * frost * sea };
  };
  return { KIND, SPECIES, habitat, summary, meteo, season, inLanghe };
})();
if (typeof module !== "undefined") module.exports = M;
