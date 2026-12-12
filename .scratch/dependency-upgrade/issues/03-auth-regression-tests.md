# P0 · Prihlásenie, odhlásenie a prístup

Status: ready-for-agent
Blocked by: 02

## Cieľ a rozsah

Pokryť callback, prácu s reláciou a rozhodovanie o prístupe v serverových funkciách.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [x] Overiť presmerovania po prihlásení a registrácii aj chýbajúci kód.
- [x] Overiť stav po odhlásení, neprítomnú reláciu a odmietnutie neoprávnených operácií.

## Overenie

Simulovať výsledky autentifikácie a kontrolovať odpovede aj absenciu chránených zápisov. Označiť nepokryté kroky UI.

## Comments

### 2026-12-12 · Regresné testy nad 3ce7294

Kontroly sú implementované. Dve bezpečnostné očakávania súčasná aplikácia nespĺňa. Pred rozhodnutím v [#07](07-review-test-coverage.md) ich vyhodnotiť samostatne.

- `tests/auth-callback.test.ts` volá GET s NextRequest. Overuje výmenu kódu, 307 na / alebo /registration, obidve vetvy bez kódu a pokračovanie middleware bez relácie.
- `tests/auth-access.test.ts` volá serverové stránky so simulovanými dátami. Overuje anonymný prístup, chýbajúci profil, členstvo, ponuky dashboardu a zákaz zápisu cez update po strate relácie. Simulované sú aj cookies, React cache a presmerovanie stránok.
- Bez prehliadača sa neoverilo kliknutie na odhlásenie, signOut, obnova UI, doručenie odkazu ani skutočná zmena cookies. Stav po odhlásení predstavuje nasledujúca požiadavka bez relácie. Živé Supabase, databázové pravidlá a výsledok reálneho zápisu ostávajú neoverené.

### Odchýlky pre #07

Pri prvom behu ako bežné testy obe kontroly zlyhali presne na jednom neočakávanom volaní. Sú označené `test.fails`, aby oprava upozornila na potrebu odstrániť tento príznak. Pri zmene správania overiť aj dôvod zlyhania.

1. Anonymný dashboard presmeruje na /signin, ale už spustil čítanie cez admin.from. Test nepreukazuje sprístupnenie zoznamu návštevníkovi.
2. Ak relácia obsahuje používateľa a overenie identity by ho odmietlo, update napriek tomu zavolá databázový zápis. Simulované odmietnutie databázou vedie k odpovedi error. Pri úplne chýbajúcej relácii sa zápis správne nespustí.

`pnpm test --no-cache` nad celou sadou priniesol 27 úspešných testov a 2 očakávané zlyhania (29 spolu). Z toho #03 pridáva 22 úspešných a 2 očakávané zlyhania. Výstup `tsc --noEmit --incremental false` sa presne zhoduje s #01 (10 pôvodných chýb, návratový kód 2).
