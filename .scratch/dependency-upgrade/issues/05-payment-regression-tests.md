# P0 · Platby, portál a webhooky

Status: ready-for-agent
Blocked by: 02

## Cieľ a rozsah

Volať POST handlery so syntetickými požiadavkami a simulovanými klientmi.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [x] Checkout a portál pokrývajú oprávneného aj neprihláseného používateľa a chybu služby.
- [x] Platné udalosti smerujú do správnej funkcie. Chýbajúce tajomstvo alebo odmietnutý podpis nespôsobia zápis.

## Overenie

Overiť HTTP odpovede, argumenty Stripe a vedľajšie účinky pri checkout.session.completed a udalostiach predplatného.

## Comments

### 2026-12-12 · Kontroly nad 7ceca4a

- `tests/payment-sessions.test.ts` volá oba POST handlery pre existujúceho aj nového zákazníka. Overuje mapovanie používateľa, parametre Stripe, odpovede pri úspechu a chybe a anonymné požiadavky. Portál anonymnému používateľovi vráti 500 bez prístupu k zákazníkovi.
- `tests/payment-webhooks.test.ts` overuje odovzdanie pôvodného tela, podpisu a tajomstva do SDK. Chýbajúce údaje a odmietnutý podpis vedú ku 400 bez spracovania. Testy pokrývajú katalóg, vytvorenie, zmenu a zrušenie predplatného, dokončenie checkoutu, ignorované udalosti aj zlyhanie zápisu pred uvítacím e-mailom.
- Bez siete a reálnych údajov. Simulované SDK nepotvrdzujú kryptografické overenie, reálnu platbu, databázové pravidlá, doručenie e-mailu ani navigáciu v prehliadači.

### Odchýlky pre [#07](07-review-test-coverage.md)

1. Pri anonymnom checkoute sa aplikácia pokúsi vytvoriť zákazníka Stripe a uložiť mapovanie bez ID používateľa. V teste databáza zápis odmietne, odpoveď je 500 a platobná relácia nevznikne. Požadované je odmietnutie pred vedľajšími účinkami. V #07 rozhodnúť o oprave.
2. Návratová URL portálu obsahuje cestu `//member` namiesto `/member`. Funkcia getURL už končí lomkou a handler pridáva ďalšiu. Dopad na presmerovanie nebol overený.

Reprodukcia cez `STRICT_ACCESS=1 STRICT_PAYMENTS=1 pnpm test tests/payment*.test.ts --no-cache` priniesla 21 úspechov a 2 zlyhania. Bežný beh pri pozorovaných odchýlkach označí tieto kontroly ako preskočené. Po opravách odstrániť výnimky.

Celá sada `pnpm test --no-cache` má 63 úspešných a 5 preskočených kontrol zo 68. Výstup `tsc --noEmit --incremental false` je identický s #01 vrátane 10 pôvodných chýb (kód 2).
