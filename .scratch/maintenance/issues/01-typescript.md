# Odstrániť ignorovanie typových chýb

Status: ready-for-agent
Blocked by: —

## Cieľ a rozsah

Vyhodnotiť pôvodné chyby a odstrániť ignoreBuildErrors po ich oprave.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [x] Build kontroluje typy bez výnimky.

## Overenie

Spustiť tsc --noEmit a produkčný build.

## Comments

### 2026-12-12 · Vyriešené

Posledná chyba TS2322 bola nepodporovaný atribút placeholder na select v CardJob. Prázdna voľba „Vyber si rolu“ ostala. Odstránené ignoreBuildErrors. Samostatné tsc --noEmit --incremental false prešlo aj po builde. Produkčný build v čistej offline inštalácii so syntetickými hodnotami dokončil kontrolu TypeScriptu a skončil s kódom 0. Po všetkých troch opravách prešlo 91 z 91 testov v UTC aj Europe/Bratislava. Lint bez chýb, dve pôvodné upozornenia na img.
