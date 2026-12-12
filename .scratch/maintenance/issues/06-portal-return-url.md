# Opraviť návratovú adresu zákazníckeho portálu

Status: needs-triage
Blocked by: —

## Zistenie

Pri [kontrole #07](../../dependency-upgrade/issues/07-review-test-coverage.md) sa zopakovala odchýlka z #05. Funkcia getURL v utils/helpers.ts ponechá na konci lomku a app/api/create-portal-link/route.ts pridá ďalšiu. Stripe tak dostane cestu `//member`. Dopad na presmerovanie v prehliadači zostáva neoverený.

## Akceptačné kritériá

- [ ] Návratová URL smeruje na rovnaký web a cestu `/member` pri základnej adrese s koncovou lomkou aj bez nej.
- [ ] Po oprave odstrániť podmienené preskočenie tejto kontroly.

## Overenie

Spustiť `STRICT_PAYMENTS=1 pnpm test tests/payment-sessions.test.ts -t "portal returns existing customers"`. Porovnať return_url simulovaného volania Stripe s očakávanou cestou.

## Comments
