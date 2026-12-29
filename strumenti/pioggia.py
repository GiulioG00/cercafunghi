"""Pioggia giornaliera misurata dai pluviometri di Arpa Piemonte (griglia NWIOI, CC BY 4.0).

Uso: python pioggia.py file.nc cartella [primo_anno]
Scrive un file AAAA.json per anno: {"fino": ultimo giorno, "pts": {indice punto app: [mm dal 1 gennaio]}}
"""
import datetime as dt, json, math, os, sys
from scipy.io import netcdf_file

# indice del punto meteo dell'app: riga e colonna della cella NWIOI che lo contiene (solo dentro il Piemonte)
CELLE = {7: (0, 10), 10: (1, 7), 11: (1, 8), 12: (1, 9), 13: (1, 10), 17: (2, 4), 18: (2, 5), 19: (2, 7), 20: (2, 8), 21: (2, 9), 22: (2, 10), 23: (2, 12), 26: (2, 3), 27: (2, 4), 28: (2, 5), 29: (2, 7), 30: (2, 8), 31: (2, 9), 32: (2, 10), 33: (2, 12), 37: (3, 3), 38: (3, 4), 39: (3, 5), 40: (3, 7), 41: (3, 8), 42: (3, 9), 43: (3, 10), 44: (3, 12), 45: (3, 13), 46: (3, 14), 49: (4, 4), 50: (4, 5), 51: (4, 7), 52: (4, 8), 53: (4, 9), 54: (4, 10), 55: (4, 12), 56: (4, 13), 57: (5, 4), 58: (5, 5), 59: (5, 7), 60: (5, 8), 61: (5, 9), 62: (5, 10), 63: (5, 12), 64: (5, 13), 65: (6, 10)}
G0 = dt.date(1957, 12, 1)


def main(nc, out, primo):
    f = netcdf_file(nc, "r", mmap=True)
    t, la, lo, p = (f.variables[k] for k in ("time", "lat", "lon", "prec"))
    u = t.units.decode()
    if not u.startswith("days since 1957-12-1") or abs(la[0] - 44.0625) > .01 or abs(lo[0] - 6.5625) > .01:
        raise SystemExit("La griglia di Arpa e' cambiata: controllare CELLE")
    n = p.shape[0]
    ultimo = G0 + dt.timedelta(days=int(t[n - 1]))
    if int(t[n - 1]) - int(t[0]) != n - 1:
        raise SystemExit("Giorni mancanti nella serie di Arpa")
    os.makedirs(out, exist_ok=True)
    for a in range(primo, ultimo.year + 1):
        i = (dt.date(a, 1, 1) - G0).days - int(t[0])
        j = min(n, (dt.date(a + 1, 1, 1) - G0).days - int(t[0]))
        b = p[i:j]
        num = lambda x: round(max(0, float(x)), 1) if math.isfinite(x) and x < 2000 else None
        d = {"fino": (dt.date(a, 1, 1) + dt.timedelta(days=j - i - 1)).isoformat(), "pts": {k: [num(x) for x in b[:, r, c]] for k, (r, c) in CELLE.items()}}
        with open(os.path.join(out, f"{a}.json"), "w") as g:
            json.dump(d, g, separators=(",", ":"))
    print("aggiornato fino al", ultimo)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else dt.date.today().year - 1)
