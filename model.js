// Modello: funzioni pure, usate dall'app e dai test.
const M = (() => {
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const ramp = (x, a, b) => cl((x - a) / (b - a));
  const trap = (x, a, b, c, d) => Math.min(ramp(x, a, b), 1 - ramp(x, c, d));
  const gau = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
  // Parametri ricavati da ritrovamenti datati (GBIF, 2005-2026) confrontati con il meteo degli stessi posti in altri giorni.
  // autunno: Nord Italia e Francia sud-est. estate e ovuli: anche Svizzera, Spagna, Francia, Austria e Appennino.
  // sea: frequenza stagionale dal 15 maggio, un valore ogni 10 giorni. Metodo in README.md.
  const KIND = {
    autunno: { el: [250, 1000, 1800, 2100], t: 13.2, st: 4.6, lag: 20, sl: 7, beta: .78, sea: [.01, .02, .02, .03, .06, .1, .18, .3, .45, .63, .81, .95, 1, .94, .78, .59, .41, .28, .2, .16] },
    estate: { el: [-50, 350, 850, 1800], t: 19.5, st: 3.9, lag: 16, sl: 5, beta: 1.6, sea: [.34, .35, .39, .43, .46, .45, .4, .33, .29, .27, .3, .37, .52, .72, .92, 1, .92, .74, .56, .46] },
    ovuli: { el: [-50, 350, 700, 1100], t: 17.5, st: 3.7, lag: 22, sl: 5, beta: 1.95, sea: [.01, .02, .02, .04, .07, .13, .23, .39, .58, .77, .92, 1, .98, .87, .7, .51, .35, .24, .17, .14] }
  };
  const SPECIES = { porcini: ["autunno", "estate"], ovuli: ["ovuli"] };
  // c: {e quota m, t alberi, ca castagno, fa faggio, ab abeti, qu querce, le leccio, pi pini, al altri boschi (quote 0..1), ro roccia}
  // ro: 1 silicee e scisti, 2 calcari, 3 marne, 4 ofioliti, 5 depositi, 6 bosco acidofilo, 7 bosco calcifilo, 0 altro
  const SOIL = { 2: .55, 3: .6, 4: .75, 7: .6 };
  const area = c => c.ca + c.fa + c.ab + c.qu + c.le + c.pi + c.al;
  const wood = (k, c) => { const W = area(c) + .05;
    return k === "autunno" ? .35 + .65 * cl((c.ca + c.fa + 1.3 * c.ab + .8 * c.qu + .4 * c.pi + .2 * c.le) / W / .7)
      : k === "estate" ? .35 + .65 * cl((c.ca + .6 * c.fa + c.qu + .6 * c.le + .2 * c.pi) / W / .7)
      : .3 + .7 * cl((c.ca + .8 * c.le + .8 * c.qu + .2 * c.pi) / W / .6) };
  // La roccia conta solo per i porcini: per gli ovuli i ritrovamenti non mostrano differenze.
  const soil = (k, c) => k === "ovuli" ? 1 : SOIL[c.ro] || 1;
  // Alberi fuori dai boschi delle carte regionali (noccioleti, pioppeti, parchi) contano poco.
  const real = c => .15 + .85 * cl(area(c) / .4);
  const habitat = (k, c) => cl((c.t - .1) / .5) * real(c) * trap(c.e, ...KIND[k].el) * wood(k, c) * soil(k, c);
  const season = (k, d) => {
    const n = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5), x = (n - 135) / 10, a = KIND[k].sea;
    if (x <= 0) return a[0] * cl(1 + x / 2); if (x >= 19) return a[19] * cl(1 - (x - 19) / 3);
    const i = x | 0; return a[i] + (a[i + 1] - a[i]) * (x - i);
  };
  // Riassunto meteo di un punto al giorno i: temperature riportate al livello del mare (6,5 °C/km).
  // La pioggia conta di piu a 2-3 settimane di distanza; equivalente su 26 giorni, in mm.
  const LAPSE = 6.5, DAYS = 38, WET = 1.1, BIAS = .5; // la fonte dell'app (ECMWF IFS) da' il 90% della pioggia e 0,5 °C in meno di ERA5, usata per la taratura
  const kern = {}; for (const k in KIND) { const a = Array.from({ length: DAYS + 1 }, (_, L) => gau(L, KIND[k].lag, KIND[k].sl)), s = a.reduce((x, y) => x + y); kern[k] = a.map(x => x / s) }
  const summary = (w, i, elev, bias = BIAS) => {
    const add = elev * LAPSE / 1000 + bias; let s = 0, c = 0, mn = 99, r = 0, q20 = 0;
    for (let j = i - 19; j <= i; j++) if (w.t[j] != null) { s += w.t[j]; c++ }
    for (let j = i - 4; j <= i; j++) if (w.n[j] != null) mn = Math.min(mn, w.n[j]);
    for (let j = i - 29; j <= i - 10; j++) { r += (w.m?.[j] ?? w.p[j]) || 0; if (w.m?.[j] != null) q20++ }
    let r14 = 0, r30 = 0; for (let L = 1; L <= 30; L++) { const x = w.p[i - L] || 0; r30 += x; if (L > 6 && L < 21) r14 += x }
    const o = { r20: r, t20: s / c + add, min5: mn + add, meas: q20 / 20, r14, r30, g: w.g?.[i] || 0 };
    for (const k in KIND) { let q = 0; for (let L = 0; L <= DAYS; L++) q += (w.p[i - L] || 0) * kern[k][L]; o["w_" + k] = q * 26 }
    return o;
  };
  const meteo = (k, s, e, d, wet = WET) => {
    const p = KIND[k], dt = e * LAPSE / 1000, t = s.t20 - dt, mn = s.min5 - dt;
    const rain = Math.min(1, ((1 + s["w_" + k] * wet / 20) / 9.5) ** p.beta), temp = gau(t, p.t, p.st), frost = 1 - .7 * (1 - ramp(mn, -3, 1)), sea = season(k, d);
    let v = rain * temp * frost * sea;
    // Porcino d'autunno: pioggia abbondante e segnalazioni recenti correggono l'indice di base (README, "A parità di stagione")
    if (k === "autunno") v = Math.min(1, Math.exp(-1.924 + .408 * (Math.log(v + 1e-4) + .505 * Math.log1p(s.r14 * wet / 10) + .834 * Math.log1p(s.r30 * wet / 10) + 2.091 * s.g)));
    return { rain, temp, frost, sea, t, v };
  };
  return { DAYS, WET, KIND, SPECIES, habitat, summary, meteo, season };
})();
if (typeof module !== "undefined") module.exports = M;
