# Inventár a východiskový audit

Status: ready-for-agent
Blocked by: —

## Cieľ a rozsah

Zmapovať stránky, akcie, API a scenáre anonymného používateľa, prihláseného používateľa a člena.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [x] Priradiť P0/P1 k #03–06 a uviesť očakávaný výsledok aj zdroj v kóde.
- [x] Zaznamenať Node, pnpm, inštaláciu podľa pôvodného lock súboru, build, samostatné tsc --noEmit a audit produkčných aj všetkých závislostí.

## Overenie

Porovnať inventár s app/, middleware.ts a utils/. Oddeliť chyby od kontrol, ktoré sa nedali spustiť.

## Comments

### 2026-12-12 · Východiskový stav na `22233cb`

Inventár a audit dokončené. Scenáre nižšie vychádzajú z čítania kódu. Build potvrdil zostavenie všetkých 8 stránok a 4 handlerov. Správanie pri požiadavkách zatiaľ neoverili testy. Projekt nemá testovací skript ani sadu testov. Nasleduje #02, pred aktualizáciami platí kontrolný bod #07.

### Reprodukovateľné kontroly

Node v26.14.0, pnpm 10.19.0 z lokálnej cache Corepacku (cez Node, pnpm chýba v PATH). Verzie sú záznam prostredia, výber LTS patrí do #08.

| Kontrola | Výsledok |
|---|---|
| `pnpm install --frozen-lockfile --ignore-scripts` | 0, 509 balíkov, bez zmeny lock súboru. Inštalačné skripty vrátane prípravy Supabase CLI neboli overené. |
| `tsc --noEmit --incremental false` pred buildom | 2, TypeScript 5.9.3 hlási 10 chýb. Porovnávať aj kódy a miesta, nielen počet. |
| `next build` | 0, Next 14.2.35. Preskočená kontrola typov podľa next.config.js. Upozornenia na Node API v Edge runtime pri Supabase a staré dáta prehliadačov. |
| `pnpm audit --prod --json` | 1, nálezy v produkčnom strome |
| `pnpm audit --json` | 1, nálezy v celom strome vrátane produkcie |

Build bežal nad kópiou zdrojov z Git HEAD v `.next/baseline/` s pôvodnými konfiguráciami a závislosťami z koreňa. Použil syntetické hodnoty pre Supabase, Stripe a Resend a lokálnu adresu Supabase bez servera. Bez produkčných dát, prehliadača a overenia externých integrácií. Výstupy v `node_modules/.baseline/` sú dočasné.

| Kód | Miesta pred migráciou |
|---|---|
| TS2339 | app/(dashboard)/page.tsx:22 (3×), app/member/thank-you/page.tsx:20, vlastnosti na type never |
| TS2345 | app/profile/actions.ts:37, argument update |
| TS2322 | app/profile/CardJob.tsx:97, components/ui/Navbar/Navbar.tsx:37 a 45 |
| TS2769 | app/profile/Profile.tsx:26 a app/registration/RegistrationForm.tsx:28, volanie formulárového hooku |

Pôvodné chyby sleduje [údržba 01](../../maintenance/issues/01-typescript.md).

### Audit npm

| Rozsah | Nízke | Stredné | Vysoké | Kritické | Súčet metadata.vulnerabilities | Samostatné záznamy advisories |
|---|---:|---:|---:|---:|---:|---:|
| Produkcia | 5 | 32 | 37 | 4 | 78 | 69 |
| Celý strom | 5 | 44 | 73 | 5 | 127 | 116 |

Počty oboch behov sa prekrývajú. Nasledujúce identifikátory a podmienky sú z výstupu registra. Dosah na nasadenú aplikáciu nebol potvrdený.

- Next 14.2.35 má 26 záznamov vrátane troch kritických. GHSA-p293-qw3h-jr36 sa týka Windows, GHSA-2xp9-vwfh-vxw4 a GHSA-2464-fhr4-w9xw optimalizácie obrázkov AVIF a SVG. V #10 overiť pokrytie opráv zvoleným vydaním.
- cross-spawn 7.0.6 cez resend → @react-email/render → pretty → js-beautify → glob → foreground-child. GHSA-ghv9-86vm-4v8m sa týka dávkových súborov vo Windows. V #08 preveriť nepriamu aktualizáciu aj vo vývojovom strome.
- Len v úplnom audite navyše kritický tar 7.4.3 cez vývojový Supabase CLI, GHSA-23hp-3jrh-7fpw pri spracovaní archívov. Preveriť v #08 pred povolením inštalačných skriptov.

V #08–11 zopakovať oba audity a posúdiť aj vysoké nálezy. Nemeniť automaticky major verzie podľa návrhov registra.

### Inventár pre regresné testy

Cesty sú relatívne ku koreňu. Pri stránkach je zdrojom príslušný page.tsx pod app/, pri API príslušný route.ts. Riadky opisujú súčasné vetvy kódu, bezpečnostné očakávania sú oddelené nižšie.

| Test | Vstup a zdroj | Očakávanie podľa kódu |
|---|---|---|
| #03 P0 | /signin, /signup a ich AuthUI.tsx | Bez relácie formulár s magic linkom a source=signin alebo signup. Pri relácii presmerovanie na /. |
| #03 P0 | GET /auth/callback | S code zavolá exchangeCodeForSession, bez neho výmenu vynechá. Pri source=signup smeruje na /registration, inak na /. Výsledok výmeny nekontroluje. |
| #03 P0 | middleware.ts, app/supabase-provider.tsx, components/ui/Navbar/UserSessionButton.tsx | Middleware načíta reláciu a pokračuje. SIGNED_IN obnoví stránku. Odhlásenie volá signOut a obnoví stránku. Chránené stránky potom vyhodnotia chýbajúcu reláciu. |
| #03 P0 | / v app/(dashboard)/page.tsx | Anonym → /signin. Pri chýbajúcom job_role, name alebo surename ponuka /registration. Úplný profil bez predplatného dostane odkaz /member. Člen vidí zoznam alebo prázdny stav. |
| #03 P0 | /profile, /registration, /member, /services | Bez používateľa alebo záznamu profilu → /signin. Na /services navyše bez členstva → /member, inak odkazy na členské služby. |
| #03 P0 | /member/thank-you | Bez používateľa → /signin, bez členstva → /member, člen dostane potvrdenie a odkazy. |
| #04 P0 | utils/supabase-admin.ts, manageSubscriptionStatusChange | Pri vytvorení, zmene aj zrušení mapovať zákazníka na používateľa, načítať Stripe predplatné a uložiť jeho stav a obdobie. Zrušenie aktualizuje záznam. Pri vytvorení preveriť aj podmienený prenos fakturačných údajov. |
| #04 P1 | app/supabase-server.ts, app/member/CardSubscription.tsx | getSubscription vyberá active a trialing, pri chybe vracia null. /member načíta aktívne produkty a ceny. Člen vidí stav a správu, bez predplatného ponuku pre vybraný produkt. |
| #04 P1 | utils/supabase-admin.ts, getMembers | Adresár vyberá iba active, najnovší začiatok obdobia prvý. E-mail načíta iba pri email_visible. Overiť rozdiel medzi prístupom trialing a zaradením do adresára. |
| #05 P0 | POST /api/create-checkout-session, app/member/CardSubscription.tsx | Klient odmieta nepodporovanú cenu a existujúce členstvo. Server použije zákazníka alebo ho vytvorí, predvolené množstvo 1, režim subscription. 200 so sessionId, úspech na /member/thank-you, zrušenie na /member. Zachytená chyba → 500. |
| #05 P0 | POST /api/create-portal-link, app/member/ManageSubscriptionButton.tsx, utils/supabase-admin.ts:65–81 | Pre prihláseného použije existujúceho zákazníka alebo vytvorí a uloží nového. Úspech → 200 s url, ktorú klient otvorí. Chýbajúci používateľ, neúspešné vytvorenie zákazníka alebo chyba portálu → 500. |
| #05 P0 | POST /api/webhooks | Chýbajúci podpis, tajomstvo alebo zlyhanie constructEvent → 400 bez spracovania. Product a price created/updated synchronizujú katalóg. Subscription created/updated/deleted a dokončený checkout predplatného volajú #04. Chyba spracovania → 400, úspech aj ignorovaná udalosť → 200 s received=true. |
| #06 P1 | app/profile/actions.ts, app/registration/RegistrationForm.tsx, app/profile/Profile.tsx | update bez používateľa alebo pri chybe zápisu vracia error. Inak upraví vlastný profil, email_visible podľa checkboxu, chýbajúci gdpr_consent ponechá nezmenený. Revaliduje /profile. Registrácia smeruje na /member, profil zobrazí potvrdenie. |
| #06 P1 | app/api/webhooks/route.ts, utils/resend.tsx | Po checkout.session.completed v režime subscription a synchronizácii členstva poslať uvítanie iba členovi s e-mailom. Overiť meno, príjemcu a koniec obdobia v sk-SK. Vyhodenú chybu odoslania helper zachytí bez prerušenia webhooku. |

### Bezpečnostné očakávania pre #03–06

- Checkout pri chýbajúcom používateľovi odovzdá prázdne údaje do createOrRetrieveCustomer. V #05 požadovať odmietnutie pred vedľajšími účinkami. Pri zlyhaní testu zaznamenať odchýlku pre #07.
- Dashboard spúšťa privilegované getMembers paralelne pred kontrolou prístupu. Pri profile sa identita číta z getSession. V #03 a #06 overiť odmietnutie neoverenej identity a neprístupnosť členských údajov. Samotné presmerovanie nedokazuje ochranu dát.
- Mocky nepreukážu platnosť odkazov, nastavenie databázových politík, doručenie e-mailu ani živú platbu. Tieto medzery uviesť v #07.
