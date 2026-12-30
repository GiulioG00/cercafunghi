"""Segnalazioni recenti di porcini su iNaturalist, confrontate con quanta gente segnala funghi legnosi e licheni.

Uso: python segnalazioni.py cartella
Per ogni punto meteo dell'app e giorno scrive ln((porcini + 1) / (attesi + 1)), contando le segnalazioni
da 9 a 2 giorni prima, con peso exp(-distanza / 100 km). Zero vuol dire "come al solito". Metodo in README.md.
"""
import datetime as dt, json, math, os, sys, time, urllib.parse, urllib.request

API = "https://api.inaturalist.org/v1/observations?"
PORCINI, ALTRI = "48701,335942,350216,333772", "47380,57519,54743"
RIQUADRO = dict(swlat=40, swlng=3, nelat=48, nelng=13)
# punto: latitudine, longitudine, rapporto normale porcini / altri (maggio-novembre 2024-2026)
PUNTI = {0: (43.8, 7.54, 0.0192), 1: (43.8, 7.7, 0.0199), 2: (43.915, 7.54, 0.0199), 3: (43.915, 7.7, 0.0206), 4: (43.915, 7.86, 0.0212), 5: (43.915, 8.02, 0.0222), 6: (44.03, 7.7, 0.0212), 7: (44.03, 7.86, 0.0221), 8: (44.03, 8.02, 0.0228), 9: (44.03, 8.18, 0.0234), 10: (44.145, 7.38, 0.0202), 11: (44.145, 7.54, 0.021), 12: (44.145, 7.7, 0.0219), 13: (44.145, 7.86, 0.0227), 14: (44.145, 8.02, 0.0233), 15: (44.145, 8.18, 0.0239), 16: (44.145, 8.34, 0.0243), 17: (44.26, 7.06, 0.019), 18: (44.26, 7.22, 0.0198), 19: (44.26, 7.38, 0.0206), 20: (44.26, 7.54, 0.0216), 21: (44.26, 7.7, 0.0224), 22: (44.26, 7.86, 0.0231), 23: (44.26, 8.02, 0.0237), 24: (44.26, 8.18, 0.0242), 25: (44.26, 8.34, 0.0247), 26: (44.375, 6.9, 0.0185), 27: (44.375, 7.06, 0.0194), 28: (44.375, 7.22, 0.0201), 29: (44.375, 7.38, 0.0209), 30: (44.375, 7.54, 0.0219), 31: (44.375, 7.7, 0.0226), 32: (44.375, 7.86, 0.0233), 33: (44.375, 8.02, 0.0239), 34: (44.375, 8.18, 0.0245), 35: (44.375, 8.34, 0.025), 36: (44.375, 8.5, 0.0255), 37: (44.49, 6.9, 0.0189), 38: (44.49, 7.06, 0.0198), 39: (44.49, 7.22, 0.0205), 40: (44.49, 7.38, 0.0213), 41: (44.49, 7.54, 0.0219), 42: (44.49, 7.7, 0.0227), 43: (44.49, 7.86, 0.0235), 44: (44.49, 8.02, 0.0241), 45: (44.49, 8.18, 0.0247), 46: (44.49, 8.34, 0.0252), 47: (44.49, 8.5, 0.0255), 48: (44.49, 8.66, 0.0262), 49: (44.605, 7.06, 0.0203), 50: (44.605, 7.22, 0.0211), 51: (44.605, 7.38, 0.0219), 52: (44.605, 7.54, 0.0224), 53: (44.605, 7.7, 0.023), 54: (44.605, 7.86, 0.0237), 55: (44.605, 8.02, 0.0243), 56: (44.605, 8.18, 0.0248), 57: (44.72, 7.06, 0.0209), 58: (44.72, 7.22, 0.0219), 59: (44.72, 7.38, 0.0225), 60: (44.72, 7.54, 0.0229), 61: (44.72, 7.7, 0.0234), 62: (44.72, 7.86, 0.024), 63: (44.72, 8.02, 0.0245), 64: (44.72, 8.18, 0.025), 65: (44.835, 7.86, 0.0242)}


def scarica(taxa, da):
    o, ultimo = [], 0
    while True:
        q = dict(RIQUADRO, taxon_id=taxa, quality_grade="research,needs_id", d1=da, per_page=200, order_by="id", order="asc", id_above=ultimo)
        r = urllib.request.Request(API + urllib.parse.urlencode(q), headers={"User-Agent": "cercafunghi/1.0"})
        for prova in range(3):
            try:
                j = json.load(urllib.request.urlopen(r, timeout=60))["results"]
                break
            except OSError:
                if prova == 2:
                    raise
                time.sleep(10)
        for x in j:
            if x.get("location") and x.get("observed_on"):
                la, lo = map(float, x["location"].split(","))
                o.append((la, lo, dt.date.fromisoformat(x["observed_on"])))
        if len(j) < 200:
            return o
        ultimo = j[-1]["id"]
        time.sleep(1)


def main(out):
    oggi = dt.date.today()
    da = oggi - dt.timedelta(days=20)
    por, alt = scarica(PORCINI, da), scarica(ALTRI, da)
    print("segnalazioni degli ultimi 20 giorni:", len(por), "porcini,", len(alt), "altri")
    if not alt:
        raise SystemExit("iNaturalist non ha dato risultati")
    valori = {}
    for k, (la, lo, base) in PUNTI.items():
        R, Q = {}, {}
        for a, o, g in por:
            km = math.hypot((a - la) * 111.2, (o - lo) * 111.2 * math.cos(math.radians(la)))
            if km < 400:
                R[g] = R.get(g, 0) + math.exp(-km / 100)
        for a, o, g in alt:  # al centro del grado, come nella taratura
            km = math.hypot((math.floor(a) + .5 - la) * 111, (math.floor(o) + .5 - lo) * 79)
            Q[g] = Q.get(g, 0) + math.exp(-km / 100)
        for n in range(-10, 10):
            t = oggi + dt.timedelta(days=n)
            fin = [t - dt.timedelta(days=u) for u in range(2, 10)]
            valori[t, k] = round(math.log((sum(R.get(x, 0) for x in fin) + 1) / (sum(Q.get(x, 0) for x in fin) * base + 1)), 2)
    for anno in sorted({t.year for t, _ in valori}):
        f = os.path.join(out, f"{anno}-segn.json")
        d = json.load(open(f)) if os.path.exists(f) else {"fino": f"{anno}-01-01", "pts": {str(k): [] for k in PUNTI}}
        for (t, k), v in valori.items():
            if t.year == anno:
                s, i = d["pts"][str(k)], (t - dt.date(anno, 1, 1)).days
                s.extend([None] * (i + 1 - len(s)))
                s[i] = v
                d["fino"] = max(d["fino"], t.isoformat())
        json.dump(d, open(f, "w"), separators=(",", ":"))


if __name__ == "__main__":
    main(sys.argv[1])
