# Bezpečnostná aktualizácia členskej platformy SUXA

Platforma je v údržbe. Zachovať používateľské rozhranie a správanie vrátane členstva, platieb a e-mailov. Bezpečnostné opravy majú prednosť aj vtedy, keď vyžadujú migráciu. Bez nových funkcií, zmien databázy, Stripe API verzie či konfigurácie externých služieb.

## Postup

Najprv zachytiť správanie pôvodnej verzie. Pred schválením #07 povoliť len zmeny potrebné na testovanie. Inštalácie a prístup k externým službám vyžadujú samostatné povolenie podľa pravidiel projektu. Po každej aktualizácii zopakovať rovnaké testy, build, typovú kontrolu a audit. Zaznamenať výsledky a odchýlky do príslušného issue.

**Po #06 zastaviť.** #07 uzavrieť až po výslovnom súhlase používateľa s pokrytím a výsledkami. Dovtedy nezačať #08 až #11.

## Hranice overenia

Vitest so simulovanými službami a syntetickými dátami. Bez Playwrightu, screenshotov, reálnych integrácií a P2. Pri každom P0 a P1 rozlíšiť overené správanie od predpokladov. Testy servera nepotvrdzujú vzhľad, funkčnosť prehliadača ani produkčné integrácie. Neoverené časti uviesť pri hodnotení výsledku.

Nesúvisiace chyby zapísať do [údržby](../maintenance/spec.md). Známe bezpečnostné chyby nepreberať ako očakávané správanie.

## Úlohy

- [01 · Inventár a východiskový audit](issues/01-inventory-and-audit.md)
- [02 · Pripraviť Vitest](issues/02-test-infrastructure.md)
- [03 · P0 · Prihlásenie, odhlásenie a prístup](issues/03-auth-regression-tests.md)
- [04 · P0/P1 · Životný cyklus členstva](issues/04-membership-regression-tests.md)
- [05 · P0 · Platby, portál a webhooky](issues/05-payment-regression-tests.md)
- [06 · P1 · Registrácia, profil a uvítací e-mail](issues/06-profile-and-email-tests.md)
- [07 · Aj s používateľom vyhodnotiť pokrytie](issues/07-review-test-coverage.md)
- [08 · Aktualizovať kompatibilné závislosti](issues/08-compatible-updates.md)
- [09 · Migrovať autentifikáciu na @supabase/ssr](issues/09-supabase-migration.md)
- [10 · Prejsť na Next.js 16 a React 19](issues/10-nextjs-react-migration.md)
- [11 · Vyhodnotiť výsledok aktualizácie](issues/11-final-verification.md)
