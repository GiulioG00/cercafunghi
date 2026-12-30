# Cercafunghi

Mappa dei boschi adatti a porcini e ovuli reali nelle province di Cuneo, Savona e Imperia, con un indice giornaliero da 0 a 100 calcolato dal meteo recente. L'indice non è una probabilità.

## Come è tarato l'indice

- **Meteo:** ritrovamenti datati di porcini e ovuli (GBIF, 2005-2026) confrontati con altri giorni negli stessi posti, usando il meteo ERA5. Il porcino d'autunno è tarato su Nord Italia e Francia sud-est (1.131 ritrovamenti); porcini estivi e ovuli anche su Svizzera, Spagna, resto della Francia, Austria e Appennino (3.532 e 850), con la stagione stimata a parte per le nostre zone.
- **Verifica su dati mai visti:** i parametri precedenti, provati su oltre 8.000 ritrovamenti in zone non usate per ricavarli, mettono il giorno del ritrovamento sopra un giorno qualsiasi tra maggio e novembre nel 77% dei confronti per il porcino d'autunno, nel 75% per gli estivi e nell'83% per gli ovuli.
- **Abitudini di chi cerca:** confrontando solo con giorni in cui qualcuno segnalava funghi legnosi o licheni, visibili tutto l'anno, le percentuali scendono a 73%, 73% e 82%. Sono la stima più onesta di quanto conta il meteo insieme alla stagione. Ritarare in questo modo cambia pochissimo l'indice.
- **Zone nuove:** rispetto alla sola taratura locale, su anni tenuti fuori, il guadagno è di 0,5 punti per gli estivi e 0,4 per gli ovuli. Per il porcino d'autunno nella zona vicina non c'è guadagno, quindi resta quello di prima.
- **Bosco:** tipi di bosco dalle carte forestali regionali (Piemonte 2016, Liguria 1:10.000 ed. 2025) e rocce dalla carta litologica ISPRA 1:100.000. Gli alberi fuori dai boschi mappati, come noccioleti e pioppeti, contano poco. Nella zona dell'app l'area sotto la curva rispetto ai luoghi di altri funghi passa da 0,64 a 0,69 per il porcino d'autunno, da 0,69 a 0,71 per gli estivi e da 0,75 a 0,80 per gli ovuli, ma i luoghi sono solo 14, 10 e 6: è un indizio, non una prova.
- **Roccia:** calcari, marne e ofioliti abbassano l'indice dei porcini. Su 218 e 77 luoghi in Italia l'area passa da 0,72 a 0,73 (autunno) e da 0,68 a 0,70 (estivi). I pesi sono stati scelti guardando gli stessi dati. Per gli ovuli non aiuta e non è usata.
- **Pioggia stimata:** previsioni e archivio usano sempre lo stesso modello, ECMWF IFS. Tra maggio e novembre, su dieci anni di pluviometri piemontesi, è alla pari o meglio degli altri modelli provati (ERA5, ICON-D2, ICON-2I) e dà il 90% della pioggia di ERA5 (fattore 1,1) e 0,5 °C in meno, che vengono corretti. Prima si usavano un fattore 1,4, ricavato da due soli periodi, e per i giorni recenti un modello che dà più pioggia.
- **Pioggia misurata:** ogni giorno `.github/workflows/pioggia.yml` salva sul ramo `dati` quella dei pluviometri di Arpa Piemonte (griglia NWIOI, fattore 1,3) e, per Liguria e confini, quella che unisce radar e pluviometri della Protezione Civile (Radar-DPC, disponibile dal 14 maggio 2026). Sui ritrovamenti piemontesi la pioggia di Arpa porta l'area da 0,75 a 0,77 (71 porcini d'autunno) e da 0,72 a 0,74 (37 estivi). Quella della Protezione Civile è troppo recente per una prova sui ritrovamenti: nel 2026 la stima se ne scostava in media del 31% in Liguria, anche dopo la correzione di scala.
- **Provati e scartati:** umidità e temperatura del suolo (nessun guadagno per i porcini, da 0,85 a 0,86 per gli ovuli), esposizione e pendenza (nessun effetto distinguibile dal caso), pioggia del solo radar 2014-2025 (peggiora: da 0,80 a 0,77 per il porcino d'autunno) e pioggia con dettaglio di 5 km invece di 25 (nessuna differenza).
- **Limiti:** poche segnalazioni nella zona dell'app (56 usate per il meteo) e stagione influenzata da quando la gente cerca funghi.

Sito statico, senza server: il diario delle uscite resta nel browser di chi lo usa.

Fai sempre controllare i funghi all'ispettorato micologico dell'ASL prima di mangiarli.

Dati: Open-Meteo (CC BY 4.0), ESA WorldCover 2021 (CC BY 4.0), Terrain Tiles, confini openpolis, ritrovamenti GBIF, Carta forestale Regione Piemonte 2016 (CC BY 4.0), Carta dei tipi forestali Regione Liguria 2025, Carta litologica ISPRA (CC BY 4.0), pioggia Arpa Piemonte NWIOI (CC BY 4.0), pioggia Radar-DPC del Dipartimento della Protezione Civile (CC BY-SA 4.0, come i file `*-dpc.json` derivati), archivio radar IT-DPC-SRI (CC BY 4.0), mappe OpenStreetMap e OpenTopoMap (CC BY-SA). Mappa interattiva: Leaflet (BSD-2-Clause).
