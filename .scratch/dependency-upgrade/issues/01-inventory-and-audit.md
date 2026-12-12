# Inventár a východiskový audit

Status: ready-for-agent
Blocked by: —

## Cieľ a rozsah

Zmapovať stránky, akcie, API a scenáre anonymného používateľa, prihláseného používateľa a člena.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [ ] Priradiť P0/P1 k #03–06 a uviesť očakávaný výsledok aj zdroj v kóde.
- [ ] Zaznamenať Node, pnpm, inštaláciu podľa pôvodného lock súboru, build, samostatné tsc --noEmit a audit produkčných aj všetkých závislostí.

## Overenie

Porovnať inventár s app/, middleware.ts a utils/. Oddeliť chyby od kontrol, ktoré sa nedali spustiť.

## Comments
