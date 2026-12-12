# Migrovať autentifikáciu na @supabase/ssr

Status: ready-for-agent
Blocked by: 08

## Cieľ a rozsah

Nahradiť auth helpers v klientovi, middleware, callbacku, API a serverových akciách. Zachovať formuláre.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [x] Server overuje identitu pri autorizácii cez getUser().
- [x] Obnova cookies a presmerovania sú pokryté testami. Bez zmien schémy a vzdialeného projektu.

## Overenie

Skontrolovať odstránenie starých importov, zopakovať kontroly z #08 a preveriť zamietnutie neoverenej identity.

## Comments

### 2026-12-12 · Migrácia nad 66ff907

- @supabase/ssr 0.12.7 nahrádza @supabase/auth-helpers-nextjs 0.7.4. V aplikácii ani lock súbore nezostali staré importy alebo závislosti. Formuláre, schéma, premenné prostredia a vzdialený projekt zostali bez zmien.
- Server overuje používateľa cez getUser. Middleware prenáša obnovené cookies do aktuálnej požiadavky aj odpovede spolu s hlavičkami proti cachovaniu. Callback zachováva presmerovania a zapisuje cookies do odpovede. Serverové komponenty cookies iba čítajú. Akcie a platobné API môžu uložiť zmeny cez cookies z Next.js.
- Vyriešené odchýlky A, B a D z [#07](07-review-test-coverage.md). Privilegovaný adresár sa načíta až po overení používateľa, profilu a členstva. Neoverená identita nezapíše profil. Anonymný checkout a portál vracajú 401 ešte pred prístupom k zákazníkovi. Portál predtým vracal 500. Klientskym komponentom členstva sa už neposiela relácia.

### Porovnanie s [#08](08-compatible-updates.md)

- Čistá inštalácia cez `pnpm install --offline --frozen-lockfile --ignore-scripts` a produkčný build so syntetickými hodnotami prešli. Supabase CLI bez skriptov nemá binárku. Build stále preskakuje kontrolu typov.
- `tsc --noEmit --incremental false` skončilo s kódom 2. Z 10 pôvodných chýb zostali 3 v CardJob.tsx, Profile.tsx a RegistrationForm.tsx. Nové chyby nepribudli.
- V koreni aj v čistej kópii `pnpm test --no-cache` prinieslo 82 úspechov a 2 preskočené kontroly z 84. V prísnom režime `TZ=UTC STRICT_ACCESS=1 STRICT_DATES=1 STRICT_PAYMENTS=1 pnpm test --no-cache` zlyhali iba [časy Stripe](../../maintenance/issues/05-stripe-timestamps.md) a [návratová URL portálu](../../maintenance/issues/06-portal-return-url.md). Pred migráciou zlyhávalo päť kontrol zo 76.
- Oba audity npm majú rovnaké počty ako #08. Produkčný strom má 30 nálezov, celý 54, z toho tri kritické v Next.js. Pokračovať úlohou [#10](10-nextjs-react-migration.md).
- Testy simulujú SDK, výmenu kódu a obnovu cookies. Doručenie prihlasovacieho odkazu, živé prihlásenie a odhlásenie, prechod existujúcich relácií a správanie prehliadača zostávajú neoverené. Používatelia môžu potrebovať nové prihlásenie.

Po kontrole kódu navigácia načíta členstvo až po overení identity. Regresný test pred opravou zlyhal a po oprave prešiel.
