# Aktualizovať kompatibilné závislosti

Status: ready-for-agent
Blocked by: 07

## Cieľ a rozsah

Po schválení #07 zafixovať podporovaný Node LTS a pnpm. Aktualizovať kompatibilné patch a minor verzie vrátane nepriamych závislostí.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [ ] Bez nesúvisiacich migrácií. Stripe a Resend ponechať v rovnakej major verzii, pokiaľ bezpečnosť alebo kompatibilita nevyžaduje zmenu.
- [ ] Zdokumentovať zostávajúce nálezy a ich dosah.

## Overenie

Overiť inštaláciu s --frozen-lockfile a porovnať testy, build, typy a audit s #01 a #07.

## Comments
