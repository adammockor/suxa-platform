# Preveriť prevod časov predplatného zo Stripe

Status: needs-triage
Blocked by: —

## Zistenie

Pri [teste synchronizácie](../../dependency-upgrade/issues/04-membership-regression-tests.md) sa v UTC čas 86400 sekúnd zapísal ako 1970-01-02T00:30:00Z namiesto polnoci. Rovnaký posun nastal pri konci obdobia. Funkcia toDateTime v utils/helpers.ts vychádza z 00:30 UTC a používa lokálne setSeconds. Veľkosť odchýlky môže závisieť aj od časového pásma.

Chyba môže posunúť zobrazený dátum pri hranici dňa. Dopad na existujúce údaje ani účtovanie v Stripe nebol overený.

## Akceptačné kritériá

- [ ] Pri samostatne schválenej oprave zachovať presný okamih vrátane prechodov letného času.
- [ ] Odstrániť výnimku STRICT_DATES a overiť UTC aj Europe/Bratislava.

## Overenie

Spustiť `TZ=UTC STRICT_DATES=1 pnpm test tests/membership-sync.test.ts` a porovnať čas v simulovanom zápise so vstupom Stripe. Bez zásahu do uložených dát.

## Comments
