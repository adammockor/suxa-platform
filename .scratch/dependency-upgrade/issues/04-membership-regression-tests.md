# P0/P1 · Životný cyklus členstva

Status: ready-for-agent
Blocked by: 02

## Cieľ a rozsah

Otestovať synchronizáciu predplatného a výber členstva pre zobrazenie.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [x] P0 pokrýva vytvorenie, aktualizáciu a zrušenie predplatného.
- [x] P1 rozlišuje active, trialing, ukončené a chýbajúce členstvo.

## Overenie

Porovnať simulované zápisy a výsledok getSubscription s inventárom vrátane priradenia k používateľovi.

## Comments

### 2026-12-12 · Kontroly nad 2ae2a0b

- P0 v `tests/membership-sync.test.ts` overuje mapovanie zákazníka, načítanie zo Stripe, zápis stavu vrátane plánovaného a dokončeného zrušenia, podmienky prenosu fakturačných údajov a zastavenie pri chýbajúcom zákazníkovi či chybe zápisu.
- P1 v `tests/membership-selection.test.ts` overuje výber active a trialing, vylúčenie canceled, chýbajúce údaje a chybu čítania. Adresár žiada iba active od najnovšieho obdobia a načíta e-mail iba pri súhlase.
- Simulované sú SDK a serverový kontext. Testy neoverujú skutočnú databázu, jej prístupové pravidlá, Stripe, načítanie ponuky aktívnych produktov a cien na /member, UI ani smerovanie udalostí cez webhook (#05).

V bežnom behu #04 prešlo 15 zo 16 testov. Pri presne známom posune časov sa kontrola označí ako preskočená. V prísnom režime zlyhala na rozdiele +30 minút v UTC. Reprodukciu a dopad sleduje [údržba 05](../../maintenance/issues/05-stripe-timestamps.md). Zahrnúť do vyhodnotenia #07.

Celá sada `pnpm test --no-cache` má 42 úspešných a 3 preskočené kontroly vrátane dvoch z #03. Výstup `tsc --noEmit --incremental false` sa presne zhoduje s #01 (10 pôvodných chýb, kód 2).
