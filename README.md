# Cercafunghi

Mappa dei boschi adatti a porcini e ovuli reali nelle province di Cuneo, Savona e Imperia, con un indice giornaliero da 0 a 100 calcolato dal meteo recente. L'indice non è una probabilità.

## Come è tarato l'indice

- **Meteo:** 1.857 ritrovamenti datati di porcini e ovuli (GBIF, 2005-2026, Nord Italia e Francia sud-est) confrontati con altri giorni negli stessi posti, usando il meteo ERA5. Il giorno del ritrovamento supera un giorno qualsiasi tra maggio e novembre nel 77% dei confronti per i porcini e nell'87% per gli ovuli; con le soglie iniziali erano 72% e 81%.
- **Bosco:** i luoghi dei ritrovamenti confrontati con quelli di altri funghi. L'area sotto la curva passa da 0,69 a 0,71 per il porcino d'autunno, da 0,65 a 0,67 per quelli estivi e da 0,75 a 0,83 per gli ovuli. Le soglie del bosco sono state scelte guardando gli stessi dati.
- **Limiti:** poche segnalazioni nella zona dell'app (56 usate per il meteo), stagione influenzata da quando la gente cerca funghi, suolo e specie degli alberi stimati. La pioggia della fonte usata dall'app è corretta con un fattore 1,4 ricavato da due soli periodi del 2026.

Sito statico, senza server: il diario delle uscite resta nel browser di chi lo usa.

Fai sempre controllare i funghi all'ispettorato micologico dell'ASL prima di mangiarli.

Dati: Open-Meteo (CC BY 4.0), ESA WorldCover 2021 (CC BY 4.0), Terrain Tiles, confini openpolis, ritrovamenti GBIF, specie degli alberi Bonannella e altri 2022, suolo SoilGrids (CC BY 4.0), mappe OpenStreetMap e OpenTopoMap (CC BY-SA). Mappa interattiva: Leaflet (BSD-2-Clause).
