# Migrovať autentifikáciu na @supabase/ssr

Status: ready-for-agent
Blocked by: 08

## Cieľ a rozsah

Nahradiť auth helpers v klientovi, middleware, callbacku, API a serverových akciách. Zachovať formuláre.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [ ] Server overuje identitu pri autorizácii cez getUser().
- [ ] Obnova cookies a presmerovania sú pokryté testami. Bez zmien schémy a vzdialeného projektu.

## Overenie

Skontrolovať odstránenie starých importov, zopakovať kontroly z #08 a preveriť zamietnutie neoverenej identity.

## Comments
