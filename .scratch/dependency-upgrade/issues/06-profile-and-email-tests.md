# P1 · Registrácia, profil a uvítací e-mail

Status: ready-for-agent
Blocked by: 02

## Cieľ a rozsah

Otestovať dokončenie registrácie, úpravu profilu a odoslanie správy cez náhradu Resend.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [x] Overiť údaje profilu, súhlas, viditeľnosť e-mailu a chybu zápisu.
- [x] Overiť podmienky odoslania, adresáta a správanie pri chybe Resend.

## Overenie

Porovnať volania databázy a počet volaní e-mailového klienta v úspešných aj neúspešných prípadoch.

## Comments

### 2026-12-12 · Kontroly nad 61e4f30

- `tests/profile.test.ts` pridáva tri testy spoločnej akcie update. Registrácia ukladá profil, počet rokov ako číslo, súhlas a viditeľnosť e-mailu. Úprava s vlastnou rolou a bez checkboxov skryje e-mail a neposiela novú hodnotu súhlasu. Cieľ zápisu určuje relácia. Pri chybe databázy sa nevolá revalidatePath. Samotné uloženie profilu nespúšťa e-mail.
- `tests/payment-webhooks.test.ts` pridáva päť testov po dokončení checkoutu. Overujú jeden pokus o odoslanie po zápise, príjemcu, predmet, oslovenie a slovenský dátum z uloženého obdobia. Bez profilu alebo adresy sa správa neodosiela. Pri odmietnutom prísľube aj vrátenej chybe Resend webhook potvrdí prijatie HTTP 200. Vrátenú chybu aplikácia ďalej nespracuje.
- Simulované sú SDK, relácia a revalidácia. FormData predstavuje vstup serverovej akcie. Testy neoverujú vykreslenie formulárov, povinnosť súhlasu v prehliadači, presmerovanie na /member, zobrazenie potvrdenia, skutočné uloženie ani doručenie e-mailu.

Prešlo všetkých 8 nových testov. Celá sada `pnpm test --no-cache` má 71 úspešných a 5 preskočených zo 76. Pri `TZ=UTC STRICT_ACCESS=1 STRICT_DATES=1 STRICT_PAYMENTS=1 pnpm test --no-cache` zlyhalo iba päť známych kontrol z #03–05. Výstup `tsc --noEmit --incremental false` je identický s #01 vrátane 10 pôvodných chýb (kód 2).

Ďalší krok je [spoločné vyhodnotenie #07](07-review-test-coverage.md). Aktualizácie zostávajú blokované do výslovného schválenia.
