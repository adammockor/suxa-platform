# Vyhodnotiť výsledok aktualizácie

Status: ready-for-agent
Blocked by: 10

## Cieľ a rozsah

Porovnať konečný stav s #01 a #07 a zaznamenať dôkazy aj obmedzenia.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [x] Čistá inštalácia je reprodukovateľná, build a všetky pôvodne úspešné testy prechádzajú bez nových typových chýb.
- [x] Každý P0/P1 má výsledok. Posúdiť všetky závažné nálezy, odchýlky UI a neoverené integrácie.

## Overenie

Zopakovať inštaláciu s uzamknutými verziami, testy, build, tsc a oba audity. Neuzavrieť nesplnené kritériá ako úspešné.

## Comments

### 2026-12-12 · Záverečné overenie f48df4d

V dohodnutom rozsahu simulovaných služieb sa neobjavila nová regresia. Dve pôvodné odchýlky P0 zostávajú otvorené. Výsledok nepotvrdzuje pripravenosť na nasadenie.

#### Reprodukcia

Samostatná kópia v `.next/upgrade-11/`, Node 26.14.0, pnpm 10.19.0. Výstupy v `node_modules/.baseline/11-*` sú dočasné. Porovnanie s [#01](01-inventory-and-audit.md) na 22233cb a [#07](07-review-test-coverage.md) na ad77809.

| Kontrola | Výsledok |
|---|---|
| `pnpm install --offline --frozen-lockfile --ignore-scripts` | Kód 0 z lokálneho store. Lock súbor zhodný s koreňom. Bez inštalačných skriptov chýba binárka Supabase CLI. |
| `pnpm build` | Kód 0 so syntetickými hodnotami mimo sandboxu. Next 16.5.1 zostavil rovnakých 8 stránok a 4 handlery ako Next 14.2.35, plus proxy namiesto middleware. |
| `tsc --noEmit --incremental false` | Pred aj po builde iba pôvodná TS2322 v CardJob.tsx:97 (placeholder na select), predtým 10 chýb. Kód 2. Build typy preskakuje podľa next.config.js. [Údržba 01](../../maintenance/issues/01-typescript.md). |
| `pnpm lint` | 0 chýb, 2 upozornenia na img v Logo a Footer. |
| `pnpm test tests/payment-sessions.test.ts --no-cache` | 13 úspechov, 1 preskočený. |
| `pnpm test --no-cache` | 86 úspechov, 2 preskočené z 88. V #01 testy neboli, v #07 prešlo 71 zo 76. |
| `TZ=UTC STRICT_ACCESS=1 STRICT_DATES=1 STRICT_PAYMENTS=1 pnpm test --no-cache` | Kód 1, 86 úspechov a 2 zlyhania oproti 71 a 5 v #07. |

Porovnanie zmien testov od ad77809 potvrdilo pokrytie pôvodných úspešných scenárov. Tri odchýlky A, B a D prešli do bežnej sady a pribudlo 12 kontrol. Dve pôvodné očakávania sa zámerne zmenili v [#09](09-supabase-migration.md). Identitu overuje getUser namiesto getSession a anonymný portál vracia 401 namiesto 500. Pôvodný stavový kód už test nevyžaduje.

#### Výsledky podľa #07

| Scenár | Výsledok pri simulácii | Neoverené alebo odchýlka |
|---|---|---|
| P0 Prihlásenie a registrácia | Prešli anonymné stránky a presmerovanie prihlásených | Odoslanie a doručenie odkazu |
| P0 Callback | Prešli vetvy s kódom aj bez, presmerovania, cookies a zákaz cachovania | Neplatný živý kód |
| P0 Proxy a odhlásenie | Prešlo overenie identity, prenos obnovených cookies a strata prístupu bez relácie | Kliknutie, signOut, obnova UI a prechod starých relácií |
| P0 Dashboard | Prešli presmerovania, ponuky aj zobrazenie člena. A opravené, anonym nespustí čítanie adresára | Prázdny zoznam a každé chýbajúce pole osobitne |
| P0 Profil, registrácia, členstvo a služby | Prešli kontroly prístupu a presmerovania | Odkazy na služby |
| P0 Poďakovanie | Prešli vetvy podľa identity a členstva | Obsah a kliknutie na odkaz |
| P0 Synchronizácia členstva | Prešli stavy, mapovanie a fakturácia. **C zlyháva**, časy v UTC posunuté o 30 minút | Reálne zápisy. [Údržba 05](../../maintenance/issues/05-stripe-timestamps.md) |
| P1 Výber členstva | Prešli active, trialing, zamietnutie canceled a chybné údaje | Živá ponuka cien a správa na karte |
| P1 Adresár | Prešiel filter active, poradie a viditeľnosť e-mailu podľa súhlasu | Pravidlá databázy a živé výsledky |
| P0 Checkout | Prešli cena, množstvo, zákazník, URL aj chyby. D opravené, anonym dostane 401 bez vytvárania zákazníka | Výber ceny v UI a platba |
| P0 Portál | Prešli zákazník, chyby a odmietnutie anonyma. **E zlyháva**, návrat obsahuje //member | Dopad v prehliadači. [Údržba 06](../../maintenance/issues/06-portal-return-url.md) |
| P0 Webhooky | Prešli odmietnutia, katalóg, predplatné, checkout aj chyby zápisov | Kryptografické overenie podpisu a doručenie |
| P1 Profilová akcia | Prešli polia, súhlas, viditeľnosť, chyba a revalidácia. B opravené, neoverená identita nezapisuje | Validácia, potvrdenie a presmerovanie po registrácii |
| P1 Uvítací e-mail | Prešli podmienky, adresát, oslovenie, dátum a chyba Resend | Doručenie |

**UI.** Statická kontrola zmien a serverové vykreslenie oboch profilových formulárov nepotvrdili vizuálnu zhodu. Štýly v styles/ sa nemenili. Tlačidlo portálu už nekontroluje reláciu cez disabled, stránka vyžaduje overeného používateľa a tlačidlo sa zobrazuje pri predplatnom. API samostatne odmietne neoverenú identitu. Odkaz na adresár používa Link, cena sa číta cez FormData a profil aj registrácia blokujú automatický reset. Tieto interakcie ani vzhľad sa v prehliadači netestovali.

#### Audit npm

Oba príkazy skončili s kódom 1. Celý strom zahŕňa produkciu.

| Strom | Nízke | Stredné | Vysoké | Kritické | Spolu |
|---|---:|---:|---:|---:|---:|
| Produkcia #01 | 5 | 32 | 37 | 4 | 78 |
| `pnpm audit --prod --json` #11 | 0 | 4 | 0 | 0 | 4 |
| Celý #01 | 5 | 44 | 73 | 5 | 127 |
| `pnpm audit --json` #11 | 0 | 5 | 21 | 0 | 26 |

- Produkčné nálezy sú v glob a minimatch cez formátovanie HTML v Resend. Týkajú sa spracovania vzorov a prerušenia práce so súbormi. Dosah vstupov používateľov na tieto operácie sa nepotvrdil. [Údržba 04](../../maintenance/issues/04-sdk-review.md).
- Všetkých 21 vysokých nálezov aj jeden ďalší stredný vedie cez vývojové Supabase CLI do tar 7.5.24. Pri rozbaľovaní archívov ide o 7 vysokých nálezov okolo symbolických odkazov, 5 okolo interpretácie hlavičiek a metadát a 9 okolo zablokovania procesu, pádu alebo vyčerpania zdrojov. Stredný nález sa týka veľkosti z PAX. Táto vetva nie je v produkčnom audite. Inštalácia bez skriptov neoverila rozbaľovanie CLI. Pred povolením skriptov preveriť kompatibilný prechod podľa [#08](08-compatible-updates.md) a zopakovať audit.

### 2026-12-13 · Manuálne overenie po opravách do 3a2425e

Používateľ prešiel registráciou, testovacou platbou a správou predplatného v prehliadači. Aplikácia bežala na `localhost:3000` s lokálnym Supabase v Dockeri a so Stripe v režime Test mode. Výsledky dopĺňajú pôvodné overenie na f48df4d.

#### Priebeh a výsledky

| Scenár | Výsledok a dôkaz |
|---|---|
| Lokálna databáza | Po úprave pre Supabase CLI 3.6.0 v `ad4a68f` prešli všetky tri migrácie, načítanie seed dát aj kontroly služieb. Pôvodne štart zlyhal pri pokuse prepísať funkcie spravované službou Storage. |
| Prihlásenie a adresár | Anonymná požiadavka na `/` dostala 307 na `/signin`, prihlasovacia stránka vrátila 200. Používateľ sa cez odkaz z Mailpitu prihlásil ako člen zo seed dát a videl sa v adresári. |
| Registrácia a ponuka členstva | Nový účet sa dostal na `/member`. Spočiatku nebolo možné zaplatiť, pretože pevné ID produktu nezodpovedalo testovaciemu katalógu. Lokálny produkt aj tri ročné ceny (5 €, 20 €, 50 €) sa zhodovali s aktívnymi položkami v Stripe Test mode. Po nastavení `NEXT_PUBLIC_STRIPE_MEMBERSHIP_PRODUCT_ID` podľa `3a2425e` sa dalo pokračovať na platbu. Bez premennej zostáva pôvodné ID. |
| Checkout a aktivácia | Používateľ dokončil testovaciu platbu, dostal sa na `/member/thank-you` a na `/member` videl aktívne členstvo. |
| Webhooky | Podľa výpisu Stripe CLI z 09:59:15–09:59:16 prijala lokálna cesta `/api/webhooks` udalosti `checkout.session.completed`, `customer.subscription.created` a `customer.subscription.updated`. Na každú vrátila HTTP 200. |
| Zákaznícky portál | Používateľ z `/member` otvoril správu svojho predplatného v Stripe. Presnú URL po návrate z portálu manuálne nepotvrdil. |

#### Automatické kontroly po opravách

- Odchýlky C a E z pôvodného hodnotenia majú regresné testy bez preskakovania. Prevod časov prešiel v UTC aj Europe/Bratislava vrátane zmien letného času (`2d23f67`). Návratová URL portálu smeruje na `/member` pri oboch variantoch koncovej lomky (`9a09718`).
- Po odstránení poslednej typovej chyby a výnimky v Next.js (`efb79cb`) prešiel produkčný build so zapnutou kontrolou typov. Po zmene výberu produktu (`3a2425e`) prešlo 94 z 94 testov aj samostatné tsc. Build a audity sa pri tejto poslednej zmene neopakovali.

#### Čo zostáva neoverené

- Zrušenie predplatného v Stripe a následná synchronizácia stavu a prístupu v Supabase.
- Doručenie uvítacieho e-mailu cez Resend. Mailpit zachytil prihlasovací odkaz zo Supabase. HTTP 200 z webhooku nepotvrdzuje doručenie uvítania.
- Produkčné kľúče, katalóg a webhook na Verceli. Pred nasadením overiť, že produkčný build používa ID živého produktu. Testovacie ID z lokálnej konfigurácie patrí iba do testovacieho prostredia.
