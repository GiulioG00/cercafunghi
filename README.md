# Cercafunghi

Mappa dei boschi adatti a porcini e ovuli reali nelle province di Cuneo, Savona e Imperia, con un indice giornaliero da 0 a 100 calcolato dal meteo recente. L'indice non è una probabilità.

## Come è tarato l'indice

- **Meteo:** 1.857 ritrovamenti datati di porcini e ovuli (GBIF, 2005-2026, Nord Italia e Francia sud-est) confrontati con altri giorni negli stessi posti, usando il meteo ERA5. Il giorno del ritrovamento supera un giorno qualsiasi tra maggio e novembre nel 77% dei confronti per i porcini e nell'87% per gli ovuli; con le soglie iniziali erano 72% e 81%.
- **Bosco:** tipi di bosco dalle carte forestali regionali (Piemonte 2016, Liguria 1:10.000 ed. 2025) e rocce dalla carta litologica ISPRA 1:100.000. Gli alberi fuori dai boschi mappati, come noccioleti e pioppeti, contano poco. Nella zona dell'app l'area sotto la curva rispetto ai luoghi di altri funghi passa da 0,64 a 0,69 per il porcino d'autunno, da 0,69 a 0,71 per gli estivi e da 0,75 a 0,80 per gli ovuli, ma i luoghi sono solo 14, 10 e 6: è un indizio, non una prova.
- **Roccia:** calcari, marne e ofioliti abbassano l'indice dei porcini. Su 218 e 77 luoghi in Italia l'area passa da 0,72 a 0,73 (autunno) e da 0,68 a 0,70 (estivi). I pesi sono stati scelti guardando gli stessi dati. Per gli ovuli non aiuta e non è usata.
- **Pioggia:** nei punti dentro il Piemonte e nei giorni passati si usa quella misurata dai pluviometri di Arpa (griglia NWIOI), aggiornata ogni giorno da `.github/workflows/pioggia.yml` sul ramo `dati`. Sui ritrovamenti piemontesi l'area passa da 0,75 a 0,77 (71 porcini d'autunno) e da 0,72 a 0,74 (37 estivi). Altrove resta la stima di Open-Meteo. I fattori che riportano le due fonti a ERA5 sono 1,3 per Arpa (rapporto mediano 0,75) e 1,4 per Open-Meteo (due soli periodi del 2026).
- **Provati e scartati:** umidità e temperatura del suolo (nessun guadagno per i porcini, da 0,85 a 0,86 per gli ovuli), esposizione e pendenza (nessun effetto distinguibile dal caso).
- **Limiti:** poche segnalazioni nella zona dell'app (56 usate per il meteo) e stagione influenzata da quando la gente cerca funghi.

Sito statico, senza server: il diario delle uscite resta nel browser di chi lo usa.

Fai sempre controllare i funghi all'ispettorato micologico dell'ASL prima di mangiarli.

Dati: Open-Meteo (CC BY 4.0), ESA WorldCover 2021 (CC BY 4.0), Terrain Tiles, confini openpolis, ritrovamenti GBIF, Carta forestale Regione Piemonte 2016 (CC BY 4.0), Carta dei tipi forestali Regione Liguria 2025, Carta litologica ISPRA (CC BY 4.0), pioggia Arpa Piemonte NWIOI (CC BY 4.0), mappe OpenStreetMap e OpenTopoMap (CC BY-SA). Mappa interattiva: Leaflet (BSD-2-Clause).
