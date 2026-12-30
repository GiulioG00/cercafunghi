"""Pioggia giornaliera da radar e pluviometri (Radar-DPC, prodotto CUM24, CC BY-SA 4.0) nei punti fuori dal Piemonte.

Uso: python fusione.py cartella [cartella_tif]
Aggiorna AAAA-dpc.json per l'anno in corso e quello prima, riempiendo i giorni che mancano negli ultimi 60.
Se il servizio non risponde i giorni restano vuoti e l'app usa la stima di Open-Meteo.
"""
import datetime as dt, io, json, os, sys, urllib.error, urllib.request
import numpy as np, tifffile

# indice del punto meteo dell'app: latitudine e longitudine (quelli senza griglia Arpa)
PUNTI = {0: (43.8, 7.54), 1: (43.8, 7.7), 2: (43.915, 7.54), 3: (43.915, 7.7), 4: (43.915, 7.86), 5: (43.915, 8.02), 6: (44.03, 7.7), 8: (44.03, 8.02), 9: (44.03, 8.18), 14: (44.145, 8.02), 15: (44.145, 8.18), 16: (44.145, 8.34), 24: (44.26, 8.18), 25: (44.26, 8.34), 34: (44.375, 8.18), 35: (44.375, 8.34), 36: (44.375, 8.5), 47: (44.49, 8.5), 48: (44.49, 8.66)}
API = "https://radar-api.protezionecivile.it/downloadProduct"
UTC = dt.timezone.utc


def scarica(giorno):  # cumulata di 24 ore che finisce alle 00 UTC del giorno dopo
    fine = dt.datetime(giorno.year, giorno.month, giorno.day, tzinfo=UTC) + dt.timedelta(days=1)
    q = json.dumps({"productType": "CUM24", "productDate": int(fine.timestamp() * 1000)}).encode()
    r = urllib.request.Request(API, q, {"Content-Type": "application/json", "Origin": "https://radar.protezionecivile.it"})
    j = json.load(urllib.request.urlopen(r, timeout=30))
    # il servizio arrotonda all'ora disponibile: si accetta solo la mezzanotte giusta
    if "url" not in j or f"{fine:%Y%m%d}0000" not in j["key"]:
        return None
    return urllib.request.urlopen(j["url"], timeout=60).read()


def leggi(b):
    with tifffile.TiffFile(io.BytesIO(b)) as t:
        p = t.pages[0]
        dx, dy = p.tags["ModelPixelScaleTag"].value[:2]
        x0, y0 = p.tags["ModelTiepointTag"].value[3:5]
        a = p.asarray().astype("f4")
    a[(a < 0) | (a > 1500)] = np.nan
    o = {}
    for k, (la, lo) in PUNTI.items():  # media su circa 11 x 12 km
        y, x = int((y0 - la) / dy), int((lo - x0) / dx)
        v = a[y - 5:y + 6, x - 7:x + 8]
        o[k] = round(float(np.nanmean(v)), 1) if np.isfinite(v).mean() > .5 else None
    return o


def main(out, tif=None):
    oggi = dt.datetime.now(UTC).date()
    for anno in (oggi.year - 1, oggi.year):
        f = os.path.join(out, f"{anno}-dpc.json")
        d = json.load(open(f)) if os.path.exists(f) else {"fino": f"{anno}-01-01", "pts": {str(k): [] for k in PUNTI}}
        g0, nuovi = dt.date(anno, 1, 1), 0
        g = g0 if tif else max(g0, oggi - dt.timedelta(days=60))
        while g < min(oggi, dt.date(anno + 1, 1, 1)):
            i = (g - g0).days
            for v in d["pts"].values():
                v.extend([None] * (i + 1 - len(v)))
            if all(v[i] is None for v in d["pts"].values()):
                try:
                    n = os.path.join(tif, f"{g:%Y%m%d}.tif") if tif else None
                    b = (open(n, "rb").read() if os.path.exists(n) else None) if tif else scarica(g)
                    if b:
                        for k, x in leggi(b).items():
                            d["pts"][str(k)][i] = x
                        d["fino"], nuovi = max(d["fino"], g.isoformat()), nuovi + 1
                except (urllib.error.URLError, OSError, ValueError, KeyError) as e:
                    print("salto", g, repr(e)[:120])
            g += dt.timedelta(days=1)
        if nuovi:
            json.dump(d, open(f, "w"), separators=(",", ":"))
        print(anno, "giorni aggiunti", nuovi, "fino al", d["fino"])


if __name__ == "__main__":
    main(*sys.argv[1:3])
