# Aj s používateľom vyhodnotiť pokrytie

Status: ready-for-human
Blocked by: 03, 04, 05, 06

## Cieľ a rozsah

Zastaviť pred zmenou produkčných závislostí a predložiť výsledky pôvodnej verzie.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [x] Každý P0/P1 má výsledok, odkaz na test alebo popísanú medzeru.
- [x] Používateľ výslovne schválil výsledky a pokračovanie. Súhlas je zaznamenaný v komentári.

## Overenie

Porovnať výstup celej sady s #01. Bez súhlasu ponechať #08–11 zablokované.

## Comments

### 2026-12-12 · Schválené a uzavreté

Používateľ po oboznámení s výsledkami, piatimi odchýlkami a medzerami výslovne potvrdil „Áno, schvaľujem výsledky a pokračovanie k #08“. Kontrolný bod je splnený. [#08](08-compatible-updates.md) je odblokovaná. Nadväzujúce úlohy majú vlastné závislosti. Súhlas sa nevzťahuje na nasadenie.

### Porovnanie s [inventárom #01](01-inventory-and-audit.md)

Na pôvodnom commite 22233cb nebola testovacia sada. Na 684d50d zostal aplikačný kód aj deklarované produkčné závislosti rovnaké. Pribudol Vitest a testy. Výsledky z #06 sa zopakovali na Node 26.14.0 a pnpm 10.19.0 bez inštalácie a siete.

| Kontrola | Výsledok |
|---|---|
| `pnpm test --no-cache` | 8 súborov, 71 úspešných, 5 preskočených, kód 0 |
| `TZ=UTC STRICT_ACCESS=1 STRICT_DATES=1 STRICT_PAYMENTS=1 pnpm test --no-cache` | 71 úspešných, rovnakých 5 kontrol zlyhalo, kód 1 |
| `tsc --noEmit --incremental false` | Kód 2, výstup identický s #01 vrátane všetkých 10 chýb |

Build a audity sa v #07 neopakovali. Pri #01 build preskočil typy a prešiel. Audit hlásil 78 nálezov v produkčnom a 127 v celom strome pred pridaním Vitestu. Po aktualizácii porovnať aj konkrétne nálezy a nové vývojové závislosti.

### Pokrytie všetkých 14 scenárov

Z 76 testov päť overuje [infraštruktúru](../../../tests/clients.test.ts). Počet testov nevyjadruje percento pokrytia kódu. Výsledky platia pre simulované SDK a serverový kontext.

| Priorita a scenár | Overené | Medzera alebo zlyhanie |
|---|---|---|
| P0 [Prihlásenie a registrácia][access] | Stránky bez relácie vrátia React prvok, s reláciou presmerujú na / | Neoverené formuláre a odoslanie odkazu |
| P0 [Callback][callback] | Výmena kódu, vynechanie výmeny bez kódu, 307 na / alebo /registration | Neoverený neplatný kód a cookies |
| P0 [Middleware][callback] a [odhlásenie][access] | Kontrola relácie, pokračovanie požiadavky, odmietnutie profilu po strate relácie | Bez kliknutia, signOut a obnovy UI |
| P0 [Dashboard][access] | Presmerovanie, ponuka registrácie a platby, viditeľnosť testovacieho člena | A. Prázdny zoznam a jednotlivé chýbajúce polia netestované |
| P0 [Profil, registrácia, členstvo a služby][access] | Bez relácie alebo profilu presmerovanie na /signin, služby vyžadujú členstvo | B. Odkazy na služby neoverené |
| P0 [Poďakovanie][access] | Bez relácie /signin, bez členstva /member, člen dostane stránku | Neoverený obsah a odkazy |
| P0 [Synchronizácia členstva][sync] | Používateľ, stavy, obdobia, zrušenie a fakturačné údaje | C. Bez reálnych zápisov |
| P1 [Výber členstva][selection] | active a trialing vybrané, canceled, chýbajúce a chybné údaje bez členstva | Neoverené načítanie ponuky produktov a cien, karta a správa členstva |
| P1 [Adresár][selection] | Filter active, požadované poradie, e-mail iba pri súhlase | Neoverené databázové pravidlá a živé výsledky |
| P0 [Checkout][sessions] | Nový aj existujúci zákazník, cena, množstvo, návratové URL a chyba Stripe | D. Neoverené klientské obmedzenia a platba |
| P0 [Portál][sessions] | Mapovanie zákazníka, odpovede pri úspechu, chybe a anonymnej požiadavke | E. Neoverený návrat prehliadača |
| P0 [Webhooky][hooks] | Odmietnutie bez zápisu, katalóg, predplatné, checkout, ignorované udalosti a chyba zápisu | SDK simuluje kontrolu podpisu |
| P1 [Profilová akcia][profile] | Údaje, súhlas, viditeľnosť, cieľ zápisu, chyba a revalidácia | B. Bez validácie v UI, potvrdenia a presmerovania po registrácii |
| P1 [Uvítací e-mail][hooks] | Podmienky, príjemca, oslovenie, dátum a potvrdenie webhooku pri chybe Resend | Neoverené doručenie |

[access]: ../../../tests/auth-access.test.ts
[callback]: ../../../tests/auth-callback.test.ts
[sync]: ../../../tests/membership-sync.test.ts
[selection]: ../../../tests/membership-selection.test.ts
[sessions]: ../../../tests/payment-sessions.test.ts
[hooks]: ../../../tests/payment-webhooks.test.ts
[profile]: ../../../tests/profile.test.ts

### Päť zlyhaní v prísnom režime

- **A** Dashboard spúšťa privilegované čítanie adresára pred presmerovaním anonymného návštevníka. Test nepotvrdil zobrazenie údajov návštevníkovi.
- **B** Profilová akcia sa pri neoverenej identite pokúsi o zápis. Simulovaná databáza ho odmietne.
- **C** Časy Stripe sú v UTC posunuté o 30 minút. Podrobnosti sleduje [údržba 05](../../maintenance/issues/05-stripe-timestamps.md).
- **D** Anonymný checkout skúsi vytvoriť zákazníka a uložiť prázdne ID. Po odmietnutí zápisu v teste platobná relácia nevznikne.
- **E** Návratová cesta portálu obsahuje `//member` namiesto `/member`. Dopad v prehliadači zostáva neoverený. Reprodukciu sleduje [údržba 06](../../maintenance/issues/06-portal-return-url.md).

Pred nasadením odporúčam vyriešiť A, B a D. Po každej aktualizácii porovnať konkrétne zlyhania v prísnom režime. Samotný úspech bežného behu ich nevylučuje.
