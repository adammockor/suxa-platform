# Pripraviť Vitest

Status: ready-for-agent
Blocked by: 01

## Cieľ a rozsah

Pridať kompatibilný Vitest, skript test, aliasy a izolované náhrady Supabase, Stripe a Resend pred importom klientov.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [ ] Testy nepotrebujú .env.local, Docker, sieť ani skutočné kľúče.
- [ ] Produkčné verzie ostávajú rovnaké. Zásahy do aplikácie sú minimálne a zdôvodnené.

## Overenie

Spustiť pnpm test dvakrát s čistým stavom a skontrolovať rozdiel lock súboru.

## Comments
