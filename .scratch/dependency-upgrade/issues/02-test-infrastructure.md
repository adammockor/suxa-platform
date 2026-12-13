# Pripraviť Vitest

Status: ready-for-agent
Blocked by: 01

## Cieľ a rozsah

Pridať kompatibilný Vitest, skript test, aliasy a izolované náhrady Supabase, Stripe a Resend pred importom klientov.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [x] Testy nepotrebujú .env.local, Docker, sieť ani skutočné kľúče.
- [x] Produkčné verzie ostávajú rovnaké. Zásahy do aplikácie sú minimálne a zdôvodnené.

## Overenie

Spustiť pnpm test dvakrát s čistým stavom a skontrolovať rozdiel lock súboru.

## Comments

### 2026-12-12 · Dokončené nad e45aac0

- Node 26.14.0, pnpm 10.19.0, Vitest 4.1.12 ako vývojová závislosť. Inštalácia bez skriptov neposkytuje binárku Supabase CLI. Testy ju nepoužívajú.
- `pnpm test --no-cache` v dvoch samostatných procesoch bez .env.local prešlo dvakrát (4/4). Testy overujú alias @/, zapojenie klientov a reset volaní aj implementácií. Kontrolný beh bez resetu zlyhal v druhom prípade.
- `tsc --noEmit --incremental false` skončilo s kódom 2. Výstup je identický s #01 vrátane všetkých 10 pôvodných chýb.
- Lock súbor má iba prírastky pre Vitest a jeho strom. Produkčné závislosti a aplikačný kód ostali bez zmien.

Pre #03–06 pridávať súbory `tests/**/*.test.ts`. Importovať náhrady z `@/tests/clients` a odpovede nastavovať pre každý test samostatne. `admin` je oddelený od používateľského `supabase`. Nastavenie v `tests/setup.ts` nahrádza SDK pred importom aplikácie a odmieta neočakávaný fetch už pri importe. Nie je to systémové blokovanie siete. Scenáre P0/P1 ešte nie sú overené.

Po kontrole kódu pribudol piaty test na fetch pri importe aj počas testu. Pôvodný beforeEach pri importe nestačil. Po oprave prešlo 5/5 v oboch behoch bez cache.
