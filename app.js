{
const $ = i => document.getElementById(i), G = GEO, N = G.w * G.h, FC = 10;
for (const k of ["cf.wx", "cf.wa", "cf.wx4", "cf.wa4"]) try { localStorage.removeItem(k) } catch {}
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } } };
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e };
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const day = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d) };
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const nice = d => d.toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "long" });
let eff = "indice", sp = store.get("cf.sp", "porcini"), ly = "indice", date = iso(new Date()), wx = null, grid, A, me = null, pick = null, tops = [], seq = 0;
const today = () => iso(new Date());

/* mappa */
const map = L.map("map", { zoomControl: false, minZoom: 8, maxZoom: 17 }).fitBounds([G.nw, G.se]);
map.setMaxBounds(L.latLngBounds([G.nw, G.se]).pad(.4));
const topo = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", { maxZoom: 17, attribution: "© OpenStreetMap, SRTM | OpenTopoMap (CC BY-SA)" }).addTo(map);
const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 17, attribution: "© OpenStreetMap" });
const cv = document.createElement("canvas"); cv.width = G.w; cv.height = G.h;
const Ov = L.ImageOverlay.extend({ _initImage() { const i = this._image = cv; i.className = "leaflet-image-layer leaflet-zoom-animated"; i.style.pointerEvents = "none" } });
const ov = new Ov("", [G.nw, G.se], { opacity: .62 }).addTo(map);
L.control.layers({ "Topografica": topo, "Stradale": osm }, { "Indice funghi": ov }).addTo(map);
L.control.scale({ imperial: false }).addTo(map);
const dot = (ll, c) => L.circleMarker(ll, { radius: 8, color: "#fff", weight: 3, fillColor: c, fillOpacity: 1 });
let meM, pickM; const logs = L.layerGroup().addTo(map);

/* colori: dal giallo al bruno del cappello */
const RAMP = [[255, 226, 122], [250, 160, 60], [205, 78, 20], [105, 24, 14]];
const col = v => { const x = Math.min(.9999, v) * 3, i = x | 0, f = x - i; return RAMP[i].map((a, j) => a + (RAMP[i + 1][j] - a) * f) };
$("ramp").style.background = "linear-gradient(90deg," + RAMP.map(c => `rgb(${c})`).join() + ")";

async function unpack() {
  const b = Uint8Array.from(atob(GRID64), c => c.charCodeAt(0));
  const a = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  grid = {}; ["e", "t", "ca", "fa", "ab", "qu", "le", "pi", "al", "ro"].forEach((k, j) => grid[k] = a.subarray(j * N, (j + 1) * N));
  grid.c = new Uint16Array(a.slice(10 * N).buffer); grid.hab = {};
  for (const k in M.KIND) { const h = grid.hab[k] = new Float32Array(N); for (let i = 0; i < N; i++) if (grid.t[i]) h[i] = M.habitat(k, info(i)) }
}
const info = i => ({ e: grid.e[i] * 10, t: grid.t[i] / 255, ca: grid.ca[i] / 100, fa: grid.fa[i] / 100, ab: grid.ab[i] / 100, qu: grid.qu[i] / 100, le: grid.le[i] / 100, pi: grid.pi[i] / 100, al: grid.al[i] / 100, ro: grid.ro[i] });
const Z = 512 * 256;
const ll = i => { const x = (G.ox + i % G.w + .5) / Z * 360 - 180, y = Math.PI * (1 - 2 * (G.oy + (i / G.w | 0) + .5) / Z); return [Math.atan(Math.sinh(y)) * 180 / Math.PI, x] };
const cell = (la, lo) => { const x = Math.floor((lo + 180) / 360 * Z - G.ox), y = Math.floor((1 - Math.asinh(Math.tan(la * Math.PI / 180)) / Math.PI) / 2 * Z - G.oy); return x < 0 || y < 0 || x >= G.w || y >= G.h ? -1 : y * G.w + x };

const ROCK = ["", "Rocce silicee o scisti", "Rocce calcaree", "Marne o argille", "Ofioliti", "Depositi sciolti", "Bosco di terreni acidi", "Bosco di terreni calcarei"];

/* meteo */
// Pioggia misurata: Arpa Piemonte nei punti piemontesi, radar e pluviometri della Protezione Civile negli altri.
// Sostituisce la stima nei giorni e nei punti in cui esiste. "k" la porta alla scala usata per la taratura (README).
const RAIN = "https://raw.githubusercontent.com/GiulioG00/cercafunghi/dati/pioggia/", SRC = [["", 1.3], ["-dpc", 1]];
async function measured(w) {
  const ys = [...new Set(w.days.map(d => d.slice(0, 4)))], c = new AbortController(), stop = setTimeout(() => c.abort(), 8000);
  await Promise.all(ys.flatMap(y => SRC.map(async ([s, k]) => { try {
    const r = await fetch(RAIN + y + s + ".json", { signal: c.signal }); if (!r.ok) return;
    const j = await r.json(), at = w.days.map(d => d.slice(0, 4) === y && d <= j.fino ? Math.round((Date.parse(d) - Date.parse(y + "-01-01")) / 864e5) : -1);
    for (const n in j.pts) { const p = w.pts[n]; at.forEach((q, i) => { const v = q < 0 ? null : j.pts[n][q]; if (v != null) { p.p[i] = v * k / M.WET; (p.m ??= {})[i] = v } }) }
  } catch { /* senza misure resta la stima */ } })).concat(ys.map(async y => { try {
    // Segnalazioni recenti di porcini nei dintorni: ln del rapporto con il solito, zero se mancano
    const r = await fetch(RAIN + y + "-segn.json", { signal: c.signal }); if (!r.ok) return;
    const j = await r.json(); w.days.forEach((d, i) => { if (d.slice(0, 4) !== y || d > j.fino) return; const q = Math.round((Date.parse(d) - Date.parse(y + "-01-01")) / 864e5);
      for (const n in j.pts) { const v = j.pts[n][q]; if (v != null) (w.pts[n].g ??= {})[i] = v } });
  } catch { /* senza segnalazioni il segnale resta zero */ } })));
  clearTimeout(stop);
}
async function weather(d) {
  // Oltre 7 giorni fa si usa l'archivio storico. Finestre corte: il servizio gratuito conta giorni e punti.
  const t = today(), back = Math.round((day(t) - day(d)) / 864e5), old = back > 7, slot = old ? "cf.wa5" : "cf.wx5";
  const ok = w => w && !!w.old === old && w.days.indexOf(d) >= M.DAYS && (old || w.day === t && Date.now() - w.at < 6 * 36e5);
  if (ok(wx)) return wx;
  const c = store.get(slot, null); if (ok(c)) return c;
  const q = f => G.pts.map(f).join(), base = `latitude=${q(p => p[0])}&longitude=${q(p => p[1])}&elevation=${q(p => p[2])}&daily=precipitation_sum,temperature_2m_mean,temperature_2m_min&timezone=Europe%2FRome&models=ecmwf_ifs`;
  const end = plus(day(d), Math.min(10, back - 7));
  const u = old ? `https://archive-api.open-meteo.com/v1/archive?${base}&start_date=${iso(plus(day(d), -40))}&end_date=${iso(end)}` : `https://api.open-meteo.com/v1/forecast?${base}&past_days=45&forecast_days=${FC}`;
  try {
    const r = await fetch(u); if (!r.ok) throw Error(r.status === 429 ? "limite" : "HTTP " + r.status);
    const j = await r.json(), rd = a => a.map(x => x == null ? null : Math.round(x * 10) / 10);
    if (!Array.isArray(j) || j.length !== G.pts.length) throw Error("risposta incompleta");
    const w = { old, day: t, at: Date.now(), days: j[0].daily.time, pts: j.map(x => ({ p: rd(x.daily.precipitation_sum), t: rd(x.daily.temperature_2m_mean), n: rd(x.daily.temperature_2m_min) })) };
    await measured(w); store.set(slot, w); return w;
  } catch (e) { if (c && c.days.indexOf(d) >= M.DAYS) return { ...c, stale: true }; throw e }
}
const S = 8, gw = Math.ceil(G.w / S) + 1, gh = Math.ceil(G.h / S) + 1;
let coarse;
function prepare() {
  const i = wx.days.indexOf(date); if (i < M.DAYS) throw Error("mancano giorni di meteo");
  const s = wx.pts.map((w, j) => M.summary(w, i, G.pts[j][2])), keys = Object.keys(s[0]);
  const P = G.pts.map(p => [(p[1] + 180) / 360 * Z - G.ox, (1 - Math.asinh(Math.tan(p[0] * Math.PI / 180)) / Math.PI) / 2 * Z - G.oy]);
  coarse = Array.from({ length: gw * gh }, (_, q) => {
    const x = q % gw * S, y = (q / gw | 0) * S, o = {}; let W = 0; keys.forEach(k => o[k] = 0);
    const near = P.map((p, j) => [(p[0] - x) ** 2 + (p[1] - y) ** 2 + 4, j]).sort((a, b) => a[0] - b[0]).slice(0, 5);
    for (const [d2, j] of near) { const w = 1 / d2; W += w; for (const k of keys) o[k] += s[j][k] * w }
    for (const k of keys) o[k] /= W; return o;
  });
}
const wxAt = i => coarse[Math.round((i / G.w | 0) / S) * gw + Math.round(i % G.w / S)];
function best(i) {
  let b = null; const d = day(date);
  for (const k of M.SPECIES[sp]) { const h = grid.hab[k][i], m = eff === "bosco" || !coarse ? null : M.meteo(k, wxAt(i), grid.e[i] * 10, d), v = m ? h * m.v : h; if (!b || v > b.v) b = { k, h, m, v } }
  return b;
}
function paint() {
  A = new Float32Array(N); const x = cv.getContext("2d"), im = x.createImageData(G.w, G.h), by = new Map();
  for (let i = 0; i < N; i++) {
    if (!grid.t[i]) continue; const v = A[i] = best(i).v;
    if (v > .04) { const c = col(v); im.data.set([c[0], c[1], c[2], 90 + 165 * Math.min(1, v * 1.6)], i * 4) }
    if (grid.c[i] && grid.t[i] > 76) { let a = by.get(grid.c[i]); if (!a) by.set(grid.c[i], a = []); a.push([v, i]) }
  }
  x.putImageData(im, 0, 0);
  tops = [];
  for (const [c, a] of by) { if (a.length < 40) continue; a.sort((p, q) => q[0] - p[0]); const n = Math.min(60, a.length), t = a.slice(0, n), v = t.reduce((s, p) => s + p[0], 0) / 60; const e = t.map(p => grid.e[p[1]] * 10).sort((p, q) => p - q); tops.push({ c, v, lo: e[n * .1 | 0], hi: e[n * .9 | 0], at: ll(t[0][1]) }) }
  tops.sort((a, b) => b.v - a.v);
}
const km = (a, b) => map.distance(a, b) / 1000, pc = v => Math.round(v * 100);
function zones() {
  let t = tops.filter(z => z.v >= .1); $("near").disabled = !me;
  $("zn").textContent = t.length ? (eff === "bosco" ? "In base al solo bosco, senza meteo." : "Media dei boschi migliori di ogni comune, " + nice(day(date)) + ".") : "Nessun comune supera 10 in questa data. Prova un altro giorno, oppure passa a “Solo bosco adatto” nella scheda Mappa.";
  t = t.slice(0, 20); if (me && $("near").checked) t.sort((a, b) => km(me, a.at) - km(me, b.at));
  $("list").replaceChildren(...t.map(z => { const li = el("li"), b = el("button"), [n, p] = G.com[z.c - 1]; b.append(el("span", `${n} (${p})`), el("b", pc(z.v), "n"), el("small", `cerca tra ${z.lo} e ${z.hi} m` + (me ? `, a ${Math.round(km(me, z.at))} km in linea d'aria` : "") + closed(z.c))); b.onclick = () => { map.setView(z.at, 13); choose(z.at); tab("mappa") }; li.append(b); return li }));
}
const closed = c => day(date).getDay() === 3 && ["Calizzano", "Bardineto"].includes(G.com[c - 1]?.[0]) ? ". Mercoledì chiuso alla raccolta" : "";
const bar = (n, v, t) => { const d = el("div", null, "bar"), u = el("u"), b = el("b"); b.style.width = pc(v) + "%"; u.append(b); d.append(el("span", n), u, el("small", t)); return d };
function spot() {
  const s = $("spot"); if (!pick || !grid) return;
  const i = cell(...pick); if (i < 0 || !grid.c[i]) { s.replaceChildren(el("p", "Questo punto è fuori dalla zona coperta (province di Cuneo, Savona e Imperia).")); return }
  const b = best(i), e = grid.e[i] * 10, t = grid.t[i] / 255, [n, p] = G.com[grid.c[i] - 1], o = [el("h2", `${n} (${p}), ${e >= 2550 ? "oltre 2500" : "circa " + e} m`)];
  const g = el("p"); g.append(el("span", pc(b.v), "big"), " su 100" + (eff === "bosco" ? ", solo bosco" : "")); o.push(g);
  const q = info(i), sorts = [["castagno", q.ca], ["faggio", q.fa], ["abeti", q.ab], ["querce", q.qu], ["leccio", q.le], ["pini o larici", q.pi], ["altre latifoglie", q.al]].filter(x => x[1] >= .15).sort((x, y) => y[1] - x[1]).slice(0, 3).map(x => x[0]);
  const wood = t < .1 ? "poco o niente bosco" : `alberi sul ${pc(t)}%, ` + (sorts.length ? sorts.join(", ") : "fuori dai boschi delle carte regionali");
  o.push(bar("Bosco e quota", b.h, wood + (ROCK[q.ro] ? ". " + ROCK[q.ro] : "")));
  if (b.m) { const w = wxAt(i); o.push(bar("Pioggia", b.m.rain, `${Math.round(w.r20)} mm caduti tra 10 e 29 giorni prima` + (w.meas > .5 ? ", misurati" : "")), bar("Temperatura", b.m.temp * b.m.frost, `media ${b.m.t.toFixed(1).replace(".", ",")} °C in 20 giorni` + (b.m.frost < .9 ? ", con gelate recenti" : "")), bar("Stagione", b.m.sea, b.k === "estate" ? "porcini estivi e neri" : b.k === "ovuli" ? "ovuli reali" : "porcino d'autunno")); if (b.k === "autunno" && w.g) { const f = Math.exp(w.g); o.push(bar("Segnalazioni", Math.min(1, f / 2), f > 1.25 ? "più porcini del solito nei dintorni" : f < .8 ? "meno porcini del solito nei dintorni" : "porcini come al solito nei dintorni")) } }
  if (closed(grid.c[i])) o.push(el("p", "Il mercoledì qui la raccolta è chiusa.", "warn"));
  const a = el("a", "Apri in Google Maps"); a.href = `https://www.google.com/maps/search/?api=1&query=${pick[0].toFixed(5)},${pick[1].toFixed(5)}`; a.target = "_blank"; a.rel = "noopener"; o.push(el("p")); o.at(-1).append(a);
  s.replaceChildren(...o);
}
function choose(p) { pick = p; pickM ? pickM.setLatLng(p) : pickM = dot(p, "#b8410a").addTo(map); $("where").textContent = "Punto scelto: " + place(p); spot() }
const place = p => { const i = cell(...p); return i >= 0 && grid?.c[i] ? G.com[grid.c[i] - 1].join(" (") + `), ${grid.e[i] * 10} m` : p.map(x => x.toFixed(4)).join(", ") };
map.on("click", e => { choose([e.latlng.lat, e.latlng.lng]) });

function summaryMsg() {
  const mx = tops[0]?.v || 0, who = sp === "porcini" ? "porcini" : "ovuli reali", d = nice(day(date));
  if (eff === "bosco") return `Boschi adatti ${sp === "ovuli" ? "agli" : "ai"} ${who} per alberi, quota e terreno, senza contare il meteo.`;
  const s = Math.max(...M.SPECIES[sp].map(k => M.season(k, day(date))));
  let t = s < .15 ? `${d}: fuori stagione per ${sp === "ovuli" ? "gli" : "i"} ${who}. Guarda “Solo bosco adatto” per scegliere dove andare quando riparte.` : mx > .5 ? `${d}: condizioni molto buone, soprattutto a ${G.com[tops[0].c - 1][0]}.` : mx > .3 ? `${d}: condizioni discrete, le migliori a ${G.com[tops[0].c - 1][0]}.` : `${d}: condizioni scarse ovunque.`;
  if (wx?.stale) t += " Meteo non aggiornato: sei senza rete.";
  if (day(date) - day(today()) > 5 * 864e5) t += " La previsione così in avanti è incerta.";
  return t;
}
async function refresh() {
  const n = ++seq; $("day").value = date; $("day").max = iso(plus(new Date(), FC - 1)); $("day").min = "2015-01-01"; $("next").disabled = date >= $("day").max;
  document.querySelectorAll("#sp button").forEach(b => b.ariaPressed = b.dataset.v === sp); document.querySelectorAll("#ly button").forEach(b => b.ariaPressed = b.dataset.v === ly);
  if (!grid) return;
  let err = null; eff = ly;
  if (ly === "indice") {
    $("msg").textContent = "Scarico il meteo…";
    try { const w = await weather(date); if (n !== seq) return; wx = w; prepare() } catch (e) { if (n !== seq) return; err = e; coarse = null; eff = "bosco"; document.querySelectorAll("#ly button").forEach(b => b.ariaPressed = b.dataset.v === eff) }
  }
  paint(); zones(); spot();
  $("msg").textContent = err ? (err.message === "limite" ? "Il servizio meteo gratuito ha finito le richieste per ora" : "Non riesco a scaricare il meteo") + ", quindi mostro solo il bosco adatto. Tocca “Indice del giorno” per riprovare." : summaryMsg();
}
const go = d => { if (!d || d > $("day").max || d < $("day").min) return; date = d; refresh() };
$("day").onchange = e => go(e.target.value); $("prev").onclick = () => go(iso(plus(day(date), -1))); $("next").onclick = () => go(iso(plus(day(date), 1)));
$("sp").onclick = e => { const v = e.target.dataset.v; if (v) { sp = v; store.set("cf.sp", v); $("fs").value = v; refresh() } };
$("ly").onclick = e => { const v = e.target.dataset.v; if (v) { ly = v; refresh() } };
$("near").onchange = zones;
function tab(t) { document.querySelectorAll(".tabs button").forEach(b => b.ariaPressed = b.dataset.t === t); document.querySelectorAll("#sheet section").forEach(s => s.hidden = s.id !== t); $("sheet").scrollTop = 0 }
document.querySelector(".tabs").onclick = e => e.target.dataset.t && tab(e.target.dataset.t);
function locate(cb) {
  const no = () => { $("msg").textContent = $("fm").textContent = "Non riesco a leggere la posizione. Controlla che il GPS sia acceso e il permesso concesso." };
  if (!navigator.geolocation) return no();
  navigator.geolocation.getCurrentPosition(p => { me = [p.coords.latitude, p.coords.longitude]; meM ? meM.setLatLng(me) : meM = dot(me, "#1668c7").addTo(map); zones(); cb(me) }, no, { enableHighAccuracy: true, timeout: 15000 });
}
$("gps").onclick = () => locate(p => map.setView(p, 13)); $("here").onclick = () => locate(p => { map.setView(p, 14); choose(p) });

/* diario */
const good = r => r && Array.isArray(r.p) && r.p.length === 2 && r.p.every(Number.isFinite) && /^\d{4}-\d\d-\d\d$/.test(r.d) && M.SPECIES[r.s] && Number.isFinite(r.q);
const diary = () => { const a = store.get("cf.log", []); return Array.isArray(a) ? a.filter(good) : [] };
let undo = null;
function log() {
  const a = diary().sort((x, y) => y.d.localeCompare(x.d)); logs.clearLayers();
  a.forEach(r => dot(r.p, r.q ? "#3d7a35" : "#777").bindTooltip(`${r.q} ${r.s}, ${nice(day(r.d))}`).addTo(logs));
  $("log").replaceChildren(...a.map(r => { const li = el("li"), d = el("div"), x = el("button", "Elimina"); d.append(el("b", r.q ? `${r.q} ${r.s}` : `Niente ${r.s}`), el("br"), el("small", `${nice(day(r.d))} ${day(r.d).getFullYear()}, ${place(r.p)}` + (r.i != null ? `, indice ${r.i}` : "") + (r.n ? `. ${r.n}` : ""))); x.onclick = () => { undo = diary(); store.set("cf.log", undo.filter(y => y.id !== r.id)); log(); const b = el("button", "Annulla"); b.type = "button"; b.onclick = () => { store.set("cf.log", undo); $("fm").textContent = "Uscita ripristinata."; log() }; $("fm").replaceChildren("Uscita eliminata. ", b) }; li.append(d, x); return li }));
}
$("fd").value = today(); $("fd").max = today(); $("fs").value = sp;
$("f").onsubmit = e => {
  e.preventDefault(); if (!pick) { $("fm").textContent = "Scegli prima il punto sulla mappa."; return }
  const r = { id: Date.now().toString(36), p: pick, s: $("fs").value, q: Math.max(0, +$("fq").value), d: $("fd").value, n: $("fn").value.trim() };
  const i = cell(...pick); if (coarse && eff === "indice" && r.d === date && r.s === sp && i >= 0) r.i = pc(best(i).v);
  const ok = store.set("cf.log", [...diary(), r]); $("fm").textContent = ok ? "Uscita salvata." : "Non riesco a salvare su questo telefono."; if (ok) { $("fq").value = $("fn").value = ""; log() }
};
$("ex").onclick = async () => { const t = JSON.stringify(diary()); $("bk").value = t; try { await navigator.clipboard.writeText(t); $("fm").textContent = "Diario copiato." } catch { $("bk").select(); $("fm").textContent = "Seleziona il testo e copialo." } };
$("im").onclick = () => { try { const a = JSON.parse($("bk").value).filter(good), m = new Map([...diary(), ...a].map(r => [r.id, r])); store.set("cf.log", [...m.values()]); $("fm").textContent = `Ripristinate ${a.length} uscite.`; log() } catch { $("fm").textContent = "Il testo incollato non è un diario valido." } };

unpack().then(() => { refresh(); log() }).catch(() => $("msg").textContent = "Questo browser è troppo vecchio per aprire la mappa dei boschi. Aggiorna Chrome.");
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
